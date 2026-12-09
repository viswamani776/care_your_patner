import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('hydration_logs')
@Index('IDX_hydration_user_date', ['userId', 'logDate'])
export class HydrationLog {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @Column({ type: 'int' })
  amountMl: number;

  @Column({ type: 'date' })
  logDate: string;

  @Column({ type: 'varchar', length: 40, default: 'quick_add' })
  source: string;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  loggedAt: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt: Date;
}

