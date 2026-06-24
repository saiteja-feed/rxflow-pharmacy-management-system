import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Medicine } from './medicine.entity';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { InventoryService } from '../inventory/inventory.service';

@Injectable()
export class MedicinesService {
  constructor(
    @InjectRepository(Medicine) private repo: Repository<Medicine>,
    private inventoryService: InventoryService,
  ) {}

  findAll(search?: string) {
    if (search) {
      return this.repo.find({
        where: [{ name: ILike(`%${search}%`) }, { category: ILike(`%${search}%`) }],
        relations: ['supplier'],
        order: { name: 'ASC' },
      });
    }
    return this.repo.find({ relations: ['supplier'], order: { name: 'ASC' } });
  }

  async findOne(id: string) {
    const medicine = await this.repo.findOne({ where: { id }, relations: ['supplier'] });
    if (!medicine) throw new NotFoundException('Medicine not found');
    return medicine;
  }

  async create(dto: CreateMedicineDto) {
    const saved = await this.repo.save(this.repo.create(dto));
    await this.inventoryService.syncAlertsForMedicine(saved);
    return saved;
  }

  async update(id: string, dto: UpdateMedicineDto) {
    const medicine = await this.findOne(id);
    Object.assign(medicine, dto);
    const saved = await this.repo.save(medicine);
    await this.inventoryService.syncAlertsForMedicine(saved);
    return saved;
  }

  async remove(id: string) {
    const medicine = await this.findOne(id);
    await this.repo.remove(medicine);
    return { deleted: true };
  }

  async adjustStock(id: string, dto: AdjustStockDto) {
    const medicine = await this.findOne(id);
    medicine.stock = Math.max(0, Number(medicine.stock) + dto.delta);
    const saved = await this.repo.save(medicine);
    await this.inventoryService.syncAlertsForMedicine(saved);
    return saved;
  }

  /**
   * Intelligent Inventory Monitoring: flags every medicine at/under its reorder
   * point and suggests a quantity that brings it back to roughly 2x that point.
   * This is the rule-based version shown in the 2nd review; the roadmap item is
   * to swap this for a demand-forecasting model without changing the API shape.
   */
  async inventoryAlerts() {
    const all = await this.repo.find();
    const items = all
      .filter((m) => Number(m.stock) <= Number(m.reorderLevel))
      .map((m) => ({
        id: m.id,
        name: m.name,
        stock: m.stock,
        reorderLevel: m.reorderLevel,
        status: m.status,
        suggestedReorder: Math.max(Number(m.reorderLevel) * 2 - Number(m.stock), Number(m.reorderLevel)),
      }));
    return { count: items.length, items };
  }
}
