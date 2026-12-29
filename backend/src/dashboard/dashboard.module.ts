import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Employee } from '../employees/employee.entity';
import { Attendance } from '../attendance/attendance.entity';
import { Leave } from '../leaves/leave.entity';
import { QRCode } from '../qr-code/qr-code.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { DashboardService } from './dashboard.service';
import {
  DashboardController,
  HrController,
  AdminController,
} from './dashboard.controller';
import { ReportsModule } from '../reports/reports.module';
import { UsersModule } from '../users/users.module';
import { EmployeesModule } from '../employees/employees.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Employee, Attendance, Leave, QRCode, AuditLog]),
    ReportsModule,
    UsersModule,
    EmployeesModule,
  ],
  providers: [DashboardService],
  controllers: [DashboardController, HrController, AdminController],
})
export class DashboardModule {}
