import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [OrdersModule],
  controllers: [BillingController],
})
export class BillingModule {}
