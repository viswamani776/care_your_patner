import React, { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  Check,
  CheckCircle2,
  Droplets,
  GlassWater,
  RefreshCw,
  Utensils,
} from 'lucide-react';
import { BottleState, RoutineItem, TabId, WeeklyDayStat } from '../types/care';
import { BottleGraphic, WaterRing } from './WaterRing';

interface HomeDashboardProps {
  totalConsumedMl: number;
  dailyGoalMl: number;
  bottle: BottleState;
  routines: RoutineItem[];
  weeklyStats: WeeklyDayStat[];
  onAddWater: (amountMl: number) => void;
  onRefillBottle: () => void;
  onMarkRoutineDone: (id: string) => void;
  onSnoozeRoutine: (id: string) => void;
  onNavigateTab: (tab: TabId) => void;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

function formatCountdown(targetRoutine: RoutineItem | null): string {
  if (!targetRoutine) return '00:00:00';
  const now = new Date();
  let targetMs: number;
  if (targetRoutine.snoozedUntil) {
    targetMs = new Date(targetRoutine.snoozedUntil).getTime();
  } else {
    const [hh, mm] = targetRoutine.scheduledTime.split(':').map(Number);
    const dt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hh,
      mm,
      0,
      0,
    );
    targetMs = dt.getTime();
  }
  const diffSec = Math.max(0, Math.floor((targetMs - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  totalConsumedMl,
  dailyGoalMl,
  bottle,
  routines,
  weeklyStats,
  onAddWater,
  onRefillBottle,
  onMarkRoutineDone,
  onSnoozeRoutine,
  onNavigateTab,
}) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const percent = dailyGoalMl > 0 ? Math.round((totalConsumedMl / dailyGoalMl) * 100) : 0;
  const remainingMl = Math.max(0, dailyGoalMl - totalConsumedMl);
  const glassesLeft = Math.ceil(remainingMl / 300);

  const nextReminder = useMemo(() => {
    return routines.find((r) => r.status !== 'done') ?? null;
  }, [routines]);

  const meals = routines.filter((r) => r.category === 'meal');
  const mealsDone = meals.filter((r) => r.status === 'done').length;
  const nextMeal = meals.find((r) => r.status !== 'done');

  const nextJuice = routines.find((r) => r.category === 'juice' && r.status !== 'done') ??
    routines.find((r) => r.category === 'juice');

  const totalDoneCount = routines.filter((r) => r.status === 'done').length;

  const weeklyAverageMl = useMemo(() => {
    if (weeklyStats.length === 0) return 0;
    const sum = weeklyStats.reduce((acc, d) => acc + d.totalMl, 0);
    return Math.round(sum / weeklyStats.length);
  }, [weeklyStats]);

  const maxWeeklyMl = Math.max(dailyGoalMl, ...weeklyStats.map((d) => d.totalMl), 1000);

  return (
    <div className="main-content">
      {/* Today's Water Balance Hero Card */}
      <section className="card">
        <div className="eyebrow">Daily Hydration</div>
        <h2 className="card-title">Today&apos;s Water Balance</h2>

        <div className="ring-box">
          <WaterRing percent={percent} />
          <div className="ring-goal">Goal {dailyGoalMl.toLocaleString()} ml</div>
        </div>

        <div className="stat-tile stat-tile-blue">
          <div className="stat-tile-label">Total Consumed</div>
          <div className="stat-tile-value">{totalConsumedMl.toLocaleString()} ml</div>
          <div className="stat-tile-sub">{(totalConsumedMl / 1000).toFixed(2)} L logged</div>
        </div>

        <div className="stat-tile stat-tile-neutral">
          <div className="stat-tile-label">Remaining</div>
          <div className="stat-tile-value">{remainingMl.toLocaleString()} ml</div>
          <div className="stat-tile-sub">{glassesLeft} glasses left</div>
        </div>

        <div className="bottle-card">
          <BottleGraphic
            remainingMl={bottle.remainingMl}
            capacityMl={bottle.capacityMl}
          />
          <div className="bottle-meta">
            <div className="bottle-cap">
              Bottle: {bottle.capacityMl.toLocaleString()} ml
            </div>
            <div className="bottle-left">
              {bottle.remainingMl.toLocaleString()} ml left
            </div>
            <div className="bottle-refills">
              Refills today: {bottle.refillsToday}
            </div>
            <button
              type="button"
              className="btn-refill"
              disabled={bottle.remainingMl >= bottle.capacityMl}
              style={
                bottle.remainingMl <= 0
                  ? {
                      background: '#126349',
                      color: '#ffffff',
                      borderColor: '#126349',
                    }
                  : bottle.remainingMl >= bottle.capacityMl
                    ? { opacity: 0.55, cursor: 'not-allowed' }
                    : undefined
              }
              onClick={onRefillBottle}
            >
              <RefreshCw size={13} />
              {bottle.remainingMl <= 0
                ? 'Refill Bottle (Empty)'
                : bottle.remainingMl >= bottle.capacityMl
                  ? 'Bottle Full'
                  : 'Refill Bottle'}
            </button>
          </div>
        </div>
      </section>

      {/* Next Reminder Dark Green Card */}
      {nextReminder && (
        <section className="reminder-hero">
          <div className="reminder-top">
            <div className="reminder-title-group">
              <div className="reminder-icon-circle">
                <AlarmClock size={18} />
              </div>
              <div>
                <div className="reminder-eyebrow">Next Reminder</div>
                <div className="reminder-name">{nextReminder.title}</div>
              </div>
            </div>
            <span className="reminder-time-pill">
              {formatTime12h(nextReminder.scheduledTime)}
            </span>
          </div>

          <div className="countdown-label">Starts in</div>
          <div className="countdown-clock">{formatCountdown(nextReminder)}</div>
          <p className="reminder-desc">
            {nextReminder.amountMl
              ? `${nextReminder.title} + ${nextReminder.amountMl} ml scheduled next to keep you on pace.`
              : `${nextReminder.title} (${nextReminder.subtitle || 'Scheduled routine'}) is up next.`}
          </p>

          <div className="reminder-actions">
            <button
              type="button"
              className="btn-mark-done-white"
              disabled={nextReminder.category === 'water' && bottle.remainingMl <= 0}
              style={
                nextReminder.category === 'water' && bottle.remainingMl <= 0
                  ? { opacity: 0.55, cursor: 'not-allowed' }
                  : undefined
              }
              onClick={() => onMarkRoutineDone(nextReminder.id)}
            >
              <CheckCircle2 size={16} />
              {nextReminder.category === 'water' && bottle.remainingMl <= 0
                ? 'Refill Bottle First'
                : 'Mark Done'}
            </button>
            <button
              type="button"
              className="btn-snooze"
              onClick={() => onSnoozeRoutine(nextReminder.id)}
            >
              Snooze
            </button>
          </div>
        </section>
      )}

      {/* Summary Metric Cards */}
      <section className="metric-card">
        <div>
          <div className="metric-title">Water Intake</div>
          <div className="metric-value">
            {totalConsumedMl.toLocaleString()} / {dailyGoalMl.toLocaleString()} ml
          </div>
          <div className="metric-sub">
            {bottle.refillsToday} bottle refill{bottle.refillsToday === 1 ? '' : 's'} logged
          </div>
        </div>
        <div className="metric-icon-badge badge-blue">
          <Droplets size={18} />
        </div>
      </section>

      <section className="metric-card">
        <div>
          <div className="metric-title">Meals Completed</div>
          <div className="metric-value">
            {mealsDone} / {meals.length || 3} Meals
          </div>
          <div className="metric-sub">
            {nextMeal ? `${nextMeal.title} next` : 'All meals completed'}
          </div>
        </div>
        <div className="metric-icon-badge badge-green">
          <Utensils size={18} />
        </div>
      </section>

      <section className="metric-card">
        <div>
          <div className="metric-title">Fresh Juice</div>
          <div className="metric-value">
            {nextJuice ? formatTime12h(nextJuice.scheduledTime) : '—'}
          </div>
          <div className="metric-sub">
            {nextJuice
              ? `${nextJuice.amountMl ?? 250} ml ${nextJuice.title}`
              : 'No juice assigned'}
          </div>
        </div>
        <div className="metric-icon-badge badge-amber">
          <GlassWater size={18} />
        </div>
      </section>

      <section className="metric-card">
        <div>
          <div className="metric-title">Daily Activities</div>
          <div className="metric-value">
            {totalDoneCount} / {routines.length} Done
          </div>
          <div className="metric-sub">On track for today&apos;s goal</div>
        </div>
        <div className="metric-icon-badge badge-green">
          <CheckCircle2 size={18} />
        </div>
      </section>

      {/* Today's Schedule */}
      <section className="card">
        <div className="section-header-row">
          <div>
            <h3 className="section-title">Today&apos;s Schedule</h3>
            <p className="section-sub">Tap Mark as Done as you complete each routine</p>
          </div>
          <button
            type="button"
            className="pill-link-btn"
            onClick={() => onNavigateTab('planner')}
          >
            Full Week <ArrowRight size={12} />
          </button>
        </div>

        <div className="schedule-list">
          {routines.map((item) => {
            const isDone = item.status === 'done';
            return (
              <div
                key={item.id}
                className={`schedule-item ${isDone ? 'is-done' : ''}`}
              >
                <div className="schedule-cat-icon">
                  {item.category === 'water' && <Droplets size={16} />}
                  {item.category === 'meal' && <Utensils size={16} />}
                  {item.category === 'juice' && <GlassWater size={16} />}
                  {item.category === 'activity' && <CheckCircle2 size={16} />}
                </div>
                <div className="schedule-info">
                  <div className="schedule-name">{item.title}</div>
                  {item.amountMl && (
                    <span
                      className={`schedule-chip ${item.category === 'juice' ? 'schedule-chip-amber' : ''
                        }`}
                    >
                      {item.amountMl} ml
                    </span>
                  )}
                  <div className="schedule-meta">
                    {formatTime12h(item.scheduledTime)} ·{' '}
                    {item.status === 'snoozed'
                      ? 'Snoozed 10m'
                      : item.subtitle || (isDone ? 'Completed' : 'Upcoming')}
                  </div>
                </div>
                {isDone ? (
                  <span className="btn-done-pill">
                    <Check size={12} />
                    Done
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-mark-pill"
                    disabled={item.category === 'water' && bottle.remainingMl <= 0}
                    style={
                      item.category === 'water' && bottle.remainingMl <= 0
                        ? { opacity: 0.5, cursor: 'not-allowed' }
                        : undefined
                    }
                    onClick={() => onMarkRoutineDone(item.id)}
                  >
                    {item.category === 'water' && bottle.remainingMl <= 0
                      ? 'Refill First'
                      : 'Mark as Done'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Progress */}
      <section className="card">
        <div className="section-header-row">
          <div>
            <h3 className="section-title">Weekly Progress</h3>
            <p className="section-sub">
              Hydration vs. {dailyGoalMl.toLocaleString()} ml daily goal
            </p>
          </div>
          <button
            type="button"
            className="pill-link-btn"
            onClick={() => onNavigateTab('reports')}
          >
            Details
          </button>
        </div>

        <div className="weekly-chart-box">
          <div className="weekly-bars">
            {weeklyStats.map((day) => {
              const heightPct = Math.max(
                8,
                Math.round((day.totalMl / maxWeeklyMl) * 100),
              );
              const hitGoal = day.totalMl >= dailyGoalMl;
              return (
                <div key={day.date} className="bar-col">
                  <span className="bar-val">
                    {(day.totalMl / 1000).toFixed(1)}L
                  </span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${day.isToday
                        ? 'is-today'
                        : hitGoal
                          ? 'is-goal'
                          : ''
                        }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`bar-day ${day.isToday ? 'is-today' : ''}`}
                  >
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="weekly-footer">
          <div>
            <div className="weekly-avg-label">Weekly Average</div>
            <div className="weekly-avg-val">
              {weeklyAverageMl.toLocaleString()} ml / day
            </div>
          </div>
          <span className="trend-pill">
            {weeklyAverageMl > 0 ? 'Active week' : 'Fresh start'}
          </span>
        </div>
      </section>
    </div>
  );
};

