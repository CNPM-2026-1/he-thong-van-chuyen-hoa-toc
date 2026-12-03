import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { OrdersService } from './orders.service';

@ApiTags('Tracking')
@Controller('public/tracking')
export class PublicTrackingController {
  constructor(private readonly orders: OrdersService) {}

  @Public()
  @Get(':trackingCode')
  @ApiOperation({ summary: 'Tra cứu đơn theo mã vận đơn (không cần đăng nhập, không trả thông tin cá nhân)' })
  track(@Param('trackingCode') trackingCode: string) {
    return this.orders.publicTracking(trackingCode);
  }
}
