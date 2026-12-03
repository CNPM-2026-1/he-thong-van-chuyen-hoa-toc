import { Body, Controller, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role, User } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CompleteReturnDto, DeliveryConfirmDto, DeliveryFailedDto, RetryDeliveryDto, StartReturnDto } from './dto/delivery.dto';
import { DeliveryService } from './delivery.service';

@ApiTags('Delivery')
@ApiBearerAuth()
@Controller('orders/:orderId')
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  @Post('delivery/start')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Bắt đầu trả hàng tại quầy bến nhận' })
  start(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.startDelivery(orderId, user, key);
  }

  @Post('delivery/otp')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Gửi OTP nhận hàng cho người nhận' })
  requestOtp(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.requestDeliveryOtp(orderId, user, key);
  }

  @Post('delivery/confirm')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Xác nhận trả hàng bằng OTP người nhận đọc' })
  confirm(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: DeliveryConfirmDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.confirmDelivery(orderId, dto, user, key);
  }

  @Post('delivery/failed')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Ghi nhận trả hàng không thành công' })
  failed(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: DeliveryFailedDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.recordDeliveryFailure(orderId, dto, user, key);
  }

  @Post('delivery/retry')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Duyệt giao lại đơn đã giao thất bại' })
  retry(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: RetryDeliveryDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.retryDelivery(orderId, dto, user, key);
  }

  @Post('return')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Bắt đầu hoàn hàng theo quyết định quản lý' })
  startReturn(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: StartReturnDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.startReturn(orderId, dto, user, key);
  }

  @Post('return/complete')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Xác nhận đơn đã hoàn về bến gửi' })
  completeReturn(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: CompleteReturnDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.delivery.completeReturn(orderId, dto, user, key);
  }
}
