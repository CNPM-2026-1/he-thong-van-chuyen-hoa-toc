import { Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PublicTrackingController } from './public-tracking.controller';

@Module({
  imports: [PricingModule, RealtimeModule],
  controllers: [OrdersController, PublicTrackingController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
