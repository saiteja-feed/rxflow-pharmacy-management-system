import { Controller, Get, Param, Patch } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('inventory')
export class InventoryController {
  constructor(private service: InventoryService) {}

  @Get('alerts')
  @Roles(Role.ADMIN, Role.PHARMACIST)
  findAll() {
    return this.service.findAll();
  }

  @Patch('alerts/:id/acknowledge')
  @Roles(Role.ADMIN)
  acknowledge(@Param('id') id: string) {
    return this.service.acknowledge(id);
  }
}
