import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

class SettingItemDto {
  @IsString()
  settingKey: string;

  @IsString()
  settingValue: string;

  @IsOptional()
  @IsString()
  description?: string;
}

class UpdateSettingsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SettingItemDto)
  settings: SettingItemDto[];
}

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.HR)
  findAll() {
    return this.settingsService.findAll();
  }

  @Put()
  @Roles(RoleName.ADMIN)
  async update(@Body() dto: UpdateSettingsDto, @CurrentUser() user: AuthenticatedUser) {
    const updated = [];
    for (const item of dto.settings) {
      updated.push(
        await this.settingsService.upsert(item.settingKey, item.settingValue, item.description),
      );
    }
    await this.auditLogsService.log(
      user.id,
      'SETTINGS_UPDATED',
      `Updated ${updated.length} system setting(s)`,
    );
    return updated;
  }
}
