import { Controller, Get, Put, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsInt } from 'class-validator';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

class UpdateRolePermissionsDto {
  @IsArray()
  @IsInt({ each: true })
  permissionIds: number[];
}

@ApiTags('Roles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('roles')
export class RolesController {
  constructor(
    private readonly service: RolesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(':id/permissions')
  async updatePermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const role = await this.service.updatePermissions(id, dto.permissionIds);
    await this.auditLogsService.log(
      user.id,
      'ROLE_PERMISSIONS_UPDATED',
      `Updated permissions for role ${role.name}`,
    );
    return role;
  }
}
