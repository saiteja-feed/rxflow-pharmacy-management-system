import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Prescription } from './prescription.entity';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { UpdatePrescriptionStatusDto } from './dto/update-status.dto';

@Injectable()
export class PrescriptionsService {
  constructor(@InjectRepository(Prescription) private repo: Repository<Prescription>) {}

  // Customers only ever see their own prescriptions; staff see everyone's queue.
  findAllForRole(userId: string, role: string) {
    if (role === 'customer') {
      return this.repo.find({ where: { customerId: userId }, order: { createdAt: 'DESC' } });
    }
    return this.repo.find({ relations: ['customer'], order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const rx = await this.repo.findOne({ where: { id }, relations: ['customer'] });
    if (!rx) throw new NotFoundException('Prescription not found');
    return rx;
  }

  create(customerId: string, dto: CreatePrescriptionDto) {
    const rx = this.repo.create({ ...dto, customerId });
    return this.repo.save(rx);
  }

  async updateStatus(id: string, dto: UpdatePrescriptionStatusDto) {
    const rx = await this.findOne(id);
    rx.status = dto.status;
    return this.repo.save(rx);
  }
}
