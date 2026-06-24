import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { MedicinesService } from './medicines.service';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('medicines')
export class MedicinesController {
  constructor(private service: MedicinesService) {}

  // Any authenticated role can browse the catalog (Customer "availability check" included).
  @Get()
  findAll(@Query('search') search?: string) {
    return this.service.findAll(search);
  }

  // Must be declared before ':id' so Nest doesn't treat "inventory" as an id.
  @Get('inventory/alerts')
  @Roles(Role.ADMIN, Role.PHARMACIST)
  inventoryAlerts() {
    return this.service.inventoryAlerts();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateMedicineDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateMedicineDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/stock')
  @Roles(Role.ADMIN, Role.PHARMACIST)
  adjustStock(@Param('id') id: string, @Body() dto: AdjustStockDto) {
    return this.service.adjustStock(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
