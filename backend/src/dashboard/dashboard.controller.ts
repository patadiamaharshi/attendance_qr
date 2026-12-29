import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt } from 'class-validator';
import { DashboardService } from './dashboard.service';
import { ReportsService } from '../reports/reports.service';
import { UsersService } from '../users/users.service';
import { EmployeesService } from '../employees/employees.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateEmployeeDto } from '../employees/employee.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';

class UpdateUserRoleDto {
  @IsInt()
  roleId: number;
}

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('employee')
  getEmployee(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.getEmployeeDashboard(user.id);
  }
}

@ApiTags('HR')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.HR, RoleName.ADMIN)
@Controller('hr')
export class HrController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.dashboardService.getHrDashboard();
  }

  @Get('attendance-report')
  getAttendanceReport(
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const now = new Date();
    return this.reportsService.getMonthlyReport(
      month ? Number(month) : now.getMonth() + 1,
      year ? Number(year) : now.getFullYear(),
      departmentId ? Number(departmentId) : undefined,
    );
  }

  @Get('absent-employees')
  getAbsentEmployees(@Query('date') date?: string) {
    return this.dashboardService.getAbsentEmployees(date);
  }
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly usersService: UsersService,
    private readonly employeesService: EmployeesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.dashboardService.getAdminDashboard();
  }

  @Get('users')
  getUsers() {
    return this.usersService.findAll();
  }

  @Post('create-hr')
  async createHr(@Body() dto: CreateEmployeeDto, @CurrentUser() user: AuthenticatedUser) {
    const created = await this.employeesService.create(dto, RoleName.HR);
    await this.auditLogsService.log(
      user.id,
      'HR_CREATED',
      `Created HR account ${dto.employeeId} (${dto.email})`,
    );
    return created;
  }

  @Put('users/:id/role')
  async updateUserRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const updated = await this.usersService.updateRole(id, dto.roleId);
    await this.auditLogsService.log(
      user.id,
      'USER_ROLE_CHANGED',
      `Changed role of user #${id} to role #${dto.roleId}`,
    );
    return updated;
  }

  @Get('audit-logs')
  getAuditLogs(@Query('page') page = '1', @Query('limit') limit = '50') {
    return this.auditLogsService.findAll(Number(page), Number(limit));
  }
}
