import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('orders')
export class OrdersController {
  constructor(private service: OrdersService) {}

  @Get()
  findAll(@Req() req: any) {
    return this.service.findAllForRole(req.user.userId, req.user.role);
  }

  // Declared before ':id' so "summary" is never parsed as an order id.
  @Get('summary')
  @Roles(Role.ADMIN)
  summary() {
    return this.service.salesSummary();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.PHARMACIST, Role.CUSTOMER, Role.ADMIN)
  create(@Req() req: any, @Body() dto: CreateOrderDto) {
    const customerId = req.user.role === 'customer' ? req.user.userId : dto.customerId;
    return this.service.create(customerId, dto);
  }
}
