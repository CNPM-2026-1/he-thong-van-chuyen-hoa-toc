import { Injectable } from '@nestjs/common';
import {
  NotificationType,
  Order,
  OrderStatus,
  Prisma,
  Role,
  TripStatus,
  User,
} from '@prisma/client';
import { randomInt } from 'crypto';
import { ApiException } from '../common/api-exception';
import { IdempotencyService } from '../common/idempotency.service';
import { paginated, searchOr, skipTake } from '../common/utils';
import { PrismaService } from '../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CancelOrderDto, CreateOrderDto, ListOrdersQueryDto, OrderReceiptDto } from './dto/order.dto';

type Tx = Prisma.TransactionClient;

/** CUSTOMER chỉ được hủy khi đơn chưa được tiếp nhận tại quầy. */
const CUSTOMER_CANCELLABLE: OrderStatus[] = [OrderStatus.PENDING_RECEIPT];
/**
 * MANAGER/ADMIN được hủy khi hàng còn ở bến gửi và chưa xếp lên manifest.
 * Đơn WAITING_FOR_DISPATCH đã có kiện trong manifest nên không hủy trực tiếp ở đây.
 */
const MANAGER_CANCELLABLE: OrderStatus[] = [OrderStatus.PENDING_RECEIPT, OrderStatus.RECEIVED];

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_RECEIPT: 'Chờ gửi hàng tại bến',
  RECEIVED: 'Bến gửi đã tiếp nhận',
  WAITING_FOR_DISPATCH: 'Đã xếp lên chuyến, chờ xuất bến',
  IN_TRANSIT: 'Đang vận chuyển',
  AT_DESTINATION: 'Đã đến bến nhận, chờ người nhận ra lấy',
  OUT_FOR_DELIVERY: 'Đang trả hàng tại quầy',
  DELIVERY_FAILED: 'Trả hàng không thành công',
  INCIDENT_HOLD: 'Tạm giữ do sự cố',
  RETURNING: 'Đang hoàn hàng',
  DELIVERED: 'Người nhận đã nhận hàng',
  RETURNED: 'Đã hoàn về bến gửi',
  CANCELLED: 'Đã hủy',
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly idempotency: IdempotencyService,
    private readonly pricing: PricingService,
    private readonly realtime: RealtimeGateway,
  ) {}

  // ---------------------------------------------------------------- tạo đơn

  async create(dto: CreateOrderDto, user: User, key: string | undefined) {
    if (dto.originStationId === dto.destinationStationId) {
      throw ApiException.badRequest('VALIDATION_ERROR', 'Bến gửi và bến nhận phải khác nhau');
    }
    if (dto.weightGrams < dto.packageCount) {
      throw ApiException.badRequest('VALIDATION_ERROR', 'Mỗi kiện phải nặng ít nhất 1 gram');
    }

    const order = await this.idempotency.execute(user.id, 'POST:/orders', key, dto, async (tx) => {
      await this.assertStationsActive(tx, [dto.originStationId, dto.destinationStationId]);
      const route = await this.pricing.findRouteBetween(tx, dto.originStationId, dto.destinationStationId);
      const rule = await this.pricing.findEffectiveRule(tx, route.id);
      const quote = this.pricing.calculate(rule, dto);
      const trackingCode = await this.generateTrackingCode(tx);

      const created = await tx.order.create({
        data: {
          trackingCode,
          customerId: user.id,
          senderName: dto.senderName ?? user.fullName,
          senderPhone: dto.senderPhone ?? user.phone,
          senderAddress: dto.senderAddress,
          recipientName: dto.recipientName,
          recipientPhone: dto.recipientPhone,
          recipientAddress: dto.recipientAddress,
          originStationId: dto.originStationId,
          destinationStationId: dto.destinationStationId,
          routeId: route.id,
          priceRuleId: rule.id,
          description: dto.description,
          packageCount: dto.packageCount,
          weightGrams: dto.weightGrams,
          serviceLevel: dto.serviceLevel,
          codAmountVnd: dto.codAmountVnd ?? 0,
          shippingFeeVnd: quote.totalVnd,
          note: dto.note,
          status: OrderStatus.PENDING_RECEIPT,
          packages: {
            create: splitWeight(dto.weightGrams, dto.packageCount).map((weightGrams, index) => {
              const suffix = String(index + 1).padStart(2, '0');
              return {
                packageCode: `PK-${trackingCode}-${suffix}`,
                qrCode: `QR-${trackingCode}-${suffix}`,
                description: dto.description,
                weightGrams,
              };
            }),
          },
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id,
          changedById: user.id,
          fromStatus: null,
          toStatus: OrderStatus.PENDING_RECEIPT,
          reason: 'Khách hàng tạo đơn',
        },
      });
      return toOrderResponse(created);
    });

    return order;
  }

  // ------------------------------------------------------------- xem đơn

  async list(query: ListOrdersQueryDto, user: User) {
    const where: Prisma.OrderWhereInput = {
      ...this.scopeFor(user),
      ...(query.status ? { status: query.status } : {}),
      ...(query.originStationId ? { originStationId: query.originStationId } : {}),
      ...(query.destinationStationId ? { destinationStationId: query.destinationStationId } : {}),
      ...(query.routeId ? { routeId: query.routeId } : {}),
      ...searchOr(query.search, ['trackingCode', 'recipientName', 'recipientPhone', 'senderName', 'senderPhone', 'description']),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, ...skipTake(query) }),
      this.prisma.order.count({ where }),
    ]);
    return paginated(items.map(toOrderResponse), query.page, total);
  }

  async findOne(orderId: string, user: User) {
    return toOrderResponse(await this.getVisibleOrder(orderId, user));
  }

  async tracking(orderId: string, user: User) {
    const order = await this.getVisibleOrder(orderId, user);
    const [history, stations] = await Promise.all([
      this.prisma.orderStatusHistory.findMany({
        where: { orderId },
        orderBy: { changedAt: 'asc' },
      }),
      this.prisma.station.findMany({
        where: { id: { in: [order.originStationId, order.destinationStationId] } },
        select: { id: true, name: true },
      }),
    ]);
    const stationName = (id: string) => stations.find((s) => s.id === id)?.name;

    const events = history.map((h) => ({
      status: h.toStatus,
      occurredAt: h.changedAt,
      stationName: this.stationForStatus(h.toStatus, order, stationName),
      note: h.reason ?? STATUS_LABEL[h.toStatus],
    }));

    return {
      orderId: order.id,
      trackingCode: order.trackingCode,
      currentStatus: order.status,
      events,
    };
  }

  /**
   * Tra cứu công khai theo mã vận đơn (không cần đăng nhập). Chỉ trả thông tin không nhạy cảm:
   * trạng thái, hành trình theo nhãn chuẩn (không lộ ghi chú nội bộ), bến gửi/nhận và tên người nhận đã che.
   */
  async publicTracking(trackingCode: string) {
    const order = await this.prisma.order.findUnique({
      where: { trackingCode: trackingCode.trim().toUpperCase() },
      include: {
        originStation: { select: { code: true, name: true, address: true, phone: true } },
        destinationStation: { select: { code: true, name: true, address: true, phone: true } },
        statusHistory: { orderBy: { changedAt: 'asc' }, select: { toStatus: true, changedAt: true } },
      },
    });
    if (!order) throw ApiException.notFound('Không tìm thấy đơn hàng với mã vận đơn này');
    const name = (id: string) =>
      id === order.originStationId ? order.originStation.name : id === order.destinationStationId ? order.destinationStation.name : undefined;
    return {
      trackingCode: order.trackingCode,
      currentStatus: order.status,
      currentStatusLabel: STATUS_LABEL[order.status],
      serviceLevel: order.serviceLevel,
      packageCount: order.packageCount,
      recipientName: maskName(order.recipientName),
      originStation: order.originStation,
      destinationStation: order.destinationStation,
      createdAt: order.createdAt,
      deliveredAt: order.deliveredAt,
      events: order.statusHistory.map((h) => ({
        status: h.toStatus,
        label: STATUS_LABEL[h.toStatus],
        occurredAt: h.changedAt,
        stationName: this.stationForStatus(h.toStatus, order, name),
      })),
    };
  }

  // ------------------------------------------------------- tiếp nhận tại quầy

  async receive(orderId: string, dto: OrderReceiptDto, user: User, key: string | undefined) {
    const result = await this.idempotency.execute(
      user.id,
      `POST:/orders/${orderId}/receipt`,
      key,
      { orderId, ...dto },
      async (tx) => {
        const order = await tx.order.findUnique({ where: { id: orderId } });
        if (!order) throw ApiException.notFound('Không tìm thấy đơn hàng');
        if (order.status !== OrderStatus.PENDING_RECEIPT) {
          throw ApiException.conflict(
            'ORDER_NOT_PENDING_RECEIPT',
            `Chỉ tiếp nhận đơn đang chờ gửi hàng (hiện tại: ${order.status})`,
          );
        }
        if (dto.receivedAtStationId !== order.originStationId) {
          throw ApiException.unprocessable(
            'STATION_MISMATCH',
            'Đơn phải được tiếp nhận tại đúng bến gửi đã đăng ký',
          );
        }
        if (dto.actualWeightGrams < order.packageCount) {
          throw ApiException.badRequest('VALIDATION_ERROR', 'Mỗi kiện phải nặng ít nhất 1 gram');
        }

        // Tính lại cước theo khối lượng cân thực tế (bảng giá đang hiệu lực của tuyến đã chốt khi tạo đơn).
        const rule = await this.pricing.findEffectiveRule(tx, order.routeId);
        const quote = this.pricing.calculate(rule, {
          weightGrams: dto.actualWeightGrams,
          serviceLevel: order.serviceLevel,
          codAmountVnd: order.codAmountVnd,
        });

        const packages = await tx.package.findMany({
          where: { orderId },
          orderBy: { packageCode: 'asc' },
        });
        const weights = splitWeight(dto.actualWeightGrams, packages.length || 1);
        await Promise.all(
          packages.map((pkg, i) =>
            tx.package.update({ where: { id: pkg.id }, data: { weightGrams: weights[i] } }),
          ),
        );

        const updated = await tx.order.update({
          where: { id: orderId },
          data: {
            status: OrderStatus.RECEIVED,
            weightGrams: dto.actualWeightGrams,
            shippingFeeVnd: quote.totalVnd,
            priceRuleId: rule.id,
            version: { increment: 1 },
            ...(dto.note ? { note: order.note ? `${order.note}\n${dto.note}` : dto.note } : {}),
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            changedById: user.id,
            fromStatus: OrderStatus.PENDING_RECEIPT,
            toStatus: OrderStatus.RECEIVED,
            reason: dto.note ? `Tiếp nhận tại quầy: ${dto.note}` : 'Tiếp nhận tại quầy',
          },
        });
        const notification = await tx.notification.create({
          data: {
            userId: order.customerId,
            orderId,
            type: NotificationType.ORDER_STATUS,
            title: 'Bến gửi đã tiếp nhận hàng',
            body: `Đơn ${order.trackingCode} đã được tiếp nhận, cước chính thức ${quote.totalVnd.toLocaleString('vi-VN')}đ`,
            resourceType: 'order',
            resourceId: orderId,
          },
        });
        return { order: toOrderResponse(updated), version: updated.version, notification };
      },
    );

    this.afterStatusChange(result, OrderStatus.PENDING_RECEIPT, user.id);
    return result.order;
  }

  // ------------------------------------------------------------------ hủy đơn

  async cancel(orderId: string, dto: CancelOrderDto, user: User, key: string | undefined) {
    const result = await this.idempotency.execute(
      user.id,
      `POST:/orders/${orderId}/cancel`,
      key,
      { orderId, ...dto },
      async (tx) => {
        const order = await tx.order.findUnique({ where: { id: orderId } });
        if (!order) throw ApiException.notFound('Không tìm thấy đơn hàng');
        if (user.role === Role.CUSTOMER && order.customerId !== user.id) {
          throw ApiException.notFound('Không tìm thấy đơn hàng');
        }
        const allowed = user.role === Role.CUSTOMER ? CUSTOMER_CANCELLABLE : MANAGER_CANCELLABLE;
        if (!allowed.includes(order.status)) {
          throw ApiException.conflict(
            'ORDER_NOT_CANCELLABLE',
            user.role === Role.CUSTOMER
              ? 'Chỉ hủy được đơn chưa gửi hàng tại bến'
              : `Không thể hủy đơn ở trạng thái ${order.status}`,
          );
        }
        const updated = await tx.order.update({
          where: { id: orderId },
          data: { status: OrderStatus.CANCELLED, version: { increment: 1 } },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            changedById: user.id,
            fromStatus: order.status,
            toStatus: OrderStatus.CANCELLED,
            reason: dto.reason,
          },
        });
        const notification =
          order.customerId !== user.id
            ? await tx.notification.create({
                data: {
                  userId: order.customerId,
                  orderId,
                  type: NotificationType.ORDER_STATUS,
                  title: 'Đơn hàng đã bị hủy',
                  body: `Đơn ${order.trackingCode} đã bị hủy. Lý do: ${dto.reason}`,
                  resourceType: 'order',
                  resourceId: orderId,
                },
              })
            : null;
        return { order: toOrderResponse(updated), version: updated.version, notification, fromStatus: order.status };
      },
    );

    this.afterStatusChange(result, result.fromStatus, user.id);
    return result.order;
  }

  // ------------------------------------------------------------------ helpers

  /** Phạm vi đơn hàng mỗi vai trò được xem. */
  private scopeFor(user: User): Prisma.OrderWhereInput {
    switch (user.role) {
      case Role.CUSTOMER:
        return { customerId: user.id };
      case Role.DRIVER:
        return {
          packages: {
            some: {
              manifestItems: {
                some: { manifest: { is: { trip: { is: { driver: { is: { userId: user.id } } } } } } },
              },
            },
          },
        };
      // STAFF cần tra cứu đơn để tiếp nhận tại quầy. Schema chưa có bảng phân công
      // nhân viên theo bến nên tạm thời STAFF xem được mọi đơn.
      default:
        return {};
    }
  }

  private async getVisibleOrder(orderId: string, user: User): Promise<Order> {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, ...this.scopeFor(user) } });
    if (!order) throw ApiException.notFound('Không tìm thấy đơn hàng');
    return order;
  }

  private stationForStatus(
    status: OrderStatus,
    order: Order,
    name: (id: string) => string | undefined,
  ): string | undefined {
    switch (status) {
      case OrderStatus.PENDING_RECEIPT:
      case OrderStatus.RECEIVED:
      case OrderStatus.WAITING_FOR_DISPATCH:
      case OrderStatus.RETURNED:
        return name(order.originStationId);
      case OrderStatus.IN_TRANSIT:
      case OrderStatus.RETURNING:
        return 'Trên đường vận chuyển';
      case OrderStatus.AT_DESTINATION:
      case OrderStatus.OUT_FOR_DELIVERY:
      case OrderStatus.DELIVERY_FAILED:
      case OrderStatus.DELIVERED:
        return name(order.destinationStationId);
      default:
        return undefined;
    }
  }

  private async assertStationsActive(tx: Tx, ids: string[]) {
    const count = await tx.station.count({ where: { id: { in: ids }, deletedAt: null, isActive: true } });
    if (count !== new Set(ids).size) throw ApiException.notFound('Không tìm thấy bến gửi hoặc bến nhận');
  }

  /** Mã vận đơn dạng HT + yyyyMMdd + 6 số ngẫu nhiên, ví dụ HT20261130048213. */
  private async generateTrackingCode(tx: Tx): Promise<string> {
    const now = new Date();
    const date = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
    for (let i = 0; i < 10; i++) {
      const code = `HT${date}${String(randomInt(0, 1_000_000)).padStart(6, '0')}`;
      const exists = await tx.order.findUnique({ where: { trackingCode: code }, select: { id: true } });
      if (!exists) return code;
    }
    throw ApiException.conflict('TRACKING_CODE_EXHAUSTED', 'Không sinh được mã vận đơn, vui lòng thử lại');
  }

  private afterStatusChange(
    result: {
      order: ReturnType<typeof toOrderResponse>;
      version: number;
      notification: { id: string; userId: string; type: NotificationType; title: string; body: string; createdAt: Date | string } | null;
    },
    fromStatus: OrderStatus,
    actorId: string,
  ) {
    const { order, notification } = result;
    this.realtime.emitToOrder(
      order.id,
      'order:status_changed',
      { orderId: order.id, trackingCode: order.trackingCode, fromStatus, toStatus: order.status, actorId },
      result.version,
    );
    if (notification) {
      this.realtime.emitToUser(notification.userId, 'notification:new', {
        notificationId: notification.id,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        orderId: order.id,
        resourceType: 'order',
        resourceId: order.id,
        createdAt: notification.createdAt,
      });
    }
  }
}

/** Che tên khi tra cứu công khai: "Tran Thi D" -> "T*** T** D". */
export function maskName(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts.map((p, i) => (i === parts.length - 1 ? p : p[0] + '*'.repeat(Math.max(2, p.length - 1)))).join(' ');
}

/** Chia tổng khối lượng cho n kiện, phần dư dồn vào kiện cuối. */
export function splitWeight(total: number, n: number): number[] {
  const each = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? total - each * (n - 1) : each));
}

export function toOrderResponse(order: Order) {
  return {
    id: order.id,
    trackingCode: order.trackingCode,
    customerId: order.customerId,
    senderName: order.senderName,
    senderPhone: order.senderPhone,
    senderAddress: order.senderAddress,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    recipientAddress: order.recipientAddress,
    originStationId: order.originStationId,
    destinationStationId: order.destinationStationId,
    routeId: order.routeId,
    priceRuleId: order.priceRuleId,
    description: order.description,
    packageCount: order.packageCount,
    weightGrams: order.weightGrams,
    serviceLevel: order.serviceLevel,
    codAmountVnd: order.codAmountVnd,
    shippingFeeVnd: order.shippingFeeVnd,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}
