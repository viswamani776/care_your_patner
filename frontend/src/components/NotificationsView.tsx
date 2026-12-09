import React from 'react';
import {
  Coffee,
  Droplets,
  GlassWater,
  RefreshCw,
  Utensils,
} from 'lucide-react';
import { BottleState, RoutineItem } from '../types/care';

interface NotificationsViewProps {
  routines: RoutineItem[];
  bottle: BottleState;
  onMarkAllCompleted: () => void;
  onMarkOneDone: (id: string) => void;
  onRefillBottle: () => void;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

function getReminderMessage(item: RoutineItem): string {
  const lower = item.title.toLowerCase();
  if (item.scheduledTime === '08:00' && item.category === 'water') {
    return 'Good morning! Drink 300 ml water.';
  }
  if (lower.includes('breakfast')) return 'Breakfast time!';
  if (lower.includes('lunch')) return 'Lunch time!';
  if (lower.includes('dinner')) return 'Dinner time!';
  if (item.category === 'juice') return 'Fresh juice time.';
  return 'Time to drink water.';
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  routines,
  bottle,
  onMarkAllCompleted,
  onMarkOneDone,
  onRefillBottle,
}) => {
  // Show key reminders matching the Notifications Centre layout
  const displayReminders = routines.slice(0, 5);
  const bottleEmpty = bottle.remainingMl <= 200;

  return (
    <div className="main-content">
      {/* Today's Reminders Card */}
      <section className="card">
        <div className="section-header-row">
          <h2 className="section-title">Today&apos;s Reminders</h2>
          <button
            type="button"
            onClick={onMarkAllCompleted}
            style={{
              background: 'none',
              border: 'none',
              color: '#126349',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Mark all completed
          </button>
        </div>

        <div className="schedule-list">
          {displayReminders.length === 0 ? (
            <p className="section-sub">
              No reminders assigned by Admin yet.
            </p>
          ) : (
            displayReminders.map((item) => {
              const isDone = item.status === 'done';
              return (
                <div
                  key={item.id}
                  className={`schedule-item ${isDone ? 'is-done' : ''}`}
                  onClick={() => !isDone && onMarkOneDone(item.id)}
                  style={{ cursor: isDone ? 'default' : 'pointer' }}
                >
                  <div className="schedule-cat-icon">
                    {item.category === 'water' && <Droplets size={16} />}
                    {item.category === 'meal' &&
                      (item.title.toLowerCase().includes('breakfast') ? (
                        <Coffee size={16} />
                      ) : (
                        <Utensils size={16} />
                      ))}
                    {item.category === 'juice' && <GlassWater size={16} />}
                  </div>
                  <div className="schedule-info">
                    <div className="schedule-name" style={{ fontSize: 13 }}>
                      {getReminderMessage(item)}
                    </div>
                    <div className="schedule-meta" style={{ marginTop: 2 }}>
                      {formatTime12h(item.scheduledTime)}
                    </div>
                  </div>
                  {isDone ? (
                    <span
                      className="trend-pill"
                      style={{ background: '#ffffff' }}
                    >
                      Completed
                    </span>
                  ) : (
                    <span className="status-pill-amber">Pending</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Alert Settings Card */}
      <section className="card">
        <div className="section-header-row">
          <h3 className="section-title">Alert Settings</h3>
          <span className="status-pill-neutral">Managed by Admin</span>
        </div>

        <div className="water-goal-rows" style={{ marginTop: 14 }}>
          <div className="water-goal-row">
            <span>Water reminders</span>
            <span className="trend-pill">Active</span>
          </div>
          <div className="water-goal-row">
            <span>Meal &amp; juice alerts</span>
            <span className="trend-pill">Active</span>
          </div>
          <div className="water-goal-row">
            <span>Empty bottle alert</span>
            <span className="trend-pill">Active</span>
          </div>
          <div className="water-goal-row">
            <span>Reminder sound</span>
            <strong>Gentle Water Drop</strong>
          </div>
        </div>
      </section>
    </div>
  );
};

