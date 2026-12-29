import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceLog } from './attendance-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AttendanceLog])],
  exports: [TypeOrmModule],
})
export class AttendanceLogsModule {}
