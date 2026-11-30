import {
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
  MediaPurpose,
  OrderStatus,
  Role,
  User,
} from '@prisma/client';
import { IdempotencyService } from '../common/idempotency.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { IncidentsService } from './incidents.service';

const ORDER_ID = '99999999-9999-4999-8999-999999999999';
const TRIP_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const DRIVER_ID = '66666666-6666-4666-8666-666666666666';
const INCIDENT_ID = 'ffffffff-1111-4111-8111-111111111111';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';

const driverUser = { id: '77777777-7777-4777-8777-777777777777', role: Role.DRIVER } as User;
const managerUser = { id: '13131313-1313-4131-8131-131313131313', role: Role.MANAGER } as User;
const staffUser = { id: '12121212-1212-4121-8121-121212121212', role: Role.STAFF } as User;

const baseOrder = {
  id: ORDER_ID,
  trackingCode: 'HT202611110001',
  customerId: '11111111-1111-4111-8111-111111111111',
  originStationId: '22222222-2222-4222-8222-222222222222',
  destinationStationId: '44444444-4444-4444-8444-444444444444',
  status: OrderStatus.IN_TRANSIT,
  version: 2,
};

const baseTrip = {
  id: TRIP_ID,
  driverId: DRIVER_ID,
  route: {
    originStationId: '22222222-2222-4222-8222-222222222222',
    destinationStationId: '44444444-4444-4444-8444-444444444444',
  },
};

