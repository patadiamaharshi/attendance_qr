import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto, UpdateEmployeeDto, UpdateMyProfileDto } from './employee.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@ApiTags('Employees')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
  constructor(
    private readonly service: EmployeesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get('me/profile')
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.service.findByUserId(user.id);
  }

  @Put('me/profile')
  updateMyProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateMyProfileDto) {
    return this.service.updateMyProfile(user.id, dto);
  }

  @Get()
  @Roles(RoleName.ADMIN, RoleName.HR)
  findAll(
    @Query('departmentId') departmentId?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findAll({
      departmentId: departmentId ? Number(departmentId) : undefined,
      search,
      status,
    });
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.HR)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN, RoleName.HR)
  async create(@Body() dto: CreateEmployeeDto, @CurrentUser() user: AuthenticatedUser) {
    const created = await this.service.create(dto, RoleName.EMPLOYEE);
    await this.auditLogsService.log(
      user.id,
      'EMPLOYEE_CREATED',
      `Created employee ${dto.employeeId} (${dto.firstName} ${dto.lastName})`,
    );
    return created;
  }

  @Put(':id')
  @Roles(RoleName.ADMIN, RoleName.HR)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const updated = await this.service.update(id, dto);
    await this.auditLogsService.log(
      user.id,
      'EMPLOYEE_UPDATED',
      `Updated employee record #${id}`,
    );
    return updated;
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN, RoleName.HR)
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    const result = await this.service.deactivate(id);
    await this.auditLogsService.log(user.id, 'EMPLOYEE_DEACTIVATED', `Deactivated employee #${id}`);
    return result;
  }
}
