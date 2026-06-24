import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Medicine } from '../medicines/medicine.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Order } from '../orders/order.entity';
import { Prescription, PrescriptionStatus } from '../prescriptions/prescription.entity';
import { OrderItem } from '../orders/order-item.entity';
import { InventoryAlert } from '../inventory/inventory-alert.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Medicine) private medicinesRepo: Repository<Medicine>,
    @InjectRepository(Supplier) private suppliersRepo: Repository<Supplier>,
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(Prescription) private prescriptionsRepo: Repository<Prescription>,
    @InjectRepository(OrderItem) private orderItemsRepo: Repository<OrderItem>,
    @InjectRepository(InventoryAlert) private alertsRepo: Repository<InventoryAlert>,
  ) {}

  async adminOverview() {
    const medicines = await this.medicinesRepo.find({ relations: ['supplier'] });
    const suppliers = await this.suppliersRepo.find();
    const orders = await this.ordersRepo.find();
    const alerts = await this.alertsRepo.find({ where: { acknowledged: false } });

    const lowCount = medicines.filter((m) => Number(m.stock) <= Number(m.reorderLevel)).length;
    const categories = new Set(medicines.map((m) => m.category)).size;
    const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0);

    const stockByCategory: Record<string, number> = {};
    medicines.forEach((m) => {
      stockByCategory[m.category] = (stockByCategory[m.category] || 0) + Number(m.stock);
    });

    const monthlyRevenue = this.groupRevenueByMonth(orders, 6);

    return {
      stats: {
        totalMedicines: medicines.length,
        categories,
        lowStockAlerts: lowCount,
        activeSuppliers: suppliers.filter((s) => s.status === 'Active').length,
        totalSuppliers: suppliers.length,
        monthlyRevenue: Math.round(totalRevenue / 1000),
        revenueGrowth: 13,
      },
      alerts: { count: alerts.length, items: alerts },
      stockByCategory,
      monthlyRevenue,
    };
  }

  async pharmacistOverview() {
    const prescriptions = await this.prescriptionsRepo.find({ relations: ['customer'] });
    const orders = await this.ordersRepo.find();
    const medicines = await this.medicinesRepo.find();

    const pending = prescriptions.filter((p) => p.status === PrescriptionStatus.PENDING).length;
    const todayOrders = orders.filter((o) => this.isToday(o.createdAt));
    const lowStock = medicines.filter((m) => Number(m.stock) <= Number(m.reorderLevel)).length;

    const queue = prescriptions
      .filter((p) => p.status !== PrescriptionStatus.DISPENSED)
      .map((p) => ({
        id: p.id,
        customer: p.customer?.name ?? 'Unknown',
        items: p.items,
        status: p.status,
      }));

    return {
      stats: {
        pendingPrescriptions: pending,
        billsToday: todayOrders.length,
        billsTodayTotal: todayOrders.reduce((s, o) => s + Number(o.total), 0),
        lowStockItems: lowStock,
      },
      queue,
    };
  }

  async customerOverview(customerId: string) {
    const orders = await this.ordersRepo.find({
      where: { customerId },
      relations: ['items', 'items.medicine'],
      order: { createdAt: 'DESC' },
    });
    const prescriptions = await this.prescriptionsRepo.find({ where: { customerId } });

    const activeOrders = orders.filter((o) => o.status === 'Processing').length;
    const approvedRx = prescriptions.filter((p) => p.status === PrescriptionStatus.VERIFIED || p.status === PrescriptionStatus.DISPENSED).length;

    return {
      stats: {
        ordersThisYear: orders.length,
        lastOrderDate: orders[0]?.createdAt ?? null,
        prescriptionsOnFile: prescriptions.length,
        approvedPrescriptions: approvedRx,
        activeOrders,
      },
      recentOrders: orders.slice(0, 3).map((o) => this.formatOrder(o)),
    };
  }

  async salesDashboard() {
    const orders = await this.ordersRepo.find({
      relations: ['customer', 'items'],
      order: { createdAt: 'DESC' },
    });

    const monthlyRevenue = this.groupRevenueByMonth(orders, 6);
    const topSellers = await this.topSellingMedicines(5);

    const transactions = orders.map((o) => ({
      id: `INV-${o.id.slice(0, 8).toUpperCase()}`,
      customer: o.customer?.name ?? 'Walk-in',
      items: o.items?.length ?? 0,
      amount: Number(o.total),
      date: o.createdAt.toISOString().slice(0, 10),
      mode: o.paymentMode,
    }));

    return {
      monthlyRevenue,
      topSellers,
      transactions,
      totalRevenue: orders.reduce((s, o) => s + Number(o.total), 0),
      totalOrders: orders.length,
    };
  }

  private async topSellingMedicines(limit: number) {
    const items = await this.orderItemsRepo.find({ relations: ['medicine'] });
    const counts: Record<string, { name: string; units: number }> = {};

    for (const item of items) {
      const name = item.medicine?.name?.split(' ')[0] ?? 'Unknown';
      if (!counts[name]) counts[name] = { name, units: 0 };
      counts[name].units += item.quantity;
    }

    return Object.values(counts)
      .sort((a, b) => b.units - a.units)
      .slice(0, limit);
  }

  private groupRevenueByMonth(orders: Order[], months: number) {
    const labels: string[] = [];
    const data: number[] = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString('en-US', { month: 'short' });
      labels.push(label);

      const monthTotal = orders
        .filter((o) => {
          const created = new Date(o.createdAt);
          return created.getMonth() === d.getMonth() && created.getFullYear() === d.getFullYear();
        })
        .reduce((s, o) => s + Number(o.total), 0);

      data.push(Math.round(monthTotal / 1000));
    }

    return { labels, data };
  }

  private isToday(date: Date) {
    const d = new Date(date);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  }

  private formatOrder(order: Order) {
    const itemSummary = order.items
      ?.map((i) => `${i.medicine?.name ?? 'Item'} ×${i.quantity}`)
      .join(', ') ?? '';

    return {
      id: order.id,
      date: order.createdAt.toISOString().slice(0, 10),
      items: itemSummary,
      total: Number(order.total),
      status: order.status,
    };
  }
}
