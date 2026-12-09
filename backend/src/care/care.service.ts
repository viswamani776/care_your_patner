import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { HydrationLog } from '../entities/hydration-log.entity';
import { BottleState } from '../entities/bottle-state.entity';
import { RoutineItem } from '../entities/routine-item.entity';
import { User } from '../entities/user.entity';
import {
  CreateRoutineDto,
  LogWaterDto,
  RefillBottleDto,
  SyncBatchDto,
  UpdateGoalsDto,
  UpdateRoutineStatusDto,
} from './dto/care.dto';

@Injectable()
export class CareService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(HydrationLog)
    private readonly hydrationRepo: Repository<HydrationLog>,
    @InjectRepository(BottleState)
    private readonly bottleRepo: Repository<BottleState>,
    @InjectRepository(RoutineItem)
    private readonly routineRepo: Repository<RoutineItem>,
  ) { }

  async getDashboard(userId: string, date: string) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const logs = await this.hydrationRepo.find({
      where: { userId, logDate: date },
      order: { loggedAt: 'DESC' },
    });

    const totalConsumedMl = logs.reduce((sum, l) => sum + l.amountMl, 0);

    let bottle = await this.bottleRepo.findOne({
      where: { userId, logDate: date },
    });

    if (!bottle) {
      bottle = this.bottleRepo.create({
        id: randomUUID(),
        userId,
        logDate: date,
        capacityMl: user.bottleCapacityMl,
        remainingMl: user.bottleCapacityMl,
        refillsToday: 0,
      });
      await this.bottleRepo.save(bottle);
    }

    const routines = await this.routineRepo.find({
      where: { userId, routineDate: date },
      order: { scheduledTime: 'ASC' },
    });

    return {
      date,
      goals: {
        dailyWaterGoalMl: user.dailyWaterGoalMl,
        bottleCapacityMl: user.bottleCapacityMl,
      },
      hydration: {
        totalConsumedMl,
        remainingMl: Math.max(0, user.dailyWaterGoalMl - totalConsumedMl),
        logs,
      },
      bottle,
      routines,
    };
  }

  async logWater(userId: string, dto: LogWaterDto) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const log = this.hydrationRepo.create({
      id: dto.id || randomUUID(),
      userId,
      amountMl: dto.amountMl,
      logDate: dto.logDate,
      source: dto.source || 'quick_add',
    });
    await this.hydrationRepo.save(log);

    let bottle = await this.bottleRepo.findOne({
      where: { userId, logDate: dto.logDate },
    });
    if (!bottle) {
      bottle = this.bottleRepo.create({
        id: randomUUID(),
        userId,
        logDate: dto.logDate,
        capacityMl: user.bottleCapacityMl,
        remainingMl: Math.max(0, user.bottleCapacityMl - dto.amountMl),
        refillsToday: 0,
      });
    } else {
      bottle.remainingMl = Math.max(0, bottle.remainingMl - dto.amountMl);
    }
    await this.bottleRepo.save(bottle);

    return { log, bottle };
  }

  async refillBottle(userId: string, dto: RefillBottleDto) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const capacity = dto.capacityMl ?? user.bottleCapacityMl;
    let bottle = await this.bottleRepo.findOne({
      where: { userId, logDate: dto.logDate },
    });

    if (!bottle) {
      bottle = this.bottleRepo.create({
        id: randomUUID(),
        userId,
        logDate: dto.logDate,
        capacityMl: capacity,
        remainingMl: capacity,
        refillsToday: 1,
      });
    } else {
      bottle.capacityMl = capacity;
      bottle.remainingMl = capacity;
      bottle.refillsToday += 1;
    }

    return this.bottleRepo.save(bottle);
  }

  async createRoutine(userId: string, dto: CreateRoutineDto) {
    const item = this.routineRepo.create({
      id: dto.id || randomUUID(),
      userId,
      title: dto.title,
      category: dto.category,
      amountMl: dto.amountMl ?? null,
      scheduledTime: dto.scheduledTime,
      subtitle: dto.subtitle ?? null,
      routineDate: dto.routineDate,
      status: 'upcoming',
      notifyEnabled: dto.notifyEnabled ?? true,
    });
    return this.routineRepo.save(item);
  }

  async updateRoutineStatus(
    userId: string,
    routineId: string,
    dto: UpdateRoutineStatusDto,
  ) {
    const item = await this.routineRepo.findOne({
      where: { id: routineId, userId },
    });
    if (!item) throw new NotFoundException('Routine item not found');

    item.status = dto.status;
    if (dto.status === 'done') {
      item.completedAt = new Date();
      item.snoozedUntil = null;
    } else if (dto.status === 'snoozed') {
      const minutes = dto.snoozeMinutes ?? 10;
      item.snoozedUntil = new Date(Date.now() + minutes * 60_000);
    } else {
      item.completedAt = null;
      item.snoozedUntil = null;
    }

    return this.routineRepo.save(item);
  }

  async getWeeklyHydration(userId: string, startDate: string, endDate: string) {
    const logs = await this.hydrationRepo.find({
      where: {
        userId,
        logDate: Between(startDate, endDate),
      },
    });

    const totalsByDate: Record<string, number> = {};
    for (const log of logs) {
      totalsByDate[log.logDate] = (totalsByDate[log.logDate] || 0) + log.amountMl;
    }
    return totalsByDate;
  }

  async syncBatch(userId: string, dto: SyncBatchDto) {
    for (const log of dto.hydrationLogs) {
      await this.hydrationRepo.save({
        id: log.id,
        userId,
        amountMl: log.amountMl,
        logDate: log.logDate,
        source: log.source,
        loggedAt: new Date(log.loggedAt),
      });
    }

    for (const routine of dto.routines) {
      await this.routineRepo.save({
        id: routine.id,
        userId,
        title: routine.title,
        category: routine.category,
        amountMl: routine.amountMl ?? null,
        scheduledTime: routine.scheduledTime,
        subtitle: routine.subtitle ?? null,
        routineDate: routine.routineDate,
        status: routine.status,
        notifyEnabled: routine.notifyEnabled ?? true,
      });
    }

    if (dto.bottleState) {
      const existing = await this.bottleRepo.findOne({
        where: { userId, logDate: dto.bottleState.logDate },
      });
      await this.bottleRepo.save({
        id: existing?.id ?? randomUUID(),
        userId,
        logDate: dto.bottleState.logDate,
        capacityMl: dto.bottleState.capacityMl,
        remainingMl: dto.bottleState.remainingMl,
        refillsToday: dto.bottleState.refillsToday,
      });
    }

    return {
      syncedHydrationCount: dto.hydrationLogs.length,
      syncedRoutineCount: dto.routines.length,
      syncedAt: new Date().toISOString(),
    };
  }

  async updateGoals(userId: string, dto: UpdateGoalsDto) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (dto.dailyWaterGoalMl !== undefined) {
      user.dailyWaterGoalMl = dto.dailyWaterGoalMl;
    }
    if (dto.bottleCapacityMl !== undefined) {
      user.bottleCapacityMl = dto.bottleCapacityMl;
    }
    await this.usersRepo.save(user);

    return {
      dailyWaterGoalMl: user.dailyWaterGoalMl,
      bottleCapacityMl: user.bottleCapacityMl,
    };
  }
}

