import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Droplets,
  GlassWater,
  ListChecks,
  Plus,
  Utensils,
} from 'lucide-react';
import { sqliteService } from '../db/sqliteService';
import { RoutineCategory, RoutineItem } from '../types/care';

interface PlannerViewProps {
  todayIso: string;
  bottleRemainingMl: number;
  onAddRoutine: (payload: {
    title: string;
    category: RoutineCategory;
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
    routineDate: string;
  }) => Promise<void>;
  onMarkDone: (id: string) => Promise<void>;
}

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

function getWeekDates(todayIso: string): Array<{ label: string; dateIso: string }> {
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const jsDay = dt.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;

  return WEEK_DAYS.map((label, idx) => {
    const target = new Date(y, m - 1, d + mondayOffset + idx);
    const yy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    return { label, dateIso: `${yy}-${mm}-${dd}` };
  });
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  todayIso,
  bottleRemainingMl,
  onAddRoutine,
  onMarkDone,
}) => {
  const weekDays = getWeekDates(todayIso);
  const initialDay = weekDays.find((d) => d.dateIso === todayIso)?.label ?? 'Monday';
  const [selectedDayLabel, setSelectedDayLabel] = useState<string>(initialDay);
  const [dayRoutines, setDayRoutines] = useState<RoutineItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('water');
  const [amountMl, setAmountMl] = useState('300');
  const [scheduledTime, setScheduledTime] = useState('17:30');
  const [subtitle, setSubtitle] = useState('');

  const selectedDayObj =
    weekDays.find((d) => d.label === selectedDayLabel) ?? weekDays[0];

  const loadDayRoutines = async (dateIso: string) => {
    const items = await sqliteService.getRoutines(dateIso);
    setDayRoutines(items);
  };

  useEffect(() => {
    loadDayRoutines(selectedDayObj.dateIso);
  }, [selectedDayObj.dateIso]);

  const scheduledWaterMl = dayRoutines.reduce((sum, r) => {
    if (r.category === 'water' || (r.category === 'meal' && r.amountMl)) {
      return sum + (r.amountMl || 0);
    }
    return sum;
  }, 0);

  const isWeekend =
    selectedDayLabel === 'Saturday' || selectedDayLabel === 'Sunday';

  const handleMarkDoneClick = async (id: string) => {
    await onMarkDone(id);
    await loadDayRoutines(selectedDayObj.dateIso);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddRoutine({
      title: title.trim(),
      category,
      amountMl: amountMl ? Number(amountMl) : null,
      scheduledTime,
      subtitle: subtitle.trim() || (amountMl ? `${amountMl} ml` : '1 serving'),
      routineDate: selectedDayObj.dateIso,
    });
    setTitle('');
    setSubtitle('');
    setShowAddForm(false);
    await loadDayRoutines(selectedDayObj.dateIso);
  };

  return (
    <div className="main-content">
      {/* Day Selector & Summary Card */}
      <section className="card">
        <div className="day-pills-box">
          {weekDays.map((day) => (
            <button
              key={day.label}
              type="button"
              className={`day-pill-btn ${selectedDayLabel === day.label ? 'active' : ''
                }`}
              onClick={() => setSelectedDayLabel(day.label)}
            >
              {day.label}
            </button>
          ))}
        </div>

        <div className="planner-mode-pill">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} />
            View &amp; Mark Done
          </span>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreate} style={{ marginTop: 12 }}>
            <div className="input-group">
              <label className="input-label">Routine Title</label>
              <input
                className="text-input"
                placeholder="e.g. Drink Water"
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
            <button type="submit" className="btn-primary">
              Save Routine &amp; Schedule Exact Alarm
            </button>
          </form>
        )}

        <div className="planner-summary-tile blue">
          <div>
            <div className="stat-tile-label">Scheduled Water</div>
            <div className="stat-tile-value">
              {scheduledWaterMl.toLocaleString()} ml
            </div>
          </div>
          <Droplets size={20} color="#126349" />
        </div>

        <div className="planner-summary-tile green">
          <div>
            <div className="stat-tile-label">Total Activities</div>
            <div className="stat-tile-value">{dayRoutines.length} Routines</div>
          </div>
          <ListChecks size={20} color="#126349" />
        </div>

        <div className="planner-summary-tile neutral">
          <div>
            <div className="stat-tile-label">Schedule Mode</div>
            <div className="stat-tile-value" style={{ fontSize: 17 }}>
              {isWeekend ? 'Weekend Routine' : 'Weekday Routine'}
            </div>
          </div>
          <Bell size={18} color="#126349" />
        </div>
      </section>

      {/* Selected Day Routine List */}
      <section className="card">
        <h3 className="section-title">{selectedDayLabel} Routine</h3>
        <div className="schedule-list">
          {dayRoutines.map((item) => {
            const isDone = item.status === 'done';
            return (
              <div
                key={item.id}
                className={`planner-row ${isDone ? 'is-done' : ''}`}
              >
                <span className="planner-time">
                  {formatTime12h(item.scheduledTime)}
                </span>
                <div className="schedule-cat-icon" style={{ width: 32, height: 32 }}>
                  {item.category === 'water' && <Droplets size={14} />}
                  {item.category === 'meal' && <Utensils size={14} />}
                  {item.category === 'juice' && <GlassWater size={14} />}
                  {item.category === 'activity' && <CheckCircle2 size={14} />}
                </div>
                <div className="schedule-info">
                  <div className="schedule-name" style={{ fontSize: 13 }}>
                    {item.title}
                  </div>
                  <div className="schedule-meta" style={{ marginTop: 1 }}>
                    {item.amountMl
                      ? `${item.amountMl} ml`
                      : item.subtitle || '1 serving'}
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
                    disabled={item.category === 'water' && bottleRemainingMl <= 0}
                    style={
                      item.category === 'water' && bottleRemainingMl <= 0
                        ? { opacity: 0.5, cursor: 'not-allowed' }
                        : undefined
                    }
                    onClick={() => handleMarkDoneClick(item.id)}
                  >
                    {item.category === 'water' && bottleRemainingMl <= 0
                      ? 'Refill First'
                      : 'Mark Done'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

