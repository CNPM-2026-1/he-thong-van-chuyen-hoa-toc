import { CodReconciliationStatus, CodTransactionStatus, Role, User } from '@prisma/client';
import { IdempotencyService } from '../common/idempotency.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CodService } from './cod.service';

const TRIP_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const TX_1 = 'dddddddd-1111-4111-8111-111111111111';
const TX_2 = 'dddddddd-2222-4222-8222-222222222222';
const IDEM_KEY = '11111111-2222-4333-8444-555555555555';

const managerUser = { id: 'manager-1', role: Role.MANAGER } as User;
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
      codTransaction: { findMany: jest.fn(), count: jest.fn() },
      codReconciliation: { findMany: jest.fn(), count: jest.fn() },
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
        {
          id: TX_1, orderId: 'order-1', tripId: TRIP_ID, collectedById: staffUser.id, amountVnd: 500000,
          status: CodTransactionStatus.PENDING_REMITTANCE, collectedAt, note: null,
          order: { trackingCode: 'HT202611110001' }, trip: { code: 'TRIP-01' }, collectedBy: { fullName: 'Tran Thi B' },
        },
      ]);
      prisma.codTransaction.count.mockResolvedValue(1);

      const res = await service.listTransactions({ page: 1, pageSize: 20, tripId: TRIP_ID }, managerUser);

      expect(res).toEqual({
        items: [{
          id: TX_1, orderId: 'order-1', trackingCode: 'HT202611110001', tripId: TRIP_ID, tripCode: 'TRIP-01',
          collectedById: staffUser.id, collectedByName: 'Tran Thi B', amountVnd: 500000,
          status: CodTransactionStatus.PENDING_REMITTANCE, collectedAt, note: null,
        }],
        page: 1,
        total: 1,
      });
    });

    it('denies STAFF and CUSTOMER with FORBIDDEN (only MANAGER/ADMIN view COD)', async () => {
      await expect(service.listTransactions({ page: 1, pageSize: 20 }, staffUser)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      await expect(service.listTransactions({ page: 1, pageSize: 20 }, customerUser)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
    });
  });

  describe('listReconciliations', () => {
    it('returns reconciliation history of a trip with trip code, reconciler and transaction count', async () => {
      const createdAt = new Date('2026-11-12T10:00:00Z');
      prisma.codReconciliation.findMany.mockResolvedValue([
        {
          id: 'rec-1', tripId: TRIP_ID, reconciledById: managerUser.id, expectedAmountVnd: 700000,
          countedAmountVnd: 650000, differenceVnd: -50000, status: CodReconciliationStatus.MISMATCH_PENDING_REVIEW,
          note: 'Thiếu 50.000', createdAt, trip: { code: 'TRIP-01' }, reconciledBy: { fullName: 'Quan Ly' },
          _count: { items: 2 },
        },
      ]);
      prisma.codReconciliation.count.mockResolvedValue(1);

      const res = await service.listReconciliations({ page: 1, pageSize: 20, tripId: TRIP_ID }, managerUser);

      expect(prisma.codReconciliation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ tripId: TRIP_ID }) }),
      );
      expect(res.items[0]).toEqual({
        id: 'rec-1', tripId: TRIP_ID, tripCode: 'TRIP-01', reconciledById: managerUser.id, reconciledByName: 'Quan Ly',
        transactionCount: 2, expectedAmountVnd: 700000, countedAmountVnd: 650000, differenceVnd: -50000,
        status: CodReconciliationStatus.MISMATCH_PENDING_REVIEW, note: 'Thiếu 50.000', createdAt,
      });
    });

    it('denies STAFF with FORBIDDEN', async () => {
      await expect(service.listReconciliations({ page: 1, pageSize: 20 }, staffUser)).rejects.toMatchObject({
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
