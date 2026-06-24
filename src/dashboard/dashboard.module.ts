import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { Medicine } from '../medicines/medicine.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Order } from '../orders/order.entity';
import { Prescription } from '../prescriptions/prescription.entity';
import { OrderItem } from '../orders/order-item.entity';
import { InventoryAlert } from '../inventory/inventory-alert.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Medicine,
      Supplier,
      Order,
      Prescription,
      OrderItem,
      InventoryAlert,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
