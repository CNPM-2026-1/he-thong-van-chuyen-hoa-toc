import { CodReconciliationStatus, CodTransactionStatus, Role, User } from '@prisma/client';
import { IdempotencyService } from '../common/idempotency.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CodService } from './cod.service';

const TRIP_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const DRIVER_ID = '66666666-6666-4666-8666-666666666666';
const TX_1 = 'dddddddd-1111-4111-8111-111111111111';
const TX_2 = 'dddddddd-2222-4222-8222-222222222222';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';

const managerUser = { id: 'manager-1', role: Role.MANAGER } as User;
const driverUser = { id: 'driver-user-1', role: Role.DRIVER } as User;
const staffUser = { id: 'staff-1', role: Role.STAFF } as User;
const customerUser = { id: 'customer-1', role: Role.CUSTOMER } as User;

describe('CodService', () => {
  let service: CodService;
  let prisma: any;
  let tx: any;
  let idempotency: { executeWithMeta: jest.Mock };
  let realtime: { emitToTrip: jest.Mock };

  beforeEach(() => {
    tx = {
      trip: { findUnique: jest.fn(), update: jest.fn() },
      codTransaction: { findMany: jest.fn(), updateMany: jest.fn() },
      codReconciliation: { create: jest.fn() },
      codReconciliationItem: { createMany: jest.fn() },
    };
    prisma = {
      driver: { findFirst: jest.fn() },
      codTransaction: { findMany: jest.fn(), count: jest.fn() },
      $transaction: jest.fn(async (queries: any[]) => Promise.all(queries)),
    };
    idempotency = {
      executeWithMeta: jest.fn(async (_a, _o, _k, _p, work) => ({
        data: await work(tx),
        replayed: false,
      })),
    };
    realtime = { emitToTrip: jest.fn() };

    service = new CodService(
      prisma as unknown as PrismaService,
      idempotency as unknown as IdempotencyService,
      realtime as unknown as RealtimeGateway,
    );
  });

  describe('listTransactions', () => {
    it('allows MANAGER to list COD transactions with pagination', async () => {
      const collectedAt = new Date('2026-11-11T09:00:00Z');
      prisma.codTransaction.findMany.mockResolvedValue([
        { id: TX_1, orderId: 'order-1', tripId: TRIP_ID, amountVnd: 500000, status: CodTransactionStatus.PENDING_REMITTANCE, collectedAt },
      ]);
      prisma.codTransaction.count.mockResolvedValue(1);

      const res = await service.listTransactions({ page: 1, pageSize: 20, tripId: TRIP_ID }, managerUser);

      expect(res).toEqual({
        items: [{ id: TX_1, orderId: 'order-1', tripId: TRIP_ID, amountVnd: 500000, status: CodTransactionStatus.PENDING_REMITTANCE, collectedAt }],
        page: 1,
        total: 1,
      });
    });

    it('scopes DRIVER query strictly to their own driverId', async () => {
      prisma.driver.findFirst.mockResolvedValue({ id: DRIVER_ID, userId: driverUser.id });
      prisma.codTransaction.findMany.mockResolvedValue([]);
      prisma.codTransaction.count.mockResolvedValue(0);

      await service.listTransactions({ page: 1, pageSize: 20 }, driverUser);

      expect(prisma.codTransaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ driverId: DRIVER_ID }),
        }),
      );
    });

    it('denies STAFF with ASSIGNMENT_SCOPE_NOT_CONFIGURED and CUSTOMER with FORBIDDEN', async () => {
      await expect(service.listTransactions({ page: 1, pageSize: 20 }, staffUser)).rejects.toMatchObject({
        code: 'ASSIGNMENT_SCOPE_NOT_CONFIGURED',
      });
      await expect(service.listTransactions({ page: 1, pageSize: 20 }, customerUser)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
    });
  });

  describe('createReconciliation', () => {
    it('marks transactions RECONCILED and emits cod:reconciled when countedAmountVnd matches expected', async () => {
      tx.trip.findUnique.mockResolvedValue({ id: TRIP_ID, version: 2 });
      tx.codTransaction.findMany.mockResolvedValue([
        { id: TX_1, amountVnd: 300000 },
        { id: TX_2, amountVnd: 200000 },
      ]);
      tx.codReconciliation.create.mockResolvedValue({
        id: 'recon-1',
        tripId: TRIP_ID,
        expectedAmountVnd: 500000,
        countedAmountVnd: 500000,
        differenceVnd: 0,
        status: CodReconciliationStatus.MATCHED,
        createdAt: new Date('2026-11-11T10:00:00Z'),
      });
      tx.trip.update.mockResolvedValue({ id: TRIP_ID, version: 3 });

      const res = await service.createReconciliation(
        { tripId: TRIP_ID, transactionIds: [TX_1, TX_2], countedAmountVnd: 500000 },
        managerUser,
        IDEM_KEY,
      );

      expect(res.status).toBe(CodReconciliationStatus.MATCHED);
      expect(res.differenceVnd).toBe(0);
      expect(tx.codTransaction.updateMany).toHaveBeenCalledWith({
        where: { id: { in: [TX_1, TX_2] }, status: CodTransactionStatus.PENDING_REMITTANCE },
        data: { status: CodTransactionStatus.RECONCILED },
      });
      expect(realtime.emitToTrip).toHaveBeenCalledWith(
        TRIP_ID,
        'cod:reconciled',
        expect.objectContaining({ status: CodReconciliationStatus.MATCHED, differenceVnd: 0 }),
        3,
      );
    });

    it('sets MISMATCH_PENDING_REVIEW and keeps transactions PENDING_REMITTANCE on mismatch', async () => {
      tx.trip.findUnique.mockResolvedValue({ id: TRIP_ID, version: 2 });
      tx.codTransaction.findMany.mockResolvedValue([{ id: TX_1, amountVnd: 500000 }]);
      tx.codReconciliation.create.mockResolvedValue({
        id: 'recon-2',
        tripId: TRIP_ID,
        expectedAmountVnd: 500000,
        countedAmountVnd: 450000,
        differenceVnd: -50000,
        status: CodReconciliationStatus.MISMATCH_PENDING_REVIEW,
        createdAt: new Date('2026-11-11T10:00:00Z'),
      });
      tx.trip.update.mockResolvedValue({ id: TRIP_ID, version: 3 });

      const res = await service.createReconciliation(
        { tripId: TRIP_ID, transactionIds: [TX_1], countedAmountVnd: 450000, note: 'Thieu 50k' },
        managerUser,
        IDEM_KEY,
      );

      expect(res.status).toBe(CodReconciliationStatus.MISMATCH_PENDING_REVIEW);
      expect(res.differenceVnd).toBe(-50000);
      expect(tx.codTransaction.updateMany).not.toHaveBeenCalled();
    });

    it('rejects duplicate transactionIds and non-reconcilable transactions', async () => {
      await expect(
        service.createReconciliation(
          { tripId: TRIP_ID, transactionIds: [TX_1, TX_1], countedAmountVnd: 500000 },
          managerUser,
          IDEM_KEY,
        ),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

      tx.trip.findUnique.mockResolvedValue({ id: TRIP_ID });
      tx.codTransaction.findMany.mockResolvedValue([]);
      await expect(
        service.createReconciliation(
          { tripId: TRIP_ID, transactionIds: [TX_1], countedAmountVnd: 500000 },
          managerUser,
          IDEM_KEY,
        ),
      ).rejects.toMatchObject({ code: 'COD_TRANSACTION_NOT_RECONCILABLE' });
    });

    it('does not re-emit cod:reconciled on idempotent replay', async () => {
      idempotency.executeWithMeta.mockResolvedValue({
        data: {
          reconciliation: {
            id: 'recon-1',
            tripId: TRIP_ID,
            expectedAmountVnd: 500000,
            countedAmountVnd: 500000,
            differenceVnd: 0,
            status: CodReconciliationStatus.MATCHED,
            createdAt: new Date(),
          },
          tripVersion: 3,
        },
        replayed: true,
      });

      await service.createReconciliation(
        { tripId: TRIP_ID, transactionIds: [TX_1], countedAmountVnd: 500000 },
        managerUser,
        IDEM_KEY,
      );

      expect(realtime.emitToTrip).not.toHaveBeenCalled();
    });
  });
});
