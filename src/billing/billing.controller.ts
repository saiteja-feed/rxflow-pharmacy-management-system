import { Body, Controller, Post, Req } from '@nestjs/common';
import { OrdersService } from '../orders/orders.service';
import { CreateOrderDto } from '../orders/dto/create-order.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

/** Billing module — wraps order creation for pharmacist invoice generation. */
@Controller('billing')
export class BillingController {
  constructor(private ordersService: OrdersService) {}

  @Post()
  @Roles(Role.PHARMACIST, Role.ADMIN)
  create(@Req() req: any, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto.customerId, dto);
  }
}
