import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryAlert } from './inventory-alert.entity';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { Medicine } from '../medicines/medicine.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InventoryAlert, Medicine])],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
