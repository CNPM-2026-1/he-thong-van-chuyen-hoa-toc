import { ManifestItemStatus, ManifestStatus, OrderStatus, Role, TripStatus, User } from '@prisma/client';
import { IdempotencyService } from '../common/idempotency.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ManifestService } from './manifest.service';

const ORDER_ID = '99999999-9999-4999-8999-999999999999';
const TRIP_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const MANIFEST_ID = 'bbbbbbbb-1111-4111-8111-111111111111';
const ITEM_ID = 'cccccccc-1111-4111-8111-111111111111';
const PACKAGE_ID = 'dddddddd-1111-4111-8111-111111111111';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';
const HN = '22222222-2222-4222-8222-222222222222';
const HCM = '44444444-4444-4444-8444-444444444444';

const managerUser = { id: '13131313-1313-4131-8131-131313131313', role: Role.MANAGER } as User;
const staffUser = { id: '12121212-1212-4121-8121-121212121212', role: Role.STAFF } as User;

const pkg = { id: PACKAGE_ID, packageCode: 'HT202611110001-1', orderId: ORDER_ID };
const order = {
  id: ORDER_ID,
  trackingCode: 'HT202611110001',
  status: OrderStatus.RECEIVED,
  originStationId: HN,
  destinationStationId: HCM,
  packageCount: 1,
  packages: [pkg],
  version: 3,
};
const trip = { id: TRIP_ID, code: 'HN-HCM-01', status: TripStatus.PLANNED, route: { originStationId: HN, destinationStationId: HCM } };

