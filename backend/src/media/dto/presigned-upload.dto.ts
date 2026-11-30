import { ApiProperty } from '@nestjs/swagger';
import { MediaPurpose } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PresignedUploadDto {
  @ApiProperty({ example: 'delivery-proof.jpg', maxLength: 255 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'fileName không được để trống' })
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ enum: ['image/jpeg', 'image/png', 'application/pdf'] })
  @IsIn(['image/jpeg', 'image/png', 'application/pdf'])
  contentType: string;

  @ApiProperty({ enum: MediaPurpose })
  @IsEnum(MediaPurpose)
  purpose: MediaPurpose;
}
