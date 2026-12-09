import {
  Entity,
  PrimaryColumn,
  Column,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('bottle_states')
@Index('IDX_bottle_user_date', ['userId', 'logDate'], { unique: true })
export class BottleState {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @Column({ type: 'date' })
  logDate: string;

  @Column({ type: 'int', default: 1000 })
  capacityMl: number;

  @Column({ type: 'int', default: 1000 })
  remainingMl: number;

  @Column({ type: 'int', default: 0 })
  refillsToday: number;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt: Date;
}