describe('ManifestService – sự kiện realtime cho trang Chi tiết đơn (BUG-TRK-002)', () => {
  let service: ManifestService;
  let prisma: any;
  let tx: any;
  let idempotency: { execute: jest.Mock };
  let realtime: { emitToTrip: jest.Mock; emitToOrder: jest.Mock; emitToUser: jest.Mock };
  let notifications: { notifyManagers: jest.Mock };

  const statusEvents = () => realtime.emitToOrder.mock.calls.filter(([, event]) => event === 'order:status_changed');

  beforeEach(() => {
    tx = {
      trip: { findUnique: jest.fn(), update: jest.fn().mockResolvedValue({ version: 7 }) },
      order: { findUnique: jest.fn(), findUniqueOrThrow: jest.fn(), update: jest.fn() },
      manifest: { upsert: jest.fn(), update: jest.fn() },
      manifestItem: {
        findFirst: jest.fn().mockResolvedValue(null),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn(),
        count: jest.fn(),
      },
      orderStatusHistory: { create: jest.fn() },
      incident: { findFirst: jest.fn(), create: jest.fn() },
    };
    prisma = {
      manifestItem: { findUnique: jest.fn() },
      $transaction: jest.fn(async (work: any) => work(tx)),
    };
    idempotency = { execute: jest.fn(async (_u, _o, _k, _p, work) => work(tx)) };
    realtime = { emitToTrip: jest.fn(), emitToOrder: jest.fn(), emitToUser: jest.fn() };
    notifications = { notifyManagers: jest.fn().mockResolvedValue(undefined) };

    service = new ManifestService(
      prisma as unknown as PrismaService,
      idempotency as unknown as IdempotencyService,
      realtime as unknown as RealtimeGateway,
      notifications as unknown as NotificationsService,
    );

    tx.trip.findUnique.mockResolvedValue(trip);
    tx.manifest.upsert.mockResolvedValue({ id: MANIFEST_ID, status: ManifestStatus.OPEN });
    tx.manifestItem.findMany.mockResolvedValue([
      { id: ITEM_ID, packageId: PACKAGE_ID, status: ManifestItemStatus.PENDING_LOAD, scannedAt: null, package: { ...pkg, order } },
    ]);
  });

  describe('addOrderToManifest', () => {
    it('đơn RECEIVED → WAITING_FOR_DISPATCH: gửi order:status_changed vào room của đơn', async () => {
      tx.order.findUnique.mockResolvedValue(order);
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.WAITING_FOR_DISPATCH, version: 4 });

      await service.addOrderToManifest(TRIP_ID, { orderId: ORDER_ID }, managerUser, IDEM_KEY);

      expect(realtime.emitToTrip).toHaveBeenCalledWith(TRIP_ID, 'manifest:updated', expect.any(Object), 7);
      expect(statusEvents()).toEqual([
        [
          ORDER_ID,
          'order:status_changed',
          expect.objectContaining({
            orderId: ORDER_ID,
            trackingCode: order.trackingCode,
            fromStatus: OrderStatus.RECEIVED,
            toStatus: OrderStatus.WAITING_FOR_DISPATCH,
            actorId: managerUser.id,
          }),
          4,
        ],
      ]);
    });

    it('đơn đã WAITING_FOR_DISPATCH (thêm kiện lần nữa): không gửi order:status_changed', async () => {
      tx.order.findUnique.mockResolvedValue({ ...order, status: OrderStatus.WAITING_FOR_DISPATCH });

      await service.addOrderToManifest(TRIP_ID, { orderId: ORDER_ID }, managerUser, IDEM_KEY);

      expect(tx.order.update).not.toHaveBeenCalled();
      expect(statusEvents()).toHaveLength(0);
    });

    it('trả lại kết quả idempotency đã lưu: không gửi lại order:status_changed', async () => {
      idempotency.execute.mockResolvedValueOnce({ tripId: TRIP_ID, manifestId: MANIFEST_ID, addedCount: 1, resourceVersion: 7, items: [] });

      await service.addOrderToManifest(TRIP_ID, { orderId: ORDER_ID }, managerUser, IDEM_KEY);

      expect(statusEvents()).toHaveLength(0);
    });
  });

  describe('updateItem', () => {
    const scanned = (status: ManifestItemStatus, tripStatus: TripStatus, orderStatus: OrderStatus) => {
      prisma.manifestItem.findUnique.mockResolvedValue({
        id: ITEM_ID,
        status,
        manifestId: MANIFEST_ID,
        packageId: PACKAGE_ID,
        package: { ...pkg, order: { ...order, status: orderStatus } },
        manifest: { tripId: TRIP_ID, trip: { ...trip, status: tripStatus } },
      });
      tx.order.findUniqueOrThrow.mockResolvedValue({ ...order, status: orderStatus, version: 5 });
      tx.manifestItem.findUniqueOrThrow.mockResolvedValue({ id: ITEM_ID, status: ManifestItemStatus.UNLOADED, scannedAt: new Date() });
    };

    it('dỡ kiện cuối cùng → AT_DESTINATION: gửi order:status_changed', async () => {
      scanned(ManifestItemStatus.LOADED, TripStatus.ARRIVED, OrderStatus.IN_TRANSIT);
      tx.manifestItem.count.mockResolvedValue(0);
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.AT_DESTINATION, version: 6 });

      await service.updateItem(ITEM_ID, { status: ManifestItemStatus.UNLOADED }, staffUser);

      expect(realtime.emitToOrder).toHaveBeenCalledWith(ORDER_ID, 'manifest:item_scanned', expect.any(Object), 6);
      expect(statusEvents()).toEqual([
        [
          ORDER_ID,
          'order:status_changed',
          expect.objectContaining({ fromStatus: OrderStatus.IN_TRANSIT, toStatus: OrderStatus.AT_DESTINATION, actorId: staffUser.id }),
          6,
        ],
      ]);
    });

    it('còn kiện chưa dỡ: đơn chưa đổi trạng thái, không gửi order:status_changed', async () => {
      scanned(ManifestItemStatus.LOADED, TripStatus.ARRIVED, OrderStatus.IN_TRANSIT);
      tx.manifestItem.count.mockResolvedValue(1);

      await service.updateItem(ITEM_ID, { status: ManifestItemStatus.UNLOADED }, staffUser);

      expect(statusEvents()).toHaveLength(0);
    });

    it('xếp kiện lên xe (LOADED): không gửi order:status_changed', async () => {
      scanned(ManifestItemStatus.PENDING_LOAD, TripStatus.BOARDING, OrderStatus.WAITING_FOR_DISPATCH);

      await service.updateItem(ITEM_ID, { status: ManifestItemStatus.LOADED }, staffUser);

      expect(realtime.emitToOrder).toHaveBeenCalledWith(ORDER_ID, 'manifest:item_scanned', expect.any(Object), 5);
      expect(statusEvents()).toHaveLength(0);
    });

    it('ghi kiện hỏng → INCIDENT_HOLD: gửi order:status_changed', async () => {
      scanned(ManifestItemStatus.PENDING_LOAD, TripStatus.BOARDING, OrderStatus.WAITING_FOR_DISPATCH);
      tx.order.update.mockResolvedValue({ ...order, status: OrderStatus.INCIDENT_HOLD, version: 6 });
      tx.incident.create.mockResolvedValue({ id: 'eeeeeeee-1111-4111-8111-111111111111', description: 'Thung bep' });

      await service.updateItem(ITEM_ID, { status: ManifestItemStatus.DAMAGED, note: 'Thung bep' }, staffUser);

      expect(statusEvents()).toEqual([
        [
          ORDER_ID,
          'order:status_changed',
          expect.objectContaining({
            fromStatus: OrderStatus.WAITING_FOR_DISPATCH,
            toStatus: OrderStatus.INCIDENT_HOLD,
            reason: 'Thung bep',
          }),
          6,
        ],
      ]);
    });
  });
});
