import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryAlert } from './inventory-alert.entity';
import { Medicine } from '../medicines/medicine.entity';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryAlert) private alertsRepo: Repository<InventoryAlert>,
    @InjectRepository(Medicine) private medicinesRepo: Repository<Medicine>,
  ) {}

  findAll() {
    return this.alertsRepo.find({
      relations: ['medicine'],
      order: { createdAt: 'DESC' },
    });
  }

  async syncAlertsForMedicine(medicine: Medicine) {
    const stock = Number(medicine.stock);
    const reorder = Number(medicine.reorderLevel);
    const needsAlert = stock <= reorder;

    const existing = await this.alertsRepo.findOne({
      where: { medicineId: medicine.id, acknowledged: false },
    });

    if (!needsAlert) {
      if (existing) await this.alertsRepo.remove(existing);
      return null;
    }

    const status: 'Low' | 'Critical' = stock === 0 ? 'Critical' : 'Low';
    const suggestedReorder = Math.max(reorder * 2 - stock, reorder);

    if (existing) {
      existing.status = status;
      existing.suggestedReorder = suggestedReorder;
      return this.alertsRepo.save(existing);
    }

    return this.alertsRepo.save(
      this.alertsRepo.create({
        medicineId: medicine.id,
        status,
        suggestedReorder,
      }),
    );
  }

  async syncAllAlerts() {
    const medicines = await this.medicinesRepo.find();
    for (const m of medicines) {
      await this.syncAlertsForMedicine(m);
    }
    return this.findAll();
  }

  async acknowledge(id: string) {
    const alert = await this.alertsRepo.findOne({ where: { id } });
    if (alert) {
      alert.acknowledged = true;
      return this.alertsRepo.save(alert);
    }
    return null;
  }
}