describe('IncidentsService', () => {
  let service: IncidentsService;
  let prisma: any;
  let tx: any;
  let idempotency: { executeWithMeta: jest.Mock };
  let realtime: { emitToTrip: jest.Mock; emitToOrder: jest.Mock; emitToUser: jest.Mock };
  let notifications: { notifyManagers: jest.Mock };

  beforeEach(() => {
    tx = {
      trip: { findUnique: jest.fn() },
      order: { findUnique: jest.fn(), update: jest.fn() },
      driver: { findFirst: jest.fn() },
      manifestItem: { findFirst: jest.fn() },
      mediaObject: { findMany: jest.fn() },
      orderStatusHistory: { create: jest.fn() },
      incident: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), count: jest.fn() },
      notification: { create: jest.fn() },
    };
    prisma = {
      driver: { findFirst: jest.fn() },
      trip: { findUnique: jest.fn() },
      incident: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn() },
      $transaction: jest.fn(async (arg: any) => (typeof arg === 'function' ? arg(tx) : Promise.all(arg))),
    };
    idempotency = {
      executeWithMeta: jest.fn(async (_a, _o, _k, _p, work) => ({
        data: await work(tx),
        replayed: false,
      })),
    };
    realtime = { emitToTrip: jest.fn(), emitToOrder: jest.fn(), emitToUser: jest.fn() };
    notifications = { notifyManagers: jest.fn().mockResolvedValue(undefined) };

    service = new IncidentsService(
      prisma as unknown as PrismaService,
      idempotency as unknown as IdempotencyService,
      realtime as unknown as RealtimeGateway,
      notifications as unknown as NotificationsService,
    );
  });

  describe('create', () => {
    it('moves IN_TRANSIT order to INCIDENT_HOLD, emits order:status_changed, and notifies customer & managers', async () => {
      tx.trip.findUnique.mockResolvedValue(baseTrip);
      tx.driver.findFirst.mockResolvedValue({ id: DRIVER_ID, userId: driverUser.id });
      tx.order.findUnique.mockResolvedValue(baseOrder);
      tx.manifestItem.findFirst.mockResolvedValue({ id: 'mi-1', manifest: { tripId: TRIP_ID, trip: baseTrip } });
      tx.mediaObject.findMany.mockResolvedValue([{ objectKey: 'incident-evidence/2026/11/a.jpg' }]);
      tx.order.update.mockResolvedValue({ ...baseOrder, status: OrderStatus.INCIDENT_HOLD, version: 3 });
      tx.incident.create.mockResolvedValue({
        id: INCIDENT_ID,
        type: IncidentType.DAMAGED_PACKAGE,
        severity: IncidentSeverity.HIGH,
        status: IncidentStatus.OPEN,
        orderId: ORDER_ID,
        tripId: TRIP_ID,
        reportedById: driverUser.id,
        description: 'Bao bi bi rach',
        resolution: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tx.notification.create.mockResolvedValue({
        id: 'notif-1',
        userId: baseOrder.customerId,
        type: 'INCIDENT',
        title: 'Incident',
        body: 'Body',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.create(
        {
          type: IncidentType.DAMAGED_PACKAGE,
          severity: IncidentSeverity.HIGH,
          orderId: ORDER_ID,
          tripId: TRIP_ID,
          description: 'Bao bi bi rach',
          photoObjectKeys: ['incident-evidence/2026/11/a.jpg'],
        },
        driverUser,
        IDEM_KEY,
      );

      expect(res.id).toBe(INCIDENT_ID);
      expect(tx.manifestItem.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            manifest: { is: { trip: { is: { driverId: DRIVER_ID, id: TRIP_ID } } } },
          }),
        }),
      );
      expect(tx.mediaObject.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ purpose: MediaPurpose.INCIDENT_EVIDENCE }),
        }),
      );
      expect(realtime.emitToOrder).toHaveBeenCalledWith(
        ORDER_ID,
        'order:status_changed',
        expect.objectContaining({ fromStatus: OrderStatus.IN_TRANSIT, toStatus: OrderStatus.INCIDENT_HOLD }),
        3,
      );
      expect(realtime.emitToTrip).toHaveBeenCalledWith(TRIP_ID, 'incident:created', expect.any(Object));
      expect(notifications.notifyManagers).toHaveBeenCalledTimes(1);
    });

    it('rejects creating an incident for terminal order statuses (DELIVERED, RETURNED, CANCELLED)', async () => {
      for (const status of [OrderStatus.DELIVERED, OrderStatus.RETURNED, OrderStatus.CANCELLED]) {
        tx.order.findUnique.mockResolvedValue({ ...baseOrder, status });

        await expect(
          service.create(
            {
              type: IncidentType.OTHER,
              severity: IncidentSeverity.LOW,
              orderId: ORDER_ID,
              description: 'Test terminal order',
            },
            managerUser,
            IDEM_KEY,
          ),
        ).rejects.toMatchObject({ code: 'ORDER_TERMINAL_STATUS' });
      }
    });

    it('rejects when neither orderId nor tripId is provided', async () => {
      await expect(
        service.create(
          { type: IncidentType.DELAY, severity: IncidentSeverity.LOW, description: 'Ket xe' },
          managerUser,
          IDEM_KEY,
        ),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('does not create duplicate manager notifications or realtime events on idempotent replay', async () => {
      idempotency.executeWithMeta.mockResolvedValue({
        data: {
          incident: {
            id: INCIDENT_ID,
            type: IncidentType.DELAY,
            severity: IncidentSeverity.LOW,
            status: IncidentStatus.OPEN,
            orderId: ORDER_ID,
            tripId: TRIP_ID,
            reportedById: managerUser.id,
            description: 'Ket xe',
            resolution: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          customerNotification: { id: 'n1', userId: 'u1' },
          orderStatusChanged: { orderId: ORDER_ID, trackingCode: 'HT1', fromStatus: OrderStatus.IN_TRANSIT, version: 3 },
          trackingCode: 'HT1',
        },
        replayed: true,
      });

      await service.create(
        { type: IncidentType.DELAY, severity: IncidentSeverity.LOW, orderId: ORDER_ID, tripId: TRIP_ID, description: 'Ket xe' },
        managerUser,
        IDEM_KEY,
      );

      expect(notifications.notifyManagers).not.toHaveBeenCalled();
      expect(realtime.emitToOrder).not.toHaveBeenCalled();
      expect(realtime.emitToTrip).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('restores orderPreviousStatus when resolving final open incident with RESUME', async () => {
      const incident = {
        id: INCIDENT_ID,
        status: IncidentStatus.OPEN,
        orderId: ORDER_ID,
        tripId: TRIP_ID,
        orderPreviousStatus: OrderStatus.IN_TRANSIT,
      };
      tx.incident.findUnique.mockResolvedValue(incident);
      tx.incident.update.mockResolvedValue({
        ...incident,
        type: IncidentType.DAMAGED_PACKAGE,
        severity: IncidentSeverity.MEDIUM,
        status: IncidentStatus.RESOLVED,
        reportedById: driverUser.id,
        description: 'Bao bi rach',
        resolution: 'Da dong goi lai',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tx.order.findUnique.mockResolvedValue({ ...baseOrder, status: OrderStatus.INCIDENT_HOLD });
      tx.incident.count.mockResolvedValue(0);
      tx.order.update.mockResolvedValue({ ...baseOrder, status: OrderStatus.IN_TRANSIT, version: 4 });
      tx.notification.create.mockResolvedValue({
        id: 'n-upd',
        userId: baseOrder.customerId,
        type: 'INCIDENT',
        title: 'Updated',
        body: 'Da dong goi lai',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      const res = await service.update(
        INCIDENT_ID,
        { status: IncidentStatus.RESOLVED, resolution: 'Da dong goi lai', orderResolution: 'RESUME' },
        managerUser,
      );

      expect(res.status).toBe(IncidentStatus.RESOLVED);
      expect(tx.order.update).toHaveBeenCalledWith({
        where: { id: ORDER_ID },
        data: { status: OrderStatus.IN_TRANSIT, version: { increment: 1 } },
      });
      expect(realtime.emitToOrder).toHaveBeenCalledWith(
        ORDER_ID,
        'order:status_changed',
        expect.objectContaining({ fromStatus: OrderStatus.INCIDENT_HOLD, toStatus: OrderStatus.IN_TRANSIT }),
        4,
      );
    });

    it('requires orderResolution when resolving final open incident of an INCIDENT_HOLD order', async () => {
      tx.incident.findUnique.mockResolvedValue({
        id: INCIDENT_ID,
        status: IncidentStatus.OPEN,
        orderId: ORDER_ID,
        orderPreviousStatus: OrderStatus.IN_TRANSIT,
      });
      tx.incident.update.mockResolvedValue({ id: INCIDENT_ID, status: IncidentStatus.RESOLVED });
      tx.order.findUnique.mockResolvedValue({ ...baseOrder, status: OrderStatus.INCIDENT_HOLD });
      tx.incident.count.mockResolvedValue(0);

      await expect(
        service.update(INCIDENT_ID, { status: IncidentStatus.RESOLVED, resolution: 'Done' }, managerUser),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('keeps order in INCIDENT_HOLD while another open incident exists', async () => {
      const incident = {
        id: INCIDENT_ID,
        status: IncidentStatus.OPEN,
        orderId: ORDER_ID,
        tripId: TRIP_ID,
        orderPreviousStatus: OrderStatus.IN_TRANSIT,
      };
      tx.incident.findUnique.mockResolvedValue(incident);
      tx.incident.update.mockResolvedValue({
        ...incident,
        type: IncidentType.DELAY,
        severity: IncidentSeverity.LOW,
        status: IncidentStatus.RESOLVED,
        reportedById: driverUser.id,
        description: 'Delay',
        resolution: 'Resolved',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tx.order.findUnique.mockResolvedValue({ ...baseOrder, status: OrderStatus.INCIDENT_HOLD });
      tx.incident.count.mockResolvedValue(1);
      tx.notification.create.mockResolvedValue({
        id: 'n-upd2',
        userId: baseOrder.customerId,
        type: 'INCIDENT',
        title: 'Updated',
        body: 'Resolved',
        orderId: ORDER_ID,
        resourceType: 'order',
        resourceId: ORDER_ID,
        createdAt: new Date(),
      });

      await service.update(INCIDENT_ID, { status: IncidentStatus.RESOLVED, resolution: 'Resolved' }, managerUser);

      expect(tx.order.update).not.toHaveBeenCalled();
    });

    it('rejects updating an already RESOLVED or CLOSED incident', async () => {
      tx.incident.findUnique.mockResolvedValue({ id: INCIDENT_ID, status: IncidentStatus.CLOSED });

      await expect(
        service.update(INCIDENT_ID, { status: IncidentStatus.RESOLVED }, managerUser),
      ).rejects.toMatchObject({ code: 'INCIDENT_ALREADY_CLOSED' });
    });
  });

  describe('list', () => {
    it('denies STAFF with ASSIGNMENT_SCOPE_NOT_CONFIGURED and scopes DRIVER to own trips', async () => {
      await expect(service.list({ page: 1, pageSize: 20 }, staffUser)).rejects.toMatchObject({
        code: 'ASSIGNMENT_SCOPE_NOT_CONFIGURED',
      });

      prisma.driver.findFirst.mockResolvedValue({ id: DRIVER_ID });
      prisma.incident.findMany.mockResolvedValue([]);
      prisma.incident.count.mockResolvedValue(0);

      await service.list({ page: 1, pageSize: 20 }, driverUser);

      expect(prisma.incident.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ trip: { is: { driverId: DRIVER_ID } } }),
        }),
      );
    });
  });
});
