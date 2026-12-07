import { HttpStatus } from '@nestjs/common';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';
import {
  CodTransactionStatus,
  DeliveryAttemptStatus,
  DeliveryFailureReason,
  ManifestItemStatus,
  MediaPurpose,
  OrderStatus,
  Role,
  TripStatus,
  User,
} from '@prisma/client';
import { ApiException } from '../common/api-exception';
import { IdempotencyService } from '../common/idempotency.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { DeliveryController } from './delivery.controller';
import { DeliveryService } from './delivery.service';

const ORDER_ID = '99999999-9999-4999-8999-999999999999';
const TRIP_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const MANIFEST_ID = 'bbbbbbbb-1111-4111-8111-111111111111';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';

// Mô hình bến → bến: nhân viên quầy ở bến nhận thực hiện trả hàng (start/confirm/failed)
const counterStaffUser = {
  id: '12121212-1212-4121-8121-121212121212',
  role: Role.STAFF,
  status: 'ACTIVE',
} as User;

const customerUser = {
  id: '11111111-1111-4111-8111-111111111111',
  role: Role.CUSTOMER,
  status: 'ACTIVE',
} as User;

const managerUser = {
  id: '13131313-1313-4131-8131-131313131313',
  role: Role.MANAGER,
  status: 'ACTIVE',
} as User;

function makeOrder(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: ORDER_ID,
    trackingCode: 'HT202611110001',
    customerId: '11111111-1111-4111-8111-111111111111',
    recipientName: 'Tran Thi D',
    recipientPhone: '0900000004',
    originStationId: '22222222-2222-4222-8222-222222222222',
    destinationStationId: '44444444-4444-4444-8444-444444444444',
    description: 'Tai nghe khong day',
    packageCount: 1,
    weightGrams: 2000,
    serviceLevel: 'EXPRESS',
    codAmountVnd: 500000,
    shippingFeeVnd: 91000,
    status: OrderStatus.AT_DESTINATION,
    version: 3,
    createdAt: new Date('2026-11-11T08:00:00Z'),
    updatedAt: new Date('2026-11-11T09:00:00Z'),
    ...overrides,
  };
}

