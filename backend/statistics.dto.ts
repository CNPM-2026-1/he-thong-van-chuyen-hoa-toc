import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class DateRangeQueryDto {
  @ApiProperty({ format: 'date', example: '2026-11-01' })
  @Matches(ISO_DATE_PATTERN, { message: 'from phải có định dạng YYYY-MM-DD' })
  from: string;

  @ApiProperty({ format: 'date', example: '2026-11-30' })
  @Matches(ISO_DATE_PATTERN, { message: 'to phải có định dạng YYYY-MM-DD' })
  to: string;
}
