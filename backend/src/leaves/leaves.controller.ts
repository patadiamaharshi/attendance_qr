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
import { IsEnum, IsDateString, IsString, IsOptional } from 'class-validator';
import { LeavesService } from './leaves.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { LeaveStatus, LeaveType, RoleName } from '../common/enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

class ApplyLeaveDto {
  @IsEnum(LeaveType)
  leaveType: LeaveType;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsString()
  reason: string;
}

class ReviewLeaveDto {
  @IsOptional()
  @IsString()
  remarks?: string;
}

@ApiTags('Leaves')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leaves')
export class LeavesController {
  constructor(
    private readonly service: LeavesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Post('apply')
  async apply(@CurrentUser() user: AuthenticatedUser, @Body() dto: ApplyLeaveDto) {
    const leave = await this.service.apply(user.id, dto);
    await this.auditLogsService.log(
      user.id,
      'LEAVE_APPLIED',
      `Applied for ${dto.leaveType} leave (${dto.startDate} to ${dto.endDate})`,
    );
    return leave;
  }

  @Get('my-leaves')
  getMyLeaves(@CurrentUser() user: AuthenticatedUser) {
    return this.service.getMyLeaves(user.id);
  }

  @Get()
  @Roles(RoleName.ADMIN, RoleName.HR)
  findAll(@Query('status') status?: string) {
    return this.service.findAll(status);
  }

  @Put(':id/approve')
  @Roles(RoleName.ADMIN, RoleName.HR)
  async approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewLeaveDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const res = await this.service.review(id, LeaveStatus.APPROVED, user.id, dto?.remarks);
    await this.auditLogsService.log(user.id, 'LEAVE_APPROVED', `Approved leave request #${id}`);
    return res;
  }

  @Put(':id/reject')
  @Roles(RoleName.ADMIN, RoleName.HR)
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewLeaveDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const res = await this.service.review(id, LeaveStatus.REJECTED, user.id, dto?.remarks);
    await this.auditLogsService.log(user.id, 'LEAVE_REJECTED', `Rejected leave request #${id}`);
    return res;
  }
}
