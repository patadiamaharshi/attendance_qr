import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('holidays')
export class Holiday {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'holiday_name', length: 150 })
  holidayName: string;

  @Index({ unique: true })
  @Column({ name: 'holiday_date', type: 'date', unique: true })
  holidayDate: string;

  @Column({ length: 255, nullable: true })
  description: string;
}
