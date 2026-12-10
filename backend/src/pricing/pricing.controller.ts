import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PriceQuoteRequestDto } from './dto/pricing.dto';
import { PricingService } from './pricing.service';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Public()
  @Post('quotes')
  @HttpCode(200)
  @ApiOperation({ summary: 'Tính cước vận chuyển (không cần đăng nhập)' })
  quote(@Body() dto: PriceQuoteRequestDto) {
    return this.pricing.quote(dto);
  }
}
