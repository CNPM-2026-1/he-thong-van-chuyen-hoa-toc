import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, ServiceLevel } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class CreateOrderDto {
  @ApiPropertyOptional({ example: 'Nguyen Van A', description: 'Mặc định lấy họ tên tài khoản khách' })
  @IsOptional()
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  senderName?: string;

  @ApiPropertyOptional({ example: '0900000001', description: 'Mặc định lấy SĐT tài khoản khách' })
  @IsOptional()
  @trim()
  @Matches(/^(0|\+84)\d{9,10}$/, { message: 'senderPhone không đúng định dạng số điện thoại Việt Nam' })
  senderPhone?: string;

  @ApiPropertyOptional({ example: '12 Tran Duy Hung, Cau Giay, Ha Noi', description: 'Tham khảo/liên hệ' })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(255)
  senderAddress?: string;

  @ApiProperty({ example: 'Tran Thi D' })
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  recipientName: string;

  @ApiProperty({ example: '0900000004' })
  @trim()
  @Matches(/^(0|\+84)\d{9,10}$/, { message: 'recipientPhone không đúng định dạng số điện thoại Việt Nam' })
  recipientPhone: string;

  @ApiPropertyOptional({ example: '45 Le Loi, Quan 1, TP Ho Chi Minh', description: 'Tham khảo/liên hệ; người nhận lấy hàng tại bến nhận' })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(255)
  recipientAddress?: string;

  @ApiProperty({ format: 'uuid', example: '22222222-2222-4222-8222-222222222222' })
  @IsUUID('all')
  originStationId: string;

  @ApiProperty({ format: 'uuid', example: '44444444-4444-4444-8444-444444444444' })
  @IsUUID('all')
  destinationStationId: string;

  @ApiProperty({ example: 'Tai nghe khong day' })
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  description: string;

  @ApiProperty({ minimum: 1, maximum: 50, example: 1 })
  @IsInt()
  @Min(1)
  @Max(50)
  packageCount: number;

  @ApiProperty({ minimum: 1, example: 2000, description: 'Tổng khối lượng khai báo (gram)' })
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  weightGrams: number;

  @ApiProperty({ enum: ServiceLevel, example: ServiceLevel.EXPRESS })
  @IsEnum(ServiceLevel)
  serviceLevel: ServiceLevel;

  @ApiPropertyOptional({ minimum: 0, example: 500000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  codAmountVnd?: number;

  @ApiPropertyOptional({ example: 'Hang de vo' })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class OrderReceiptDto {
  @ApiProperty({ minimum: 1, example: 2050, description: 'Khối lượng cân thực tế tại quầy (gram)' })
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  actualWeightGrams: number;

  @ApiProperty({ format: 'uuid', example: '22222222-2222-4222-8222-222222222222' })
  @IsUUID('all')
  receivedAtStationId: string;

  @ApiPropertyOptional({ example: 'Kien nguyen ven' })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CancelOrderDto {
  @ApiProperty({ example: 'Customer requested cancellation' })
  @trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}

export class ListOrdersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ format: 'uuid', description: 'Lọc theo bến gửi' })
  @IsOptional()
  @IsUUID('all')
  originStationId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Lọc theo bến nhận' })
  @IsOptional()
  @IsUUID('all')
  destinationStationId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Lọc theo tuyến' })
  @IsOptional()
  @IsUUID('all')
  routeId?: string;
}
