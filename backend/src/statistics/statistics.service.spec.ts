import { CodTransactionStatus, OrderStatus, Role, ServiceLevel, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StatisticsService } from './statistics.service';

const managerUser = { id: 'manager-1', role: Role.MANAGER } as User;
const driverUser = { id: 'driver-1', role: Role.DRIVER } as User;

describe('StatisticsService', () => {
  let service: StatisticsService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      order: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      codTransaction: {
        aggregate: jest.fn(),
      },
      incident: {
        count: jest.fn(),
      },
    };
    service = new StatisticsService(prisma as unknown as PrismaService);
  });

  describe('overview', () => {
    it('aggregates overview metrics and defaults null COD sum to 0', async () => {
      prisma.order.count
        .mockResolvedValueOnce(120)
        .mockResolvedValueOnce(15)
        .mockResolvedValueOnce(90)
        .mockResolvedValueOnce(4)
        .mockResolvedValueOnce(2);
      prisma.codTransaction.aggregate.mockResolvedValue({ _sum: { amountVnd: null } });
      prisma.incident.count.mockResolvedValue(3);

      const res = await service.overview({ from: '2026-11-01', to: '2026-11-30' }, managerUser);

      expect(res).toEqual({
        from: '2026-11-01',
        to: '2026-11-30',
        totalOrders: 120,
        ordersInTransit: 15,
        deliveredOrders: 90,
        returnedOrders: 4,
        returnsInProgress: 2,
        totalCodVnd: 0,
        openIncidents: 3,
      });
    });
  });

  describe('orders', () => {
    it('groups orders by status and service level', async () => {
      prisma.order.groupBy
        .mockResolvedValueOnce([
          { status: OrderStatus.DELIVERED, _count: { _all: 10 } },
          { status: OrderStatus.IN_TRANSIT, _count: { _all: 3 } },
        ])
        .mockResolvedValueOnce([
          { serviceLevel: ServiceLevel.EXPRESS, _count: { _all: 8 } },
          { serviceLevel: ServiceLevel.STANDARD, _count: { _all: 5 } },
        ]);

      const res = await service.orders({ from: '2026-11-01', to: '2026-11-15' }, managerUser);

      expect(res).toEqual({
        from: '2026-11-01',
        to: '2026-11-15',
        byStatus: { DELIVERED: 10, IN_TRANSIT: 3 },
        byServiceLevel: { EXPRESS: 8, STANDARD: 5 },
      });
    });
  });

  describe('cod', () => {
    it('sums collected, reconciled, and pending (PENDING_REMITTANCE + REMITTED) COD amounts', async () => {
      prisma.codTransaction.aggregate
        .mockResolvedValueOnce({ _sum: { amountVnd: 1500000 } })
        .mockResolvedValueOnce({ _sum: { amountVnd: 1000000 } })
        .mockResolvedValueOnce({ _sum: { amountVnd: 500000 } });

      const res = await service.cod({ from: '2026-11-01', to: '2026-11-30' }, managerUser);

      expect(res).toEqual({
        from: '2026-11-01',
        to: '2026-11-30',
        collectedVnd: 1500000,
        reconciledVnd: 1000000,
        pendingVnd: 500000,
      });
      expect(prisma.codTransaction.aggregate).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: [CodTransactionStatus.PENDING_REMITTANCE, CodTransactionStatus.REMITTED] },
          }),
        }),
      );
    });
  });

  describe('authorization and date validation', () => {
    it('forbids non-MANAGER/ADMIN roles', async () => {
      await expect(service.overview({ from: '2026-11-01', to: '2026-11-30' }, driverUser)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
    });

    it('rejects reversed range, non-YYYY-MM-DD timestamps, and impossible calendar dates', async () => {
      await expect(service.overview({ from: '2026-11-30', to: '2026-11-01' }, managerUser)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
      await expect(
        service.overview({ from: '2026-11-01T00:00:00Z', to: '2026-11-30' }, managerUser),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      await expect(service.overview({ from: '2026-02-31', to: '2026-03-05' }, managerUser)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
    });
  });
});
