import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { User } from '../entities/user.entity';
import { HydrationLog } from '../entities/hydration-log.entity';
import { BottleState } from '../entities/bottle-state.entity';
import { RoutineItem } from '../entities/routine-item.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(HydrationLog)
    private readonly hydrationRepo: Repository<HydrationLog>,
    @InjectRepository(BottleState)
    private readonly bottleRepo: Repository<BottleState>,
    @InjectRepository(RoutineItem)
    private readonly routineRepo: Repository<RoutineItem>,
  ) {}

  async getOverview(date: string) {
    const users = await this.usersRepo.find({ where: { role: 'user' } });
    const logs = await this.hydrationRepo.find({ where: { logDate: date } });
    const routines = await this.routineRepo.find({ where: { routineDate: date } });

    const totalWaterMl = logs.reduce((s, l) => s + l.amountMl, 0);
    const doneRoutines = routines.filter((r) => r.status === 'done').length;

    return {
      date,
      totalUsers: users.length,
      totalWaterMl,
      totalRoutines: routines.length,
      doneRoutines,
      completionRate:
        routines.length > 0 ? Math.round((doneRoutines / routines.length) * 100) : 0,
    };
  }

  async listUsers(date: string) {
    const users = await this.usersRepo.find({
      order: { createdAt: 'DESC' },
    });
    const logs = await this.hydrationRepo.find({ where: { logDate: date } });
    const bottles = await this.bottleRepo.find({ where: { logDate: date } });

    const waterByUser: Record<string, number> = {};
    for (const l of logs) {
      waterByUser[l.userId] = (waterByUser[l.userId] || 0) + l.amountMl;
    }

    const bottleByUser: Record<string, BottleState> = {};
    for (const b of bottles) {
      bottleByUser[b.userId] = b;
    }

    return users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      name: u.name,
      role: u.role,
      dateOfBirth: String(u.dateOfBirth).slice(0, 10),
      dailyWaterGoalMl: u.dailyWaterGoalMl,
      bottleCapacityMl: u.bottleCapacityMl,
      todayWaterMl: waterByUser[u.id] || 0,
      refillsToday: bottleByUser[u.id]?.refillsToday ?? 0,
      createdAt: u.createdAt,
    }));
  }

  async updateUserTargets(
    userId: string,
    dailyWaterGoalMl: number,
    bottleCapacityMl: number,
  ) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    user.dailyWaterGoalMl = dailyWaterGoalMl;
    user.bottleCapacityMl = bottleCapacityMl;
    await this.usersRepo.save(user);

    return {
      id: user.id,
      dailyWaterGoalMl: user.dailyWaterGoalMl,
      bottleCapacityMl: user.bottleCapacityMl,
    };
  }

  async getUserRoutines(userId: string, date: string) {
    return this.routineRepo.find({
      where: { userId, routineDate: date },
      order: { scheduledTime: 'ASC' },
    });
  }

  async assignRoutineToUser(
    userId: string,
    payload: {
      title: string;
      category: 'water' | 'meal' | 'juice' | 'activity';
      amountMl?: number | null;
      scheduledTime: string;
      subtitle?: string | null;
      routineDate: string;
    },
  ) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const item = this.routineRepo.create({
      id: randomUUID(),
      userId,
      title: payload.title,
      category: payload.category,
      amountMl: payload.amountMl ?? null,
      scheduledTime: payload.scheduledTime,
      subtitle: payload.subtitle ?? 'Assigned by Admin',
      routineDate: payload.routineDate,
      status: 'upcoming',
      notifyEnabled: true,
    });
    return this.routineRepo.save(item);
  }

  async updateRoutine(
    routineId: string,
    payload: {
      title?: string;
      category?: 'water' | 'meal' | 'juice' | 'activity';
      amountMl?: number | null;
      scheduledTime?: string;
      subtitle?: string | null;
      notifyEnabled?: boolean;
    },
  ) {
    const existing = await this.routineRepo.findOne({ where: { id: routineId } });
    if (!existing) throw new NotFoundException('Routine not found');

    if (payload.title !== undefined) existing.title = payload.title;
    if (payload.category !== undefined) existing.category = payload.category;
    if (payload.amountMl !== undefined) existing.amountMl = payload.amountMl;
    if (payload.scheduledTime !== undefined) existing.scheduledTime = payload.scheduledTime;
    if (payload.subtitle !== undefined) existing.subtitle = payload.subtitle;
    if (payload.notifyEnabled !== undefined) existing.notifyEnabled = payload.notifyEnabled;

    return this.routineRepo.save(existing);
  }

  async copyDayToDates(
    userId: string,
    sourceDate: string,
    targetDates: string[],
  ) {
    const sourceItems = await this.routineRepo.find({
      where: { userId, routineDate: sourceDate },
    });
    let copiedCount = 0;
    for (const targetDate of targetDates) {
      if (targetDate === sourceDate) continue;
      for (const item of sourceItems) {
        const clone = this.routineRepo.create({
          id: randomUUID(),
          userId,
          title: item.title,
          category: item.category,
          amountMl: item.amountMl,
          scheduledTime: item.scheduledTime,
          subtitle: item.subtitle,
          routineDate: targetDate,
          status: 'upcoming',
          notifyEnabled: item.notifyEnabled,
        });
        await this.routineRepo.save(clone);
        copiedCount += 1;
      }
    }
    return { copiedCount };
  }

  async generateWeeklyWaterAndMeals(userId: string, weekDates: string[]) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const goalMl = user.dailyWaterGoalMl || 3700;
    const perSlotMl = 200;
    const slotCount = Math.floor(goalMl / perSlotMl);
    const remainderMl = goalMl % perSlotMl;

    // Spread water slots from 07:30 to 21:30
    const startMin = 7 * 60 + 30;
    const endMin = 21 * 60 + 30;
    const stepMin = slotCount > 1 ? Math.floor((endMin - startMin) / (slotCount - 1)) : 60;

    let createdCount = 0;
    for (const dateIso of weekDates) {
      for (let i = 0; i < slotCount; i++) {
        const totalMin = startMin + i * stepMin;
        const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
        const mm = String(totalMin % 60).padStart(2, '0');
        const amt = i === slotCount - 1 && remainderMl > 0 ? perSlotMl + remainderMl : perSlotMl;

        const waterItem = this.routineRepo.create({
          id: randomUUID(),
          userId,
          title: 'Drink Water',
          category: 'water',
          amountMl: amt,
          scheduledTime: `${hh}:${mm}`,
          subtitle: 'Mon–Sun',
          routineDate: dateIso,
          status: 'upcoming',
          notifyEnabled: true,
        });
        await this.routineRepo.save(waterItem);
        createdCount += 1;
      }

      // 3 daily meals
      const meals = [
        { title: 'Breakfast', time: '09:00' },
        { title: 'Lunch', time: '12:30' },
        { title: 'Dinner', time: '20:00' },
      ];
      for (const m of meals) {
        const mealItem = this.routineRepo.create({
          id: randomUUID(),
          userId,
          title: m.title,
          category: 'meal',
          amountMl: null,
          scheduledTime: m.time,
          subtitle: 'Mon–Sun',
          routineDate: dateIso,
          status: 'upcoming',
          notifyEnabled: true,
        });
        await this.routineRepo.save(mealItem);
        createdCount += 1;
      }
    }

    return { createdCount, perSlotMl, goalMl };
  }

  async getUserHistory(userId: string, date: string) {
    return this.routineRepo.find({
      where: { userId, routineDate: date, status: 'done' },
      order: { completedAt: 'DESC' },
    });
  }

  async revertRoutineToUpcoming(routineId: string) {
    const existing = await this.routineRepo.findOne({ where: { id: routineId } });
    if (!existing) throw new NotFoundException('Routine not found');

    if (existing.category === 'water' && existing.amountMl) {
      const logToRemove = await this.hydrationRepo.findOne({
        where: {
          userId: existing.userId,
          logDate: existing.routineDate,
          amountMl: existing.amountMl,
        },
        order: { loggedAt: 'DESC' },
      });
      if (logToRemove) {
        await this.hydrationRepo.remove(logToRemove);
      }
    }

    existing.status = 'upcoming';
    existing.completedAt = null;
    existing.snoozedUntil = null;
    return this.routineRepo.save(existing);
  }

  async deleteRoutine(routineId: string) {
    const existing = await this.routineRepo.findOne({ where: { id: routineId } });
    if (!existing) throw new NotFoundException('Routine not found');
    await this.routineRepo.remove(existing);
    return { deleted: true, id: routineId };
  }
}

