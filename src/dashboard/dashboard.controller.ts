import { Controller, Get, Req } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@Controller('dashboard')
export class DashboardController {
  constructor(private service: DashboardService) {}

  @Get('admin')
  @Roles(Role.ADMIN)
  admin() {
    return this.service.adminOverview();
  }

  @Get('pharmacist')
  @Roles(Role.PHARMACIST, Role.ADMIN)
  pharmacist() {
    return this.service.pharmacistOverview();
  }

  @Get('customer')
  @Roles(Role.CUSTOMER)
  customer(@Req() req: any) {
    return this.service.customerOverview(req.user.userId);
  }

  @Get('sales')
  @Roles(Role.ADMIN)
  sales() {
    return this.service.salesDashboard();
  }
}
