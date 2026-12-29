import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attendance } from './attendance.entity';
import { AttendanceLog } from '../attendance-logs/attendance-log.entity';
import { Employee } from '../employees/employee.entity';
import { AttendanceService } from './attendance.service';
import { AttendanceCalculatorService } from './attendance-calculator.service';
import { AttendanceController } from './attendance.controller';
import { QRCodeModule } from '../qr-code/qr-code.module';
import { HolidayModule } from '../holidays/holiday.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attendance, AttendanceLog, Employee]),
    QRCodeModule,
    HolidayModule,
  ],
  providers: [AttendanceService, AttendanceCalculatorService],
  controllers: [AttendanceController],
  exports: [AttendanceService, AttendanceCalculatorService, TypeOrmModule],
})
export class AttendanceModule {}
