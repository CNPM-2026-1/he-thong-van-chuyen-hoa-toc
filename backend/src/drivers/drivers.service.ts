import { Injectable } from '@nestjs/common';
import { Driver, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ApiException } from '../common/api-exception';
import { OK_MESSAGE, paginated, skipTake } from '../common/utils';
import { VehiclesService } from '../vehicles/vehicles.service';
import { DriverInputDto, ListDriversQueryDto, UpdateDriverDto } from './dto/driver.dto';

export function toDriverResponse(d: Driver) {
  return {
    id: d.id,
    fullName: d.fullName,
    phone: d.phone,
    licenseNumber: d.licenseNumber,
    licenseClass: d.licenseClass,
    defaultVehicleId: d.defaultVehicleId,
    isActive: d.isActive,
  };
}

/** Tài xế là dữ liệu danh mục: quản lý nhà xe khai báo để phân công khi lập chuyến. */
@Injectable()
export class DriversService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vehicles: VehiclesService,
  ) {}

  async list(q: ListDriversQueryDto) {
    const s = q.search?.trim();
    const where: Prisma.DriverWhereInput = {
      deletedAt: null,
      isActive: q.isActive,
      ...(s && {
        OR: [
          { licenseNumber: { contains: s, mode: 'insensitive' } },
          { fullName: { contains: s, mode: 'insensitive' } },
          { phone: { contains: s } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.driver.findMany({ where, orderBy: { createdAt: 'desc' }, ...skipTake(q) }),
      this.prisma.driver.count({ where }),
    ]);
    return paginated(items.map(toDriverResponse), q.page, total);
  }

  async get(id: string) {
    return toDriverResponse(await this.findOrThrow(id));
  }

  async create(dto: DriverInputDto) {
    if (dto.defaultVehicleId) await this.vehicles.findOrThrow(dto.defaultVehicleId);

    // Hồ sơ cũ đã xóa mềm có cùng số bằng lái hoặc SĐT -> khôi phục thay vì báo trùng
    const existing = await this.prisma.driver.findFirst({
      where: { OR: [{ licenseNumber: dto.licenseNumber }, { phone: dto.phone }] },
    });
    if (existing && !existing.deletedAt) {
      throw ApiException.conflict('DUPLICATE', 'Số bằng lái hoặc số điện thoại đã có trong danh sách tài xế');
    }
    const data = { ...dto, isActive: dto.isActive ?? true, deletedAt: null };
    const driver = existing
      ? await this.prisma.driver.update({ where: { id: existing.id }, data })
      : await this.prisma.driver.create({ data });
    return toDriverResponse(driver);
  }

  async update(id: string, dto: UpdateDriverDto) {
    await this.findOrThrow(id);
    if (dto.defaultVehicleId) await this.vehicles.findOrThrow(dto.defaultVehicleId);
    const driver = await this.prisma.driver.update({ where: { id }, data: dto });
    return toDriverResponse(driver);
  }

  async remove(id: string) {
    await this.findOrThrow(id);
    await this.prisma.driver.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    return OK_MESSAGE;
  }

  private async findOrThrow(id: string) {
    const row = await this.prisma.driver.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw ApiException.notFound('Không tìm thấy tài xế');
    return row;
  }
}
