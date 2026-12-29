import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('qr_codes')
export class QRCode {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ name: 'token_hash', unique: true, length: 128 })
  tokenHash: string;

  @Column({ name: 'location_name', length: 150 })
  locationName: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: number;

  @Column({ name: 'geofence_radius_meters', type: 'int', default: 200 })
  geofenceRadiusMeters: number;

  @Column({ name: 'valid_from', type: 'datetime' })
  validFrom: Date;

  @Index()
  @Column({ name: 'valid_until', type: 'datetime' })
  validUntil: Date;

  @Index()
  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'created_by' })
  createdBy: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
