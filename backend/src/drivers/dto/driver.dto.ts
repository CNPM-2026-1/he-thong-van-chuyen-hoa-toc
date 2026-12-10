import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateIf } from 'class-validator';
import { PHONE_REGEX } from '../../auth/dto/auth.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { ToBoolean } from '../../common/utils';

/** Tài xế là dữ liệu danh mục để phân công khi lập chuyến, không có tài khoản đăng nhập. */
export class DriverInputDto {
  @ApiProperty({ example: 'Le Van C' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'fullName không được để trống' })
  @MaxLength(100)
  fullName: string;

  @ApiProperty({ example: '0900000003' })
  @Matches(PHONE_REGEX, { message: 'phone không hợp lệ' })
  phone: string;

  @ApiProperty({ example: 'B2-123456' })
  @IsString()
  @IsNotEmpty({ message: 'licenseNumber không được để trống' })
  @MaxLength(30)
  licenseNumber: string;

  @ApiPropertyOptional({ example: 'C', description: 'Hạng giấy phép lái xe (ERD: HangBang)' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  licenseClass?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, description: 'Xe mặc định; gửi null để bỏ gán' })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsUUID('all', { message: 'defaultVehicleId không hợp lệ' })
  defaultVehicleId?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDriverDto extends PartialType(DriverInputDto) {}

export class ListDriversQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;
}
