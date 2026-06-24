import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Medicine } from '../medicines/medicine.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { InventoryService } from '../inventory/inventory.service';

const TAX_RATE = 0.05;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    private dataSource: DataSource,
    private inventoryService: InventoryService,
  ) {}

  findAllForRole(userId: string, role: string) {
    const opts = { relations: ['customer', 'items', 'items.medicine'], order: { createdAt: 'DESC' as const } };
    if (role === 'customer') {
      return this.ordersRepo.find({ where: { customerId: userId }, ...opts });
    }
    return this.ordersRepo.find(opts);
  }

  async findOne(id: string) {
    const order = await this.ordersRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /**
   * Billing module: builds the order, snapshots unit prices, decrements stock,
   * and computes tax — all inside one DB transaction so a bill is never half-saved.
   */
  async create(customerId: string | undefined, dto: CreateOrderDto) {
    return this.dataSource.transaction(async (manager) => {
      let subtotal = 0;
      const items: OrderItem[] = [];

      for (const line of dto.items) {
        const medicine = await manager.findOne(Medicine, { where: { id: line.medicineId } });
        if (!medicine) throw new BadRequestException(`Medicine ${line.medicineId} not found`);
        if (Number(medicine.stock) < line.quantity) {
          throw new BadRequestException(`Insufficient stock for ${medicine.name}`);
        }

        medicine.stock = Number(medicine.stock) - line.quantity;
        await manager.save(medicine);
        await this.inventoryService.syncAlertsForMedicine(medicine);

        items.push(
          manager.create(OrderItem, {
            medicineId: medicine.id,
            quantity: line.quantity,
            unitPrice: medicine.price,
          }),
        );
        subtotal += Number(medicine.price) * line.quantity;
      }

      const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
      const order = manager.create(Order, {
        customerId: customerId ?? dto.customerId,
        items,
        subtotal,
        tax,
        total: subtotal + tax,
        status: OrderStatus.PROCESSING,
        paymentMode: dto.paymentMode ?? 'Cash',
      });
      return manager.save(order);
    });
  }

  // Backs the Admin Sales Dashboard.
  async salesSummary() {
    const orders = await this.ordersRepo.find();
    return {
      totalOrders: orders.length,
      totalRevenue: orders.reduce((sum, o) => sum + Number(o.total), 0),
    };
  }
}