describe('DeliveryService', () => {
  let service: DeliveryService;
  let prisma: any;
  let tx: any;
  let idempotency: { execute: jest.Mock; executeWithMeta: jest.Mock };
  let notifications: { notifyManagers: jest.Mock };
  let realtime: { emitToOrder: jest.Mock; emitToUser: jest.Mock };

  beforeEach(() => {
    tx = {
      order: { findUnique: jest.fn(), update: jest.fn() },
      manifest: { findUnique: jest.fn() },
      manifestItem: { findFirst: jest.fn(), findMany: jest.fn() },
      orderStatusHistory: { create: jest.fn() },
      notification: { create: jest.fn() },
      deliveryAttempt: { create: jest.fn() },
      mediaObject: { findMany: jest.fn() },
      codTransaction: { create: jest.fn() },
    };

    prisma = {};

    idempotency = {
      execute: jest.fn(async (_a, _o, _k, _p, work) => work(tx)),
      executeWithMeta: jest.fn(async (_a, _o, _k, _p, work) => ({
        data: await work(tx),
        replayed: false,
      })),
    };

    notifications = { notifyManagers: jest.fn().mockResolvedValue(undefined) };
    realtime = { emitToOrder: jest.fn(), emitToUser: jest.fn() };

    service = new DeliveryService(
      prisma as unknown as PrismaService,
      idempotency as unknown as IdempotencyService,
      notifications as unknown as NotificationsService,
      realtime as unknown as RealtimeGateway,
    );
  });

  function mockAssignedContext(orderOverrides: Partial<Record<string, unknown>> = {}) {
    const order = makeOrder(orderOverrides);
    tx.order.findUnique.mockResolvedValue(order);
    tx.manifestItem.findFirst.mockResolvedValue({
      manifestId: MANIFEST_ID,
      manifest: {
        id: MANIFEST_ID,
        trip: { id: TRIP_ID, status: TripStatus.ARRIVED },
      },
    });
    return order;
  }

  describe('DeliveryController HTTP status codes', () => {
    it('returns HTTP 200 OK on all 6 POST delivery/return endpoints per OpenAPI', () => {
      const methods: Array<keyof DeliveryController> = [
        'start',
        'confirm',
        'failed',
        'retry',
        'startReturn',
        'completeReturn',
      ];
      for (const method of methods) {
        const status = Reflect.getMetadata(HTTP_CODE_METADATA, DeliveryController.prototype[method]);
        expect(status).toBe(HttpStatus.OK);
      }
    });
  });

  describe('startDelivery', () => {
    it('transitions AT_DESTINATION to OUT_FOR_DELIVERY when all packages are UNLOADED', async () => {
      const order = mockAssignedContext({ status: OrderStatus.AT_DESTINATION });
      tx.manifest.findUnique.mockResolvedValue({
        id: MANIFEST_ID,
        items: [{ status: ManifestItemStatus.UNLOADED, package: { orderId: ORDER_ID } }],
      });
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.OUT_FOR_DELIVERY, version: 4 });
      tx.notification.create.mockResolvedValue({
        id: 'notif-1',
        userId: order.customerId,
        type: 'DELIVERY',
        title: 'Đơn hàng đang được giao',
        body: 'body',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.startDelivery(ORDER_ID, counterStaffUser, IDEM_KEY);

      expect(res.status).toBe(OrderStatus.OUT_FOR_DELIVERY);
      expect(tx.orderStatusHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            fromStatus: OrderStatus.AT_DESTINATION,
            toStatus: OrderStatus.OUT_FOR_DELIVERY,
          }),
        }),
      );
      expect(realtime.emitToOrder).toHaveBeenCalledWith(
        ORDER_ID,
        'order:status_changed',
        expect.objectContaining({ toStatus: OrderStatus.OUT_FOR_DELIVERY }),
        4,
      );
      expect(realtime.emitToUser).toHaveBeenCalledTimes(1);
    });

    it('does not re-emit realtime events on idempotent replay', async () => {
      const order = makeOrder({ status: OrderStatus.OUT_FOR_DELIVERY, version: 4 });
      idempotency.executeWithMeta.mockResolvedValue({
        data: { order, notification: { id: 'n1', userId: order.customerId }, tripId: TRIP_ID },
        replayed: true,
      });

      const res = await service.startDelivery(ORDER_ID, counterStaffUser, IDEM_KEY);

      expect(res.status).toBe(OrderStatus.OUT_FOR_DELIVERY);
      expect(realtime.emitToOrder).not.toHaveBeenCalled();
      expect(realtime.emitToUser).not.toHaveBeenCalled();
    });

    it('rejects customers with 403 FORBIDDEN (only counter staff/manager hand over)', async () => {
      await expect(service.startDelivery(ORDER_ID, customerUser, IDEM_KEY)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('allows a manager to hand over at the counter', async () => {
      mockAssignedContext({ status: OrderStatus.AT_DESTINATION });
      tx.manifest.findUnique.mockResolvedValue({
        id: MANIFEST_ID,
        items: [{ status: ManifestItemStatus.UNLOADED, package: { orderId: ORDER_ID } }],
      });
      tx.order.update.mockResolvedValue(makeOrder({ status: OrderStatus.OUT_FOR_DELIVERY, version: 4 }));
      tx.notification.create.mockResolvedValue({ id: 'n1', userId: makeOrder().customerId });
      const res = await service.startDelivery(ORDER_ID, managerUser, IDEM_KEY);
      expect(res.status).toBe(OrderStatus.OUT_FOR_DELIVERY);
    });

    it('rejects when not all packages are UNLOADED', async () => {
      mockAssignedContext({ status: OrderStatus.AT_DESTINATION });
      tx.manifest.findUnique.mockResolvedValue({
        id: MANIFEST_ID,
        items: [{ status: ManifestItemStatus.LOADED, package: { orderId: ORDER_ID } }],
      });

      await expect(service.startDelivery(ORDER_ID, counterStaffUser, IDEM_KEY)).rejects.toMatchObject({
        code: 'PACKAGES_NOT_UNLOADED',
      });
    });
  });

  describe('confirmDelivery', () => {
    it('counter staff confirms hand-over with COD and proof photos, creating a COD transaction', async () => {
      const order = mockAssignedContext({ status: OrderStatus.OUT_FOR_DELIVERY, codAmountVnd: 500000 });
      tx.mediaObject.findMany.mockResolvedValue([{ objectKey: 'delivery-proof/2026/11/a.jpg' }]);
      tx.deliveryAttempt.create.mockResolvedValue({
        id: 'attempt-1',
        orderId: ORDER_ID,
        actorId: counterStaffUser.id,
        status: DeliveryAttemptStatus.DELIVERED,
        recipientName: 'Tran Thi D',
        deliveredAt: new Date(),
        codCollectedVnd: 500000,
      });
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.DELIVERED, version: 5 });
      tx.notification.create.mockResolvedValue({
        id: 'notif-2',
        userId: order.customerId,
        type: 'DELIVERY',
        title: 'Giao hàng thành công',
        body: 'ok',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.confirmDelivery(
        ORDER_ID,
        {
          codCollectedVnd: 500000,
          photoObjectKeys: ['delivery-proof/2026/11/a.jpg'],
        },
        counterStaffUser,
        IDEM_KEY,
      );

      expect(res.status).toBe(DeliveryAttemptStatus.DELIVERED);
      expect(res.codCollectedVnd).toBe(500000);
      expect(res.actorId).toBe(counterStaffUser.id);
      expect(tx.deliveryAttempt.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ actorId: counterStaffUser.id, status: DeliveryAttemptStatus.DELIVERED }),
        }),
      );
      expect(tx.codTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            orderId: ORDER_ID,
            tripId: TRIP_ID,
            collectedById: counterStaffUser.id,
            amountVnd: 500000,
            status: CodTransactionStatus.PENDING_REMITTANCE,
          }),
        }),
      );
      expect(realtime.emitToOrder).toHaveBeenCalledWith(ORDER_ID, 'delivery:completed', expect.any(Object), 5);
      expect(realtime.emitToOrder).toHaveBeenCalledWith(ORDER_ID, 'order:status_changed', expect.any(Object), 5);
    });

    it('rejects COD amount mismatch with 409 COD_AMOUNT_MISMATCH', async () => {
      mockAssignedContext({ status: OrderStatus.OUT_FOR_DELIVERY, codAmountVnd: 500000 });

      await expect(
        service.confirmDelivery(ORDER_ID, { codCollectedVnd: 400000 }, counterStaffUser, IDEM_KEY),
      ).rejects.toMatchObject({ code: 'COD_AMOUNT_MISMATCH' });
      expect(tx.deliveryAttempt.create).not.toHaveBeenCalled();
      expect(tx.codTransaction.create).not.toHaveBeenCalled();
    });

    it('rejects COD entered for an order without COD', async () => {
      mockAssignedContext({ status: OrderStatus.OUT_FOR_DELIVERY, codAmountVnd: 0 });

      await expect(
        service.confirmDelivery(ORDER_ID, { codCollectedVnd: 50000 }, counterStaffUser, IDEM_KEY),
      ).rejects.toMatchObject({ code: 'COD_AMOUNT_MISMATCH' });
    });

    it('rejects confirmation when the order is not OUT_FOR_DELIVERY', async () => {
      mockAssignedContext({ status: OrderStatus.AT_DESTINATION, codAmountVnd: 0 });

      await expect(
        service.confirmDelivery(ORDER_ID, { codCollectedVnd: 0 }, counterStaffUser, IDEM_KEY),
      ).rejects.toMatchObject({ code: 'ORDER_NOT_OUT_FOR_DELIVERY' });
    });

    it('rejects customers with 403 FORBIDDEN', async () => {
      await expect(
        service.confirmDelivery(ORDER_ID, { codCollectedVnd: 0 }, customerUser, IDEM_KEY),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });

    it('rejects unauthorized or wrong-purpose photoObjectKeys', async () => {
      mockAssignedContext({ status: OrderStatus.OUT_FOR_DELIVERY, codAmountVnd: 0 });
      tx.mediaObject.findMany.mockResolvedValue([]);

      await expect(
        service.confirmDelivery(
          ORDER_ID,
          { codCollectedVnd: 0, photoObjectKeys: ['delivery-proof/2026/11/other.jpg'] },
          counterStaffUser,
          IDEM_KEY,
        ),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      expect(tx.mediaObject.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            uploadedById: counterStaffUser.id,
            purpose: MediaPurpose.DELIVERY_PROOF,
          }),
        }),
      );
    });
  });

  describe('recordDeliveryFailure', () => {
    it('transitions to DELIVERY_FAILED and notifies customer & managers', async () => {
      const order = mockAssignedContext({ status: OrderStatus.OUT_FOR_DELIVERY });
      tx.deliveryAttempt.create.mockResolvedValue({
        id: 'attempt-fail-1',
        orderId: ORDER_ID,
        actorId: counterStaffUser.id,
        status: DeliveryAttemptStatus.FAILED,
        failureReason: DeliveryFailureReason.RECIPIENT_ABSENT,
        note: 'Khong nghe may',
        createdAt: new Date(),
      });
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.DELIVERY_FAILED, version: 5 });
      tx.notification.create.mockResolvedValue({
        id: 'notif-fail',
        userId: order.customerId,
        type: 'DELIVERY',
        title: 'Giao hàng chưa thành công',
        body: 'body',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.recordDeliveryFailure(
        ORDER_ID,
        { reasonCode: DeliveryFailureReason.RECIPIENT_ABSENT, note: 'Khong nghe may' },
        counterStaffUser,
        IDEM_KEY,
      );

      expect(res.status).toBe(DeliveryAttemptStatus.FAILED);
      expect(tx.orderStatusHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ toStatus: OrderStatus.DELIVERY_FAILED }),
        }),
      );
      expect(notifications.notifyManagers).toHaveBeenCalledTimes(1);
    });

    it('does not create duplicate manager notifications on idempotent replay', async () => {
      idempotency.executeWithMeta.mockResolvedValue({
        data: {
          attempt: {
            id: 'attempt-fail-1',
            orderId: ORDER_ID,
            actorId: counterStaffUser.id,
            status: DeliveryAttemptStatus.FAILED,
            failureReason: DeliveryFailureReason.RECIPIENT_ABSENT,
            note: 'Khong nghe may',
            createdAt: new Date(),
          },
          order: makeOrder({ status: OrderStatus.DELIVERY_FAILED, version: 5 }),
          trackingCode: 'HT202611110001',
          notification: { id: 'notif-fail', userId: 'u1' },
        },
        replayed: true,
      });

      await service.recordDeliveryFailure(
        ORDER_ID,
        { reasonCode: DeliveryFailureReason.RECIPIENT_ABSENT, note: 'Khong nghe may' },
        counterStaffUser,
        IDEM_KEY,
      );

      expect(notifications.notifyManagers).not.toHaveBeenCalled();
      expect(realtime.emitToOrder).not.toHaveBeenCalled();
    });
  });

  describe('retryDelivery, startReturn, completeReturn', () => {
    it('allows MANAGER to approve retry for DELIVERY_FAILED order', async () => {
      const order = makeOrder({ status: OrderStatus.DELIVERY_FAILED });
      tx.order.findUnique.mockResolvedValue(order);
      tx.manifestItem.findFirst.mockResolvedValue({ manifestId: MANIFEST_ID, manifest: { trip: { id: TRIP_ID } } });
      tx.manifestItem.findMany.mockResolvedValue([{ status: ManifestItemStatus.UNLOADED }]);
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.OUT_FOR_DELIVERY, version: 6 });
      tx.notification.create.mockResolvedValue({
        id: 'notif-retry',
        userId: order.customerId,
        type: 'DELIVERY',
        title: 'Retry',
        body: 'Retry',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.retryDelivery(ORDER_ID, { note: 'Giao lai chieu' }, managerUser, IDEM_KEY);

      expect(res.status).toBe(OrderStatus.OUT_FOR_DELIVERY);
    });

    it('rejects startReturn for INCIDENT_HOLD order', async () => {
      tx.order.findUnique.mockResolvedValue(makeOrder({ status: OrderStatus.INCIDENT_HOLD }));

      await expect(
        service.startReturn(ORDER_ID, { reason: 'Hoan truc tiep' }, managerUser, IDEM_KEY),
      ).rejects.toMatchObject({ code: 'ORDER_NOT_RETURNABLE' });
    });

    it('completes return from RETURNING to RETURNED and sets returnedAt', async () => {
      const order = makeOrder({ status: OrderStatus.RETURNING });
      tx.order.findUnique.mockResolvedValue(order);
      tx.order.update.mockResolvedValue({
        ...order,
        status: OrderStatus.RETURNED,
        returnedAt: new Date(),
        version: 7,
      });
      tx.notification.create.mockResolvedValue({
        id: 'notif-ret',
        userId: order.customerId,
        type: 'ORDER_STATUS',
        title: 'Returned',
        body: 'Returned',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.completeReturn(
        ORDER_ID,
        { confirmationNote: 'Nguoi gui da nhan lai hang' },
        managerUser,
        IDEM_KEY,
      );

      expect(res.status).toBe(OrderStatus.RETURNED);
      expect(tx.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: OrderStatus.RETURNED,
            returnedAt: expect.any(Date),
          }),
        }),
      );
    });
  });
});
