import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  Req,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AttendanceService } from './attendance.service';
import { ScanAttendanceDto, CorrectAttendanceDto } from './attendance.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles, CurrentUser, AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('scan')
  scan(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ScanAttendanceDto,
    @Req() req: Request,
  ) {
    return this.attendanceService.scanQR(user.id, dto, req.ip);
  }

  @Get('today')
  getToday(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.getTodayForUser(user.id);
  }

  @Get('my-history')
  getMyHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.attendanceService.getMyHistory(
      user.id,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Get('employee/:id')
  @Roles(RoleName.ADMIN, RoleName.HR)
  getByEmployee(
    @Param('id', ParseIntPipe) id: number,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.attendanceService.getByEmployee(
      id,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Get()
  @Roles(RoleName.ADMIN, RoleName.HR)
  findAll(
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('departmentId') departmentId?: string,
    @Query('employeeId') employeeId?: string,
    @Query('status') status?: string,
  ) {
    return this.attendanceService.findAll({
      date,
      startDate,
      endDate,
      departmentId: departmentId ? Number(departmentId) : undefined,
      employeeId: employeeId ? Number(employeeId) : undefined,
      status,
    });
  }

  @Put(':id/correction')
  @Roles(RoleName.ADMIN, RoleName.HR)
  correct(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CorrectAttendanceDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.attendanceService.correctAttendance(id, dto, user.id, req.ip);
  }
}
