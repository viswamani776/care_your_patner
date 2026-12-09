import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { HydrationLog } from '../entities/hydration-log.entity';
import { BottleState } from '../entities/bottle-state.entity';
import { RoutineItem } from '../entities/routine-item.entity';
import { CareService } from './care.service';
import { CareController } from './care.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, HydrationLog, BottleState, RoutineItem]),
  ],
  controllers: [CareController],
  providers: [CareService],
})
export class CareModule { }

