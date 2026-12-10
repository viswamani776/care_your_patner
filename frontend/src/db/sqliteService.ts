import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import { BottleState, HydrationLog, RoutineItem, WeeklyDayStat } from '../types/care';

const DB_NAME = 'care_app_offline';
const WEB_STORE_KEY = 'care_app_sqlite_web_store_v7';
const OLD_WEB_STORE_KEY = 'care_app_sqlite_web_store_v6';

interface WebStore {
  hydrationLogs: HydrationLog[];
  bottleStates: Record<string, BottleState>;
  routines: RoutineItem[];
  settings: {
    dailyWaterGoalMl: number;
    bottleCapacityMl: number;
  };
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function buildSeedRoutines(_dateIso: string, _markInitialDone = false): RoutineItem[] {
  return [];
}

function buildSeedWebStore(): WebStore {
  const today = getTodayIso();

  return {
    hydrationLogs: [],
    bottleStates: {
      [today]: {
        logDate: today,
        capacityMl: 1000,
        remainingMl: 1000,
        refillsToday: 0,
        synced: 0,
      },
    },
    routines: buildSeedRoutines(today, false),
    settings: {
      dailyWaterGoalMl: 3700,
      bottleCapacityMl: 1000,
    },
  };
}

class OfflineSqliteService {
  private sqlite: SQLiteConnection | null = null;
  private db: SQLiteDBConnection | null = null;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    if (Capacitor.isNativePlatform()) {
      this.sqlite = new SQLiteConnection(CapacitorSQLite);
      const ret = await this.sqlite.checkConnectionsConsistency();
      const isConn = (await this.sqlite.isConnection(DB_NAME, false)).result;
      if (ret.result && isConn) {
        this.db = await this.sqlite.retrieveConnection(DB_NAME, false);
      } else {
        this.db = await this.sqlite.createConnection(
          DB_NAME,
          false,
          'no-encryption',
          1,
          false,
        );
      }
      await this.db.open();
      await this.createNativeTables();
      await this.seedNativeIfEmpty();
    } else {
      localStorage.removeItem(OLD_WEB_STORE_KEY);
      const raw = localStorage.getItem(WEB_STORE_KEY);
      if (!raw) {
        localStorage.setItem(WEB_STORE_KEY, JSON.stringify(buildSeedWebStore()));
      }
    }

    this.initialized = true;
  }

  private async createNativeTables(): Promise<void> {
    if (!this.db) return;
    const schema = `
      CREATE TABLE IF NOT EXISTS hydration_logs (
        id TEXT PRIMARY KEY NOT NULL,
        amountMl INTEGER NOT NULL,
        logDate TEXT NOT NULL,
        source TEXT NOT NULL,
        loggedAt TEXT NOT NULL,
        synced INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS bottle_states (
        logDate TEXT PRIMARY KEY NOT NULL,
        capacityMl INTEGER NOT NULL,
        remainingMl INTEGER NOT NULL,
        refillsToday INTEGER NOT NULL,
        synced INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS routine_items (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        amountMl INTEGER,
        scheduledTime TEXT NOT NULL,
        subtitle TEXT,
        routineDate TEXT NOT NULL,
        status TEXT NOT NULL,
        completedAt TEXT,
        snoozedUntil TEXT,
        notifyEnabled INTEGER NOT NULL DEFAULT 1,
        synced INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS user_settings (
        id INTEGER PRIMARY KEY NOT NULL,
        dailyWaterGoalMl INTEGER NOT NULL,
        bottleCapacityMl INTEGER NOT NULL
      );
    `;
    await this.db.execute(schema);
  }

