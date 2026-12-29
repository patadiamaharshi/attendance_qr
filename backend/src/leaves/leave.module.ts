import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Leave } from './leave.entity';
import { Employee } from '../employees/employee.entity';
import { LeavesService } from './leaves.service';
import { LeavesController } from './leaves.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Leave, Employee])],
  providers: [LeavesService],
  controllers: [LeavesController],
  exports: [LeavesService, TypeOrmModule],
})
export class LeaveModule {}
