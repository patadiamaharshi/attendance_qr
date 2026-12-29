import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Role } from '../roles/role.entity';
import { Employee } from '../employees/employee.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ name: 'employee_id', unique: true, length: 50 })
  employeeId: string;

  @Index({ unique: true })
  @Column({ unique: true, length: 150 })
  email: string;

  @Exclude()
  @Column({ select: false, length: 255 })
  password: string;

  @Column({ name: 'role_id' })
  roleId: number;

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Exclude()
  @Column({ name: 'refresh_token_hash', select: false, nullable: true, length: 255 })
  refreshTokenHash: string;

  @Exclude()
  @Column({ name: 'reset_token_hash', select: false, nullable: true, length: 255 })
  resetTokenHash: string;

  @Exclude()
  @Column({ name: 'reset_token_expires_at', select: false, type: 'datetime', nullable: true })
  resetTokenExpiresAt: Date;

  @OneToOne(() => Employee, (employee) => employee.user)
  employee: Employee;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