  private async seedNativeIfEmpty(): Promise<void> {
    if (!this.db) return;
    const res = await this.db.query('SELECT COUNT(*) as cnt FROM routine_items');
    const count = res.values?.[0]?.cnt ?? 0;
    if (count > 0) return;

    const seed = buildSeedWebStore();
    await this.db.run(
      'INSERT OR REPLACE INTO user_settings (id, dailyWaterGoalMl, bottleCapacityMl) VALUES (1, ?, ?)',
      [seed.settings.dailyWaterGoalMl, seed.settings.bottleCapacityMl],
    );
    for (const log of seed.hydrationLogs) {
      await this.db.run(
        'INSERT OR REPLACE INTO hydration_logs (id, amountMl, logDate, source, loggedAt, synced) VALUES (?, ?, ?, ?, ?, ?)',
        [log.id, log.amountMl, log.logDate, log.source, log.loggedAt, log.synced],
      );
    }
    for (const bottle of Object.values(seed.bottleStates)) {
      await this.db.run(
        'INSERT OR REPLACE INTO bottle_states (logDate, capacityMl, remainingMl, refillsToday, synced) VALUES (?, ?, ?, ?, ?)',
        [bottle.logDate, bottle.capacityMl, bottle.remainingMl, bottle.refillsToday, bottle.synced],
      );
    }
    for (const r of seed.routines) {
      await this.db.run(
        'INSERT OR REPLACE INTO routine_items (id, title, category, amountMl, scheduledTime, subtitle, routineDate, status, completedAt, snoozedUntil, notifyEnabled, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          r.id,
          r.title,
          r.category,
          r.amountMl,
          r.scheduledTime,
          r.subtitle,
          r.routineDate,
          r.status,
          r.completedAt,
          r.snoozedUntil,
          r.notifyEnabled ? 1 : 0,
          r.synced,
        ],
      );
    }
  }

  private readWebStore(): WebStore {
    const raw = localStorage.getItem(WEB_STORE_KEY);
    if (!raw) {
      const seed = buildSeedWebStore();
      localStorage.setItem(WEB_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as WebStore;
  }

  private writeWebStore(store: WebStore): void {
    localStorage.setItem(WEB_STORE_KEY, JSON.stringify(store));
  }

  async getSettings(): Promise<{ dailyWaterGoalMl: number; bottleCapacityMl: number }> {
    await this.init();
    if (this.db) {
      const res = await this.db.query('SELECT * FROM user_settings WHERE id = 1');
      if (res.values && res.values.length > 0) {
        return {
          dailyWaterGoalMl: res.values[0].dailyWaterGoalMl,
          bottleCapacityMl: res.values[0].bottleCapacityMl,
        };
      }
      return { dailyWaterGoalMl: 3700, bottleCapacityMl: 1000 };
    }
    return this.readWebStore().settings;
  }

  async updateSettings(dailyWaterGoalMl: number, bottleCapacityMl: number): Promise<void> {
    await this.init();
    if (this.db) {
      await this.db.run(
        'INSERT OR REPLACE INTO user_settings (id, dailyWaterGoalMl, bottleCapacityMl) VALUES (1, ?, ?)',
        [dailyWaterGoalMl, bottleCapacityMl],
      );
      return;
    }
    const store = this.readWebStore();
    store.settings = { dailyWaterGoalMl, bottleCapacityMl };
    this.writeWebStore(store);
  }

  async getHydrationLogs(date: string): Promise<HydrationLog[]> {
    await this.init();
    if (this.db) {
      const res = await this.db.query(
        'SELECT * FROM hydration_logs WHERE logDate = ? ORDER BY loggedAt DESC',
        [date],
      );
      return (res.values ?? []) as HydrationLog[];
    }
    return this.readWebStore().hydrationLogs.filter((l) => l.logDate === date);
  }

  async addWaterLog(amountMl: number, date: string, source = 'quick_add'): Promise<{ log: HydrationLog; bottle: BottleState }> {
    await this.init();
    const log: HydrationLog = {
      id: crypto.randomUUID(),
      amountMl,
      logDate: date,
      source,
      loggedAt: new Date().toISOString(),
      synced: 0,
    };

    const currentBottle = await this.getBottleState(date);
    const updatedBottle: BottleState = {
      ...currentBottle,
      remainingMl: Math.max(0, currentBottle.remainingMl - amountMl),
      synced: 0,
    };

    if (this.db) {
      await this.db.run(
        'INSERT INTO hydration_logs (id, amountMl, logDate, source, loggedAt, synced) VALUES (?, ?, ?, ?, ?, 0)',
        [log.id, log.amountMl, log.logDate, log.source, log.loggedAt],
      );
      await this.db.run(
        'INSERT OR REPLACE INTO bottle_states (logDate, capacityMl, remainingMl, refillsToday, synced) VALUES (?, ?, ?, ?, 0)',
        [updatedBottle.logDate, updatedBottle.capacityMl, updatedBottle.remainingMl, updatedBottle.refillsToday],
      );
      return { log, bottle: updatedBottle };
    }

    const store = this.readWebStore();
    store.hydrationLogs.unshift(log);
    store.bottleStates[date] = updatedBottle;
    this.writeWebStore(store);
    return { log, bottle: updatedBottle };
  }

  async getBottleState(date: string): Promise<BottleState> {
    await this.init();
    const settings = await this.getSettings();
    if (this.db) {
      const res = await this.db.query('SELECT * FROM bottle_states WHERE logDate = ?', [date]);
      if (res.values && res.values.length > 0) {
        return res.values[0] as BottleState;
      }
      return {
        logDate: date,
        capacityMl: settings.bottleCapacityMl,
        remainingMl: settings.bottleCapacityMl,
        refillsToday: 0,
        synced: 0,
      };
    }
    const store = this.readWebStore();
    return (
      store.bottleStates[date] ?? {
        logDate: date,
        capacityMl: settings.bottleCapacityMl,
        remainingMl: settings.bottleCapacityMl,
        refillsToday: 0,
        synced: 0,
      }
    );
  }

  async refillBottle(date: string): Promise<BottleState> {
    await this.init();
    const current = await this.getBottleState(date);
    const updated: BottleState = {
      logDate: date,
      capacityMl: current.capacityMl,
      remainingMl: current.capacityMl,
      refillsToday: current.refillsToday + 1,
      synced: 0,
    };

    if (this.db) {
      await this.db.run(
        'INSERT OR REPLACE INTO bottle_states (logDate, capacityMl, remainingMl, refillsToday, synced) VALUES (?, ?, ?, ?, 0)',
        [updated.logDate, updated.capacityMl, updated.remainingMl, updated.refillsToday],
      );
      return updated;
    }

    const store = this.readWebStore();
    store.bottleStates[date] = updated;
    this.writeWebStore(store);
    return updated;
  }

  async getRoutines(date: string): Promise<RoutineItem[]> {
    await this.init();
    if (this.db) {
      const res = await this.db.query(
        'SELECT * FROM routine_items WHERE routineDate = ? ORDER BY scheduledTime ASC',
        [date],
      );
      if (res.values && res.values.length > 0) {
        return res.values.map((row) => ({
          ...(row as RoutineItem),
          notifyEnabled: Boolean(row.notifyEnabled),
        }));
      }
      const seeded = buildSeedRoutines(date, false);
      for (const r of seeded) {
        await this.db.run(
          'INSERT OR REPLACE INTO routine_items (id, title, category, amountMl, scheduledTime, subtitle, routineDate, status, completedAt, snoozedUntil, notifyEnabled, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            r.id,
            r.title,
            r.category,
            r.amountMl,
            r.scheduledTime,
            r.subtitle,
            r.routineDate,
            r.status,
            r.completedAt,
            r.snoozedUntil,
            r.notifyEnabled ? 1 : 0,
            r.synced,
          ],
        );
      }
      return seeded;
    }
    const store = this.readWebStore();
    const existing = store.routines
      .filter((r) => r.routineDate === date)
      .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
    if (existing.length > 0) return existing;

    const seeded = buildSeedRoutines(date, false);
    store.routines.push(...seeded);
    this.writeWebStore(store);
    return seeded;
  }

  async addRoutine(item: Omit<RoutineItem, 'id' | 'synced'>): Promise<RoutineItem> {
    await this.init();
    const created: RoutineItem = {
      ...item,
      id: crypto.randomUUID(),
      synced: 0,
    };

    if (this.db) {
      await this.db.run(
        'INSERT INTO routine_items (id, title, category, amountMl, scheduledTime, subtitle, routineDate, status, completedAt, snoozedUntil, notifyEnabled, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)',
        [
          created.id,
          created.title,
          created.category,
          created.amountMl,
          created.scheduledTime,
          created.subtitle,
          created.routineDate,
          created.status,
          created.completedAt,
          created.snoozedUntil,
          created.notifyEnabled ? 1 : 0,
        ],
      );
      return created;
    }

    const store = this.readWebStore();
    store.routines.push(created);
    this.writeWebStore(store);
    return created;
  }

  async updateRoutineStatus(
    id: string,
    status: 'upcoming' | 'done' | 'snoozed',
    snoozeMinutes = 10,
  ): Promise<RoutineItem | null> {
    await this.init();
    const completedAt = status === 'done' ? new Date().toISOString() : null;
    const snoozedUntil =
      status === 'snoozed'
        ? new Date(Date.now() + snoozeMinutes * 60_000).toISOString()
        : null;

    if (this.db) {
      await this.db.run(
        'UPDATE routine_items SET status = ?, completedAt = ?, snoozedUntil = ?, synced = 0 WHERE id = ?',
        [status, completedAt, snoozedUntil, id],
      );
      const res = await this.db.query('SELECT * FROM routine_items WHERE id = ?', [id]);
      if (!res.values || res.values.length === 0) return null;
      return {
        ...(res.values[0] as RoutineItem),
        notifyEnabled: Boolean(res.values[0].notifyEnabled),
      };
    }

    const store = this.readWebStore();
    const idx = store.routines.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    store.routines[idx] = {
      ...store.routines[idx],
      status,
      completedAt,
      snoozedUntil,
      synced: 0,
    };
    this.writeWebStore(store);
    return store.routines[idx];
  }

  async getWeeklyStats(todayIso: string): Promise<WeeklyDayStat[]> {
    await this.init();
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const [y, m, d] = todayIso.split('-').map(Number);
    const todayDate = new Date(y, m - 1, d);
    const jsDay = todayDate.getDay(); // 0=Sun..6=Sat
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;

    const weekDates = Array.from({ length: 7 }, (_, idx) =>
      addDaysIso(todayIso, mondayOffset + idx),
    );

    const totals: Record<string, number> = {};
    if (this.db) {
      const res = await this.db.query(
        'SELECT logDate, SUM(amountMl) as total FROM hydration_logs WHERE logDate BETWEEN ? AND ? GROUP BY logDate',
        [weekDates[0], weekDates[6]],
      );
      for (const row of res.values ?? []) {
        totals[row.logDate as string] = Number(row.total) || 0;
      }
    } else {
      const logs = this.readWebStore().hydrationLogs;
      for (const l of logs) {
        if (l.logDate >= weekDates[0] && l.logDate <= weekDates[6]) {
          totals[l.logDate] = (totals[l.logDate] || 0) + l.amountMl;
        }
      }
    }

    return weekDates.map((date, idx) => ({
      dayLabel: dayLabels[idx],
      date,
      totalMl: totals[date] || 0,
      isToday: date === todayIso,
    }));
  }

  async getUnsyncedPayload(todayIso: string): Promise<{
    hydrationLogs: HydrationLog[];
    routines: RoutineItem[];
    bottleState: BottleState;
  }> {
    await this.init();
    const bottleState = await this.getBottleState(todayIso);
    if (this.db) {
      const hRes = await this.db.query('SELECT * FROM hydration_logs WHERE synced = 0');
      const rRes = await this.db.query('SELECT * FROM routine_items WHERE synced = 0');
      return {
        hydrationLogs: (hRes.values ?? []) as HydrationLog[],
        routines: (rRes.values ?? []).map((r) => ({
          ...(r as RoutineItem),
          notifyEnabled: Boolean(r.notifyEnabled),
        })),
        bottleState,
      };
    }
    const store = this.readWebStore();
    return {
      hydrationLogs: store.hydrationLogs.filter((l) => l.synced === 0),
      routines: store.routines.filter((r) => r.synced === 0),
      bottleState,
    };
  }

  async markAllSynced(): Promise<void> {
    await this.init();
    if (this.db) {
      await this.db.execute(
        'UPDATE hydration_logs SET synced = 1; UPDATE routine_items SET synced = 1; UPDATE bottle_states SET synced = 1;',
      );
      return;
    }
    const store = this.readWebStore();
    store.hydrationLogs = store.hydrationLogs.map((l) => ({ ...l, synced: 1 }));
    store.routines = store.routines.map((r) => ({ ...r, synced: 1 }));
    for (const k of Object.keys(store.bottleStates)) {
      store.bottleStates[k].synced = 1;
    }
    this.writeWebStore(store);
  }

  async mergeServerDashboard(
    date: string,
    serverData: {
      goals: { dailyWaterGoalMl: number; bottleCapacityMl: number };
      hydration?: {
        logs: Array<{
          id: string;
          amountMl: number;
          logDate: string;
          source: string;
          loggedAt: string;
        }>;
      };
      routines: Array<{
        id: string;
        title: string;
        category: 'water' | 'meal' | 'juice' | 'activity';
        amountMl: number | null;
        scheduledTime: string;
        subtitle: string | null;
        routineDate: string;
        status: 'upcoming' | 'done' | 'snoozed';
        completedAt: string | null;
        snoozedUntil: string | null;
        notifyEnabled: boolean;
      }>;
    },
  ): Promise<void> {
    await this.init();
    await this.updateSettings(
      serverData.goals.dailyWaterGoalMl,
      serverData.goals.bottleCapacityMl,
    );

    if (this.db) {
      if (serverData.hydration?.logs) {
        await this.db.run(
          'DELETE FROM hydration_logs WHERE logDate = ? AND synced = 1',
          [date],
        );
        for (const l of serverData.hydration.logs) {
          await this.db.run(
            'INSERT OR REPLACE INTO hydration_logs (id, amountMl, logDate, source, loggedAt, synced) VALUES (?, ?, ?, ?, ?, 1)',
            [l.id, l.amountMl, l.logDate || date, l.source, l.loggedAt],
          );
        }
      }
      await this.db.run(
        'DELETE FROM routine_items WHERE routineDate = ? AND synced = 1',
        [date],
      );
      for (const r of serverData.routines) {
        await this.db.run(
          'INSERT OR REPLACE INTO routine_items (id, title, category, amountMl, scheduledTime, subtitle, routineDate, status, completedAt, snoozedUntil, notifyEnabled, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)',
          [
            r.id,
            r.title,
            r.category,
            r.amountMl,
            r.scheduledTime,
            r.subtitle,
            r.routineDate || date,
            r.status,
            r.completedAt,
            r.snoozedUntil,
            r.notifyEnabled ? 1 : 0,
          ],
        );
      }
      return;
    }

    const store = this.readWebStore();
    const localMap = new Map<string, RoutineItem>();
    for (const r of store.routines) {
      if (r.routineDate === date) {
        localMap.set(r.id, r);
      }
    }

    // Keep routines from other dates, and replace this date's routines with server-assigned ones
    const otherDates = store.routines.filter((r) => r.routineDate !== date);
    const mergedForDate: RoutineItem[] = serverData.routines.map((sr) => {
      const local = localMap.get(sr.id);
      return {
        id: sr.id,
        title: sr.title,
        category: sr.category,
        amountMl: sr.amountMl,
        scheduledTime: sr.scheduledTime,
        subtitle: sr.subtitle,
        routineDate: sr.routineDate || date,
        status:
          local && local.synced === 0 && local.status === 'done'
            ? 'done'
            : sr.status,
        completedAt:
          local && local.synced === 0 && local.status === 'done'
            ? local.completedAt
            : sr.completedAt,
        snoozedUntil: sr.snoozedUntil,
        notifyEnabled: sr.notifyEnabled ?? true,
        synced: 1,
      };
    });

    store.routines = [...otherDates, ...mergedForDate];
    this.writeWebStore(store);
  }
}

export const sqliteService = new OfflineSqliteService();
export { getTodayIso };

