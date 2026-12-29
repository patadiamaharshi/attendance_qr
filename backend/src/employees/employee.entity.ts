import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Department } from '../departments/department.entity';
import { Shift } from '../shifts/shift.entity';
import { Attendance } from '../attendance/attendance.entity';
import { Leave } from '../leaves/leave.entity';
import { EmployeeStatus } from '../common/enums';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ name: 'user_id', unique: true })
  userId: number;

  @OneToOne(() => User, (user) => user.employee, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'first_name', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', length: 100 })
  lastName: string;

  @Column({ length: 30, nullable: true })
  phone: string;

  @Index()
  @Column({ name: 'department_id', nullable: true })
  departmentId: number;

  @ManyToOne(() => Department, (dept) => dept.employees, { eager: true, nullable: true })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'shift_id', nullable: true })
  shiftId: number;

  @ManyToOne(() => Shift, (shift) => shift.employees, { eager: true, nullable: true })
  @JoinColumn({ name: 'shift_id' })
  shift: Shift;

  @Column({ length: 100, nullable: true })
  designation: string;

  @Column({ name: 'joining_date', type: 'date' })
  joiningDate: string;

  @Column({
    name: 'employee_status',
    type: 'simple-enum',
    enum: EmployeeStatus,
    default: EmployeeStatus.ACTIVE,
  })
  employeeStatus: EmployeeStatus;

  @Column({ name: 'annual_leave_balance', type: 'int', default: 12 })
  annualLeaveBalance: number;

  @Column({ name: 'sick_leave_balance', type: 'int', default: 8 })
  sickLeaveBalance: number;

  @Column({ name: 'casual_leave_balance', type: 'int', default: 6 })
  casualLeaveBalance: number;

  @OneToMany(() => Attendance, (att) => att.employee)
  attendances: Attendance[];

  @OneToMany(() => Leave, (leave) => leave.employee)
  leaves: Leave[];
}
