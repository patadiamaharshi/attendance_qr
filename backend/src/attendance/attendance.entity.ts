import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';
import { Employee } from '../employees/employee.entity';
import { AttendanceLog } from '../attendance-logs/attendance-log.entity';
import { AttendanceStatus } from '../common/enums';

@Entity('attendances')
@Unique(['employeeId', 'attendanceDate'])
export class Attendance {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, (emp) => emp.attendances, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  @Index()
  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate: string;

  @Column({ name: 'check_in_time', type: 'datetime', nullable: true })
  checkInTime: Date;

  @Column({ name: 'check_out_time', type: 'datetime', nullable: true })
  checkOutTime: Date;

  @Column({ name: 'total_working_hours', type: 'decimal', precision: 5, scale: 2, default: 0 })
  totalWorkingHours: number;

  @Column({ name: 'break_duration_minutes', type: 'int', default: 0 })
  breakDurationMinutes: number;

  @Column({ name: 'late_minutes', type: 'int', default: 0 })
  lateMinutes: number;

  @Column({ name: 'early_departure_minutes', type: 'int', default: 0 })
  earlyDepartureMinutes: number;

  @Column({ name: 'overtime_minutes', type: 'int', default: 0 })
  overtimeMinutes: number;

  @Column({
    name: 'attendance_status',
    type: 'simple-enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.INCOMPLETE,
  })
  attendanceStatus: AttendanceStatus;

  @Column({ name: 'correction_reason', type: 'text', nullable: true })
  correctionReason: string;

  @Column({ name: 'corrected_by', nullable: true })
  correctedBy: number;

  @OneToMany(() => AttendanceLog, (log) => log.attendance)
  logs: AttendanceLog[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
