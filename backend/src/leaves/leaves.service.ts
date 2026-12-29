import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Leave } from './leave.entity';
import { Employee } from '../employees/employee.entity';
import { LeaveStatus, LeaveType } from '../common/enums';

@Injectable()
export class LeavesService {
  constructor(
    @InjectRepository(Leave)
    private readonly leaveRepo: Repository<Leave>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  async apply(
    userId: number,
    dto: { leaveType: LeaveType; startDate: string; endDate: string; reason: string },
  ) {
    const employee = await this.employeeRepo.findOne({ where: { userId } });
    if (!employee) throw new NotFoundException('Employee profile not found');

    if (new Date(dto.endDate) < new Date(dto.startDate)) {
      throw new BadRequestException('End date cannot be before start date');
    }

    const leave = this.leaveRepo.create({
      employeeId: employee.id,
      leaveType: dto.leaveType,
      startDate: dto.startDate,
      endDate: dto.endDate,
      reason: dto.reason,
      status: LeaveStatus.PENDING,
    });
    return this.leaveRepo.save(leave);
  }

  async getMyLeaves(userId: number) {
    const employee = await this.employeeRepo.findOne({ where: { userId } });
    if (!employee) throw new NotFoundException('Employee profile not found');
    const leaves = await this.leaveRepo.find({
      where: { employeeId: employee.id },
      order: { createdAt: 'DESC' },
    });
    return {
      balance: {
        annual: employee.annualLeaveBalance,
        sick: employee.sickLeaveBalance,
        casual: employee.casualLeaveBalance,
      },
      leaves,
    };
  }

  findAll(status?: string) {
    const qb = this.leaveRepo
      .createQueryBuilder('leave')
      .leftJoinAndSelect('leave.employee', 'emp')
      .leftJoinAndSelect('emp.user', 'user')
      .leftJoinAndSelect('emp.department', 'dept')
      .orderBy('leave.createdAt', 'DESC');
    if (status) {
      qb.andWhere('leave.status = :status', { status });
    }
    return qb.getMany();
  }

  async review(
    id: number,
    status: LeaveStatus.APPROVED | LeaveStatus.REJECTED,
    reviewerUserId: number,
    remarks?: string,
  ) {
    const leave = await this.leaveRepo.findOne(id, { relations: ['employee'] });
    if (!leave) throw new NotFoundException('Leave request not found');
    if (leave.status !== LeaveStatus.PENDING) {
      throw new BadRequestException('Only pending leave requests can be reviewed');
    }

    leave.status = status;
    leave.approvedBy = reviewerUserId;
    leave.approvalRemarks = remarks || null;

    if (status === LeaveStatus.APPROVED) {
      const days =
        Math.ceil(
          (new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) /
            (1000 * 60 * 60 * 24),
        ) + 1;
      const emp = leave.employee;
      if (leave.leaveType === LeaveType.EARNED) {
        emp.annualLeaveBalance = Math.max(0, emp.annualLeaveBalance - days);
      } else if (leave.leaveType === LeaveType.SICK) {
        emp.sickLeaveBalance = Math.max(0, emp.sickLeaveBalance - days);
      } else if (leave.leaveType === LeaveType.CASUAL) {
        emp.casualLeaveBalance = Math.max(0, emp.casualLeaveBalance - days);
      }
      await this.employeeRepo.save(emp);
    }

    return this.leaveRepo.save(leave);
  }
}
