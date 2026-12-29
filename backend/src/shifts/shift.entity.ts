import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Employee } from '../employees/employee.entity';

@Entity('shifts')
export class Shift {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'shift_name', unique: true, length: 100 })
  shiftName: string;

  @Column({ name: 'start_time', type: 'time' })
  startTime: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime: string;

  @Column({ name: 'grace_period', type: 'int', default: 15 })
  gracePeriod: number;

  @Column({ name: 'working_hours', type: 'decimal', precision: 4, scale: 2, default: 8.0 })
  workingHours: number;

  @Column({ name: 'break_duration_minutes', type: 'int', default: 60 })
  breakDurationMinutes: number;

  @Column({ name: 'is_overnight', default: false })
  isOvernight: boolean;

  @OneToMany(() => Employee, (employee) => employee.shift)
  employees: Employee[];
}
