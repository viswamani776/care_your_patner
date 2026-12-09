import React, { useState } from 'react';
import {
  Bell,
  Check,
  CloudUpload,
  Droplets,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import {
  BottleState,
  ExactAlarmStatus,
  HydrationLog,
  RoutineCategory,
  RoutineItem,
  UserProfile,
  WeeklyDayStat,
} from '../types/care';

interface PlannerTabProps {
  routines: RoutineItem[];
  onAddRoutine: (payload: {
    title: string;
    category: RoutineCategory;
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
  }) => void;
  onMarkDone: (id: string) => void;
}

export const PlannerTab: React.FC<PlannerTabProps> = ({
  routines,
  onAddRoutine,
  onMarkDone,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('water');
  const [amountMl, setAmountMl] = useState('300');
  const [scheduledTime, setScheduledTime] = useState('17:30');
  const [subtitle, setSubtitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddRoutine({
      title: title.trim(),
      category,
      amountMl: amountMl ? Number(amountMl) : null,
      scheduledTime,
      subtitle: subtitle.trim() || 'Scheduled reminder',
    });
    setTitle('');
    setSubtitle('');
  };

  return (
    <div className="main-content">
      <section className="card">
        <div className="eyebrow">Routine &amp; Alarm Scheduler</div>
        <h2 className="card-title">Add Care Reminder</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Title</label>
            <input
              className="text-input"
              placeholder="e.g. Evening Hydration"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Category</label>
            <select
              className="text-input"
              value={category}
              onChange={(e) => setCategory(e.target.value as RoutineCategory)}
            >
              <option value="water">Water</option>
              <option value="meal">Meal</option>
              <option value="juice">Fresh Juice</option>
              <option value="activity">Daily Activity</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Time (24h)</label>
            <input
              type="time"
              className="text-input"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Amount (ml, optional)</label>
            <input
              type="number"
              className="text-input"
              value={amountMl}
              onChange={(e) => setAmountMl(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Note</label>
            <input
              className="text-input"
              placeholder="e.g. Before evening walk"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary">
            <Plus size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Schedule Exact Alarm &amp; Save to SQLite
          </button>
        </form>
      </section>

      <section className="card">
        <h3 className="section-title">All Today&apos;s Routines ({routines.length})</h3>
        <div className="schedule-list">
          {routines.map((r) => (
            <div
              key={r.id}
              className={`schedule-item ${r.status === 'done' ? 'is-done' : ''}`}
            >
              <div className="schedule-info">
                <div className="schedule-name">{r.title}</div>
                <div className="schedule-meta">
                  {r.scheduledTime} · {r.category} · {r.subtitle || 'Routine'}
                </div>
              </div>
              {r.status === 'done' ? (
                <span className="btn-done-pill">
                  <Check size={12} /> Done
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-mark-pill"
                  onClick={() => onMarkDone(r.id)}
                >
                  Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface WaterTabProps {
  logs: HydrationLog[];
  bottle: BottleState;
  totalConsumedMl: number;
  dailyGoalMl: number;
  onAddWater: (ml: number) => void;
  onRefillBottle: () => void;
}

export const WaterTab: React.FC<WaterTabProps> = ({
  logs,
  bottle,
  totalConsumedMl,
  dailyGoalMl,
  onAddWater,
  onRefillBottle,
}) => (
  <div className="main-content">
    <section className="card">
      <div className="eyebrow">Quick Hydration</div>
      <h2 className="card-title">
        {totalConsumedMl.toLocaleString()} / {dailyGoalMl.toLocaleString()} ml
      </h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        {[200, 300, 400, 500].map((ml) => (
          <button
            key={ml}
            type="button"
            className="btn-add-water"
            style={{ marginTop: 0 }}
            onClick={() => onAddWater(ml)}
          >
            <Droplets size={14} /> +{ml} ml
          </button>
        ))}
      </div>
      <div className="bottle-card" style={{ marginTop: 14 }}>
        <div className="bottle-meta">
          <div className="bottle-cap">Bottle: {bottle.capacityMl} ml</div>
          <div className="bottle-left">{bottle.remainingMl} ml left</div>
          <div className="bottle-refills">Refills today: {bottle.refillsToday}</div>
        </div>
        <button type="button" className="btn-refill" onClick={onRefillBottle}>
          <RefreshCw size={13} /> Refill
        </button>
      </div>
    </section>

    <section className="card">
      <h3 className="section-title">Today&apos;s Hydration Log</h3>
      <div className="schedule-list">
        {logs.map((l) => (
          <div key={l.id} className="schedule-item">
            <div className="schedule-cat-icon">
              <Droplets size={16} />
            </div>
            <div className="schedule-info">
              <div className="schedule-name">+{l.amountMl} ml</div>
              <div className="schedule-meta">
                {new Date(l.loggedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {l.synced ? 'Synced to MySQL' : 'Saved in SQLite'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  </div>
);

interface MealsTabProps {
  routines: RoutineItem[];
  onMarkDone: (id: string) => void;
}

export const MealsTab: React.FC<MealsTabProps> = ({ routines, onMarkDone }) => {
  const mealAndJuice = routines.filter(
    (r) => r.category === 'meal' || r.category === 'juice',
  );
  return (
    <div className="main-content">
      <section className="card">
        <div className="eyebrow">Nutrition &amp; Fresh Juice</div>
        <h2 className="card-title">Today&apos;s Meals &amp; Juices</h2>
        <div className="schedule-list">
          {mealAndJuice.map((item) => (
            <div
              key={item.id}
              className={`schedule-item ${item.status === 'done' ? 'is-done' : ''}`}
            >
              <div className="schedule-cat-icon">
                <Utensils size={16} />
              </div>
              <div className="schedule-info">
                <div className="schedule-name">{item.title}</div>
                <div className="schedule-meta">
                  {item.scheduledTime} · {item.subtitle || item.category}
                </div>
              </div>
              {item.status === 'done' ? (
                <span className="btn-done-pill">
                  <Check size={12} /> Done
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-mark-pill"
                  onClick={() => onMarkDone(item.id)}
                >
                  Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ReportsTabProps {
  weeklyStats: WeeklyDayStat[];
  dailyGoalMl: number;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  weeklyStats,
  dailyGoalMl,
}) => (
  <div className="main-content">
    <section className="card">
      <div className="eyebrow">Hydration Analytics</div>
      <h2 className="card-title">7-Day Breakdown</h2>
      <div className="schedule-list">
        {weeklyStats.map((d) => {
          const pct = dailyGoalMl > 0 ? Math.round((d.totalMl / dailyGoalMl) * 100) : 0;
          return (
            <div
              key={d.date}
              className={`schedule-item ${d.totalMl >= dailyGoalMl ? 'is-done' : ''}`}
            >
              <div className="schedule-info">
                <div className="schedule-name">
                  {d.dayLabel} ({d.date})
                </div>
                <div className="schedule-meta">
                  {d.totalMl.toLocaleString()} ml · {pct}% of goal
                </div>
              </div>
              {d.totalMl >= dailyGoalMl && (
                <span className="btn-done-pill">Goal Met</span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  </div>
);

interface SettingsTabProps {
  user: UserProfile | null;
  dailyGoalMl: number;
  bottleCapacityMl: number;
  alarmStatus: ExactAlarmStatus;
  apiBaseUrl: string;
  syncMessage: string | null;
  onSaveGoals: (goalMl: number, bottleMl: number) => void;
  onSaveApiUrl: (url: string) => void;
  onSyncNow: () => void;
  onRequestNotifPerm: () => void;
  onOpenExactAlarmSettings: () => void;
  onSendTestNotification: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  user,
  dailyGoalMl,
  bottleCapacityMl,
  alarmStatus,
  apiBaseUrl,
  syncMessage,
  onSaveGoals,
  onSaveApiUrl,
  onSyncNow,
  onRequestNotifPerm,
  onOpenExactAlarmSettings,
  onSendTestNotification,
  onOpenAuth,
  onLogout,
}) => {
  const [goal, setGoal] = useState(String(dailyGoalMl));
  const [bottle, setBottle] = useState(String(bottleCapacityMl));
  const [url, setUrl] = useState(apiBaseUrl);

  return (
    <div className="main-content">
      {/* Native Android Notifications & Exact Alarm Card */}
      <section className="card">
        <div className="eyebrow">Android Native Kotlin Modules</div>
        <h2 className="card-title">AlarmManager &amp; Notifications</h2>

        <div className="stat-tile stat-tile-neutral" style={{ marginTop: 12 }}>
          <div className="stat-tile-label">POST_NOTIFICATIONS Permission</div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 4,
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {alarmStatus.postNotificationsGranted ? (
              <ShieldCheck size={16} color="#126349" />
            ) : (
              <ShieldAlert size={16} color="#c77c3b" />
            )}
            {alarmStatus.postNotificationsGranted ? 'Granted' : 'Not Granted'}
          </div>
        </div>

        <div className="stat-tile stat-tile-neutral">
          <div className="stat-tile-label">
            Exact Alarm (SCHEDULE_EXACT_ALARM / Android 12+)
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 4,
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {alarmStatus.canScheduleExactAlarms ? (
              <ShieldCheck size={16} color="#126349" />
            ) : (
              <ShieldAlert size={16} color="#c77c3b" />
            )}
            {alarmStatus.canScheduleExactAlarms
              ? 'Exact Alarms Allowed'
              : 'Permission Required in Android Settings'}
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onRequestNotifPerm}
        >
          <Bell size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Request Notification Permission
        </button>

        {alarmStatus.isNativeAndroid && !alarmStatus.canScheduleExactAlarms && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onOpenExactAlarmSettings}
          >
            Open Android Exact Alarm Settings
          </button>
        )}

        <button
          type="button"
          className="btn-primary"
          onClick={onSendTestNotification}
        >
          Trigger Native Notification Test
        </button>
      </section>

      {/* Hydration Goals */}
      <section className="card">
        <div className="eyebrow">Daily Targets</div>
        <h2 className="card-title">Hydration &amp; Bottle Settings</h2>
        <div className="input-group">
          <label className="input-label">Daily Water Goal (ml)</label>
          <input
            type="number"
            className="text-input"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label className="input-label">Bottle Capacity (ml)</label>
          <input
            type="number"
            className="text-input"
            value={bottle}
            onChange={(e) => setBottle(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onSaveGoals(Number(goal) || 3700, Number(bottle) || 1000)}
        >
          Save Goals
        </button>
      </section>

      {/* NestJS + MySQL Sync & JWT Auth */}
      <section className="card">
        <div className="eyebrow">NestJS + Hostingial MySQL Sync</div>
        <h2 className="card-title">Account &amp; Cloud Sync</h2>

        {user ? (
          <div className="status-banner">
            Signed in as {user.name} ({user.email})
          </div>
        ) : (
          <div className="status-banner error">
            Offline SQLite Mode — Sign in to sync with MySQL
          </div>
        )}

        <div className="input-group">
          <label className="input-label">NestJS API Base URL</label>
          <input
            className="text-input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => onSaveApiUrl(url)}
          />
        </div>

        {syncMessage && <div className="status-banner">{syncMessage}</div>}

        {user ? (
          <>
            <button type="button" className="btn-primary" onClick={onSyncNow}>
              <CloudUpload
                size={15}
                style={{ verticalAlign: 'middle', marginRight: 6 }}
              />
              Sync SQLite to MySQL Now
            </button>
            <button type="button" className="btn-secondary" onClick={onLogout}>
              <LogOut
                size={14}
                style={{ verticalAlign: 'middle', marginRight: 6 }}
              />
              Sign Out
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={onOpenAuth}>
            Sign In / Register (JWT)
          </button>
        )}
      </section>
    </div>
  );
};

