import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/rbac.guard';
import { Roles } from '../common/decorators';
import { RoleName } from '../common/enums';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.HR)
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('daily')
  getDaily(@Query('date') date?: string) {
    return this.service.getDailyReport(date);
  }

  @Get('monthly')
  getMonthly(
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const now = new Date();
    return this.service.getMonthlyReport(
      month ? Number(month) : now.getMonth() + 1,
      year ? Number(year) : now.getFullYear(),
      departmentId ? Number(departmentId) : undefined,
    );
  }

  @Get('employee/:id')
  getEmployee(
    @Param('id', ParseIntPipe) id: number,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.service.getEmployeeReport(
      id,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Get('export/excel')
  async exportExcel(
    @Res() res: Response,
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const now = new Date();
    const m = month ? Number(month) : now.getMonth() + 1;
    const y = year ? Number(year) : now.getFullYear();
    const buffer = await this.service.exportExcel(m, y, departmentId ? Number(departmentId) : undefined);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename=attendance_${y}_${m}.xlsx`);
    res.send(buffer);
  }

  @Get('export/pdf')
  async exportPdf(
    @Res() res: Response,
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const now = new Date();
    const m = month ? Number(month) : now.getMonth() + 1;
    const y = year ? Number(year) : now.getFullYear();
    const buffer = await this.service.exportPdf(m, y, departmentId ? Number(departmentId) : undefined);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=attendance_${y}_${m}.pdf`);
    res.send(buffer);
  }
}
