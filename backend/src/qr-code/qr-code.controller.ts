import { Controller, Get, Post, Put, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QRCodeService } from './qr-code.service';
import { GenerateQRDto, ValidateQRDto } from './qr-code.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@ApiTags('QR Code')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('qr')
export class QRCodeController {
  constructor(
    private readonly qrCodeService: QRCodeService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Post('generate')
  @Roles(RoleName.ADMIN)
  async generate(@Body() dto: GenerateQRDto, @CurrentUser() user: AuthenticatedUser) {
    const qr = await this.qrCodeService.generate(dto, user.id);
    await this.auditLogsService.log(
      user.id,
      'QR_GENERATED',
      `Generated QR code #${qr.id} for ${qr.locationName} (valid until ${qr.validUntil.toISOString()})`,
    );
    return qr;
  }

  @Get('active')
  @Roles(RoleName.ADMIN, RoleName.HR)
  getActive() {
    return this.qrCodeService.getActive();
  }

  @Get()
  @Roles(RoleName.ADMIN)
  getAll() {
    return this.qrCodeService.getAll();
  }

  @Post('validate')
  async validate(@Body() dto: ValidateQRDto) {
    const { qr, payload } = await this.qrCodeService.validateTokenAgainstDb(dto.token);
    return {
      valid: true,
      qrId: qr.id,
      locationName: payload.loc,
      validUntil: qr.validUntil,
    };
  }

  @Put(':id/activate')
  @Roles(RoleName.ADMIN)
  async activate(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    const res = await this.qrCodeService.setActive(id, true);
    await this.auditLogsService.log(user.id, 'QR_ACTIVATED', `Activated QR code #${id}`);
    return res;
  }

  @Put(':id/deactivate')
  @Roles(RoleName.ADMIN)
  async deactivate(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    const res = await this.qrCodeService.setActive(id, false);
    await this.auditLogsService.log(user.id, 'QR_DEACTIVATED', `Deactivated QR code #${id}`);
    return res;
  }
}
