import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role, User } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CancelOrderDto, CreateOrderDto, ListOrdersQueryDto, OrderReceiptDto } from './dto/order.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách đơn hàng (CUSTOMER: đơn của mình; DRIVER: đơn trên chuyến được phân công)' })
  list(@Query() query: ListOrdersQueryDto, @CurrentUser() user: User) {
    return this.orders.list(query, user);
  }

  @Post()
  @Roles(Role.CUSTOMER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID' })
  @ApiOperation({ summary: 'Tạo đơn hàng (PENDING_RECEIPT); backend tự tính cước' })
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.orders.create(dto, user, key);
  }

  @Get(':orderId')
  @ApiOperation({ summary: 'Chi tiết đơn hàng' })
  findOne(@Param('orderId', ParseUUIDPipe) orderId: string, @CurrentUser() user: User) {
    return this.orders.findOne(orderId, user);
  }

  @Get(':orderId/tracking')
  @ApiTags('Tracking')
  @ApiOperation({ summary: 'Theo dõi lịch sử trạng thái và vị trí xe của đơn' })
  tracking(@Param('orderId', ParseUUIDPipe) orderId: string, @CurrentUser() user: User) {
    return this.orders.tracking(orderId, user);
  }

  @Post(':orderId/receipt')
  @HttpCode(200)
  @Roles(Role.STAFF, Role.MANAGER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID' })
  @ApiOperation({ summary: 'Tiếp nhận đơn tại quầy bến gửi, cân lại và tính lại cước' })
  receive(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: OrderReceiptDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.orders.receive(orderId, dto, user, key);
  }

  @Post(':orderId/cancel')
  @HttpCode(200)
  @Roles(Role.CUSTOMER, Role.MANAGER, Role.ADMIN)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID' })
  @ApiOperation({ summary: 'Hủy đơn' })
  cancel(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: CancelOrderDto,
    @CurrentUser() user: User,
    @Headers('Idempotency-Key') key?: string,
  ) {
    return this.orders.cancel(orderId, dto, user, key);
  }
}
