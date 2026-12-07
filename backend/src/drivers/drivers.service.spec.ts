import { ApiException } from '../common/api-exception';
import { PrismaService } from '../prisma/prisma.service';
import { VehiclesService } from '../vehicles/vehicles.service';
import { DriversService } from './drivers.service';

const DRIVER_ID = '66666666-6666-4666-8666-666666666666';

function driverRow(overrides: Record<string, unknown> = {}) {
  return {
    id: DRIVER_ID,
    fullName: 'Le Van C',
    phone: '0900000003',
    licenseNumber: 'B2-123456',
    licenseClass: 'B2',
    defaultVehicleId: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  };
}

describe('DriversService (tài xế là dữ liệu danh mục)', () => {
  let service: DriversService;
  let prisma: any;
  let vehicles: { findOrThrow: jest.Mock };

  beforeEach(() => {
    prisma = {
      driver: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), findMany: jest.fn(), count: jest.fn() },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    vehicles = { findOrThrow: jest.fn() };
    service = new DriversService(prisma as unknown as PrismaService, vehicles as unknown as VehiclesService);
  });

  it('creates a driver from name, phone and licence without any user account', async () => {
    prisma.driver.findFirst.mockResolvedValue(null);
    prisma.driver.create.mockImplementation(async ({ data }: any) => driverRow(data));

    const res = await service.create({ fullName: 'Le Van C', phone: '0900000003', licenseNumber: 'B2-123456' });

    expect(res).toEqual(expect.objectContaining({ fullName: 'Le Van C', phone: '0900000003', isActive: true }));
    expect(res).not.toHaveProperty('userId');
    expect(prisma.driver.create).toHaveBeenCalledWith({
      data: expect.not.objectContaining({ userId: expect.anything() }),
    });
  });

  it('rejects a duplicate licence number or phone with 409 DUPLICATE', async () => {
    prisma.driver.findFirst.mockResolvedValue(driverRow());

    await expect(
      service.create({ fullName: 'Nguoi khac', phone: '0900000003', licenseNumber: 'C-000001' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE' });
    expect(prisma.driver.create).not.toHaveBeenCalled();
  });

  it('restores a soft-deleted driver with the same licence instead of failing', async () => {
    prisma.driver.findFirst.mockResolvedValue(driverRow({ deletedAt: new Date(), isActive: false }));
    prisma.driver.update.mockImplementation(async ({ data }: any) => driverRow(data));

    const res = await service.create({ fullName: 'Le Van C', phone: '0900000003', licenseNumber: 'B2-123456' });

    expect(res.isActive).toBe(true);
    expect(prisma.driver.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: DRIVER_ID }, data: expect.objectContaining({ deletedAt: null }) }),
    );
  });

  it('searches by name, phone or licence directly on the driver table', async () => {
    prisma.driver.findMany.mockResolvedValue([driverRow()]);
    prisma.driver.count.mockResolvedValue(1);

    const res = await service.list({ page: 1, pageSize: 20, search: 'Le Van' });

    expect(res.total).toBe(1);
    expect(prisma.driver.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([{ fullName: { contains: 'Le Van', mode: 'insensitive' } }]),
        }),
      }),
    );
  });

  it('returns 404 when the driver does not exist', async () => {
    prisma.driver.findFirst.mockResolvedValue(null);
    await expect(service.get(DRIVER_ID)).rejects.toBeInstanceOf(ApiException);
  });
});
