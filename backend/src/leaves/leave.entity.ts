import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Employee } from '../employees/employee.entity';
import { User } from '../users/user.entity';
import { LeaveType, LeaveStatus } from '../common/enums';

@Entity('leaves')
export class Leave {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, (emp) => emp.leaves, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  @Column({ name: 'leave_type', type: 'simple-enum', enum: LeaveType })
  leaveType: LeaveType;

  @Column({ name: 'start_date', type: 'date' })
  startDate: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate: string;

  @Column({ type: 'text' })
  reason: string;

  @Index()
  @Column({ type: 'simple-enum', enum: LeaveStatus, default: LeaveStatus.PENDING })
  status: LeaveStatus;

  @Column({ name: 'approved_by', nullable: true })
  approvedBy: number;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approved_by' })
  approver: User;

  @Column({ name: 'approval_remarks', type: 'text', nullable: true })
  approvalRemarks: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
