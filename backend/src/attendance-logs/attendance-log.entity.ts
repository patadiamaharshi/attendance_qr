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
import { Attendance } from '../attendance/attendance.entity';
import { QRCode } from '../qr-code/qr-code.entity';
import { ScanType } from '../common/enums';

@Entity('attendance_logs')
export class AttendanceLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  @Index()
  @Column({ name: 'attendance_id' })
  attendanceId: number;

  @ManyToOne(() => Attendance, (att) => att.logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attendance_id' })
  attendance: Attendance;

  @Column({ name: 'scan_type', type: 'simple-enum', enum: ScanType })
  scanType: ScanType;

  @Index()
  @Column({ name: 'scan_timestamp', type: 'datetime' })
  scanTimestamp: Date;

  @Column({ name: 'qr_code_id', nullable: true })
  qrCodeId: number;

  @ManyToOne(() => QRCode, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'qr_code_id' })
  qrCode: QRCode;

  @Column({ name: 'device_info', length: 255, nullable: true })
  deviceInfo: string;

  @Column({ length: 255, nullable: true })
  location: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
