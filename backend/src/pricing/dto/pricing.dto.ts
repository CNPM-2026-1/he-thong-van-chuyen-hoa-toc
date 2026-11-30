import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceLevel } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class PriceQuoteRequestDto {
  @ApiProperty({ format: 'uuid', example: '33333333-3333-4333-8333-333333333333' })
  @IsUUID('all')
  routeId: string;

  @ApiProperty({ minimum: 1, example: 2000, description: 'Tổng khối lượng (gram)' })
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
  codAmountVnd?: number;
}
