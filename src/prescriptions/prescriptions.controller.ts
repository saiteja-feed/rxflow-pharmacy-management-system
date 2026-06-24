import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { UpdatePrescriptionStatusDto } from './dto/update-status.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private service: PrescriptionsService) {}

  @Get()
  findAll(@Req() req: any) {
    return this.service.findAllForRole(req.user.userId, req.user.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.CUSTOMER)
  create(@Req() req: any, @Body() dto: CreatePrescriptionDto) {
    return this.service.create(req.user.userId, dto);
  }

  // Pharmacist Desk -> Prescription Processing (Pending -> Verified -> Dispensed)
  @Patch(':id/status')
  @Roles(Role.PHARMACIST, Role.ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdatePrescriptionStatusDto) {
    return this.service.updateStatus(id, dto);
  }
}
