import React, { useMemo, useState } from 'react';
import { BottleState, RoutineItem, WeeklyDayStat } from '../types/care';

interface ReportsViewProps {
  weeklyStats: WeeklyDayStat[];
  dailyGoalMl: number;
  bottle: BottleState;
  routines: RoutineItem[];
}

type PeriodFilter = 'weekly' | 'daily' | 'monthly';

export const ReportsView: React.FC<ReportsViewProps> = ({
  weeklyStats,
  dailyGoalMl,
  bottle,
  routines,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('weekly');

  const totalWeeklyMl = useMemo(
    () => weeklyStats.reduce((sum, d) => sum + d.totalMl, 0),
    [weeklyStats],
  );

  const avgDailyMl = useMemo(() => {
    if (weeklyStats.length === 0) return 0;
    return Math.round(totalWeeklyMl / weeklyStats.length);
  }, [totalWeeklyMl, weeklyStats.length]);

  const goalPct = dailyGoalMl > 0 ? Math.round((avgDailyMl / dailyGoalMl) * 100) : 0;

  const daysAbove75 = useMemo(
    () =>
      weeklyStats.filter(
        (d) => dailyGoalMl > 0 && d.totalMl / dailyGoalMl >= 0.75,
      ).length,
    [weeklyStats, dailyGoalMl],
  );

  const dailyCompletionPct =
    weeklyStats.length > 0
      ? Math.round((daysAbove75 / weeklyStats.length) * 100)
      : 0;

  const totalRefills = bottle.refillsToday;
  const avgRefills = (totalRefills / 7).toFixed(1);

  const doneCount = routines.filter((r) => r.status === 'done').length;
  const activityPct =
    routines.length > 0
      ? Math.round((doneCount / routines.length) * 100)
      : 0;

  const todayStat = weeklyStats.find((d) => d.isToday) ?? weeklyStats[0];

  const chartBars = useMemo(() => {
    if (period === 'daily' && todayStat) {
      return [
        { label: 'Goal', value: dailyGoalMl, isToday: false },
        { label: 'Today', value: todayStat.totalMl, isToday: true },
      ];
    }
    if (period === 'monthly') {
      return [
        { label: 'Wk 1', value: 0, isToday: false },
        { label: 'Wk 2', value: 0, isToday: false },
        { label: 'Wk 3', value: 0, isToday: false },
        { label: 'This Wk', value: totalWeeklyMl, isToday: true },
      ];
    }
    return weeklyStats.map((d) => ({
      label: d.dayLabel,
      value: d.totalMl,
      isToday: d.isToday,
    }));
  }, [period, todayStat, dailyGoalMl, totalWeeklyMl, weeklyStats]);

  const maxBar = Math.max(
    ...chartBars.map((b) => b.value),
    period === 'monthly' ? Math.max(totalWeeklyMl, dailyGoalMl) : dailyGoalMl,
    1000,
  );

  const totalDisplayLiters =
    period === 'daily'
      ? ((todayStat?.totalMl ?? 0) / 1000).toFixed(1)
      : (totalWeeklyMl / 1000).toFixed(1);

  return (
    <div className="main-content">
      {/* Period Selector Pill */}
      <div
        style={{
          display: 'inline-flex',
          background: '#ffffff',
          border: '1px solid var(--border-subtle)',
          borderRadius: 999,
          padding: 4,
          gap: 4,
          alignSelf: 'flex-start',
        }}
      >
        {(
          [
            { id: 'weekly', label: 'Weekly' },
            { id: 'daily', label: 'Daily' },
            { id: 'monthly', label: 'Monthly' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`day-pill-btn ${period === tab.id ? 'active' : ''}`}
            onClick={() => setPeriod(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4 Summary Metric Cards */}
      <section className="card">
        <div className="stat-tile-label">Average Water Intake</div>
        <div className="stat-tile-value" style={{ fontSize: 22 }}>
          {avgDailyMl.toLocaleString()} ml
        </div>
        <div
          className="stat-tile-sub"
          style={{ color: '#126349', fontWeight: 700 }}
        >
          {goalPct}% of {dailyGoalMl.toLocaleString()} ml goal
        </div>
      </section>

      <section className="card">
        <div className="stat-tile-label">Daily Goal Completion</div>
        <div className="stat-tile-value" style={{ fontSize: 22 }}>
          {dailyCompletionPct}%
        </div>
        <div className="stat-tile-sub">
          {daysAbove75} of {weeklyStats.length || 7} days above 75%
        </div>
      </section>

      <section className="card">
        <div className="stat-tile-label">Total Bottle Refills</div>
        <div className="stat-tile-value" style={{ fontSize: 22 }}>
          {totalRefills} Refills
        </div>
        <div className="stat-tile-sub">{avgRefills} refills / day avg</div>
      </section>

      <section className="card">
        <div className="stat-tile-label">Activity Completion</div>
        <div className="stat-tile-value" style={{ fontSize: 22 }}>
          {activityPct}%
        </div>
        <div
          className="stat-tile-sub"
          style={{ color: '#126349', fontWeight: 700 }}
        >
          Meals, juice &amp; water
        </div>
      </section>

      {/* Water Consumption Bar Chart Card */}
      <section className="card">
        <div className="section-header-row" style={{ alignItems: 'flex-start' }}>
          <div>
            <h3 className="section-title">
              {period === 'daily'
                ? "Today's Water Consumption"
                : period === 'monthly'
                  ? 'Monthly Water Consumption'
                  : 'Monday–Sunday Water Consumption'}
            </h3>
            <p className="section-sub">
              Daily millilitres logged against your {dailyGoalMl.toLocaleString()} ml target
            </p>
          </div>
          <span
            className="trend-pill"
            style={{
              background: '#e3f2fd',
              color: '#2584d4',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            Total: {totalDisplayLiters} L
          </span>
        </div>

        <div className="weekly-chart-box">
          <div
            className="weekly-bars"
            style={{
              gridTemplateColumns: `repeat(${chartBars.length}, 1fr)`,
              height: 136,
            }}
          >
            {chartBars.map((bar) => {
              const heightPct = Math.max(8, Math.round((bar.value / maxBar) * 100));
              const hitGoal =
                period === 'monthly'
                  ? bar.value >= dailyGoalMl * 6
                  : bar.value >= dailyGoalMl;
              return (
                <div key={bar.label} className="bar-col">
                  <span className="bar-val" style={{ fontSize: 9 }}>
                    {bar.value.toLocaleString()}
                  </span>
                  <div className="bar-track" style={{ height: 90 }}>
                    <div
                      className={`bar-fill ${bar.isToday ? 'is-today' : hitGoal ? 'is-goal' : ''
                        }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className={`bar-day ${bar.isToday ? 'is-today' : ''}`}>
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

