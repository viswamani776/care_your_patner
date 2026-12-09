import {
  Entity,
  PrimaryColumn,
  Column,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type RoutineCategory = 'water' | 'meal' | 'juice' | 'activity';
export type RoutineStatus = 'upcoming' | 'done' | 'snoozed';

@Entity('routine_items')
@Index('IDX_routine_user_date', ['userId', 'routineDate'])
export class RoutineItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({
    type: 'enum',
    enum: ['water', 'meal', 'juice', 'activity'],
    default: 'activity',
  })
  category: RoutineCategory;

  @Column({ type: 'int', nullable: true })
  amountMl: number | null;

  @Column({ type: 'varchar', length: 10 })
  scheduledTime: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  subtitle: string | null;

  @Column({ type: 'date' })
  routineDate: string;

  @Column({
    type: 'enum',
    enum: ['upcoming', 'done', 'snoozed'],
    default: 'upcoming',
  })
  status: RoutineStatus;

  @Column({ type: 'datetime', precision: 6, nullable: true })
  completedAt: Date | null;

  @Column({ type: 'datetime', precision: 6, nullable: true })
  snoozedUntil: Date | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  notifyEnabled: boolean;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt: Date;
}

