import React from 'react';
import {
  Check,
  CheckCircle2,
  Coffee,
  GlassWater,
  Soup,
  Utensils,
} from 'lucide-react';
import { RoutineItem } from '../types/care';

interface MealsViewProps {
  routines: RoutineItem[];
  onMarkDone: (id: string) => void;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

function getMealDescription(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('breakfast')) {
    return 'Warm steel-cut oats with blueberries, chia seeds & herbal tea.';
  }
  if (lower.includes('lunch')) {
    return 'Quinoa & roasted veggie bowl with avocado and 400 ml water.';
  }
  if (lower.includes('dinner')) {
    return 'Grilled salmon with steamed greens and light lemon dressing.';
  }
  return 'Balanced nutritious meal to support your daily wellness goal.';
}

export const MealsView: React.FC<MealsViewProps> = ({
  routines,
  onMarkDone,
}) => {
  const juiceItem = routines.find((r) => r.category === 'juice');
  const meals = routines.filter((r) => r.category === 'meal');
  const mealsDoneCount = meals.filter((m) => m.status === 'done').length;

  return (
    <div className="main-content">
      {/* Assigned Fresh Juice Hero Card */}
      {juiceItem && (
        <section className="card">
          <div
            style={{
              height: 84,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fdf8f3',
              borderRadius: 16,
              marginBottom: 14,
              color: '#c77c3b',
            }}
          >
            <GlassWater size={40} strokeWidth={1.75} />
          </div>

          <span className="juice-pill">
            {formatTime12h(juiceItem.scheduledTime)} Assigned Juice
          </span>

          <h2 className="card-title" style={{ marginTop: 10 }}>
            {juiceItem.title}
          </h2>
          <p className="section-sub" style={{ marginTop: 4, fontSize: 12 }}>
            {juiceItem.amountMl ?? 250} ml · {juiceItem.subtitle || 'Assigned by Admin'} · Separate from plain water
          </p>

          {juiceItem.status === 'done' ? (
            <div
              className="status-banner"
              style={{
                marginTop: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                borderRadius: 999,
              }}
            >
              <CheckCircle2 size={15} />
              Completed
            </div>
          ) : (
            <button
              type="button"
              className="btn-primary"
              style={{
                width: 'auto',
                padding: '10px 18px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() => onMarkDone(juiceItem.id)}
            >
              <CheckCircle2 size={15} />
              Mark as Completed
            </button>
          )}
        </section>
      )}

      {/* Today's Meal Schedule Header */}
      <div className="section-header-row" style={{ padding: '4px 2px 0' }}>
        <h3 className="section-title">Today&apos;s Meal Schedule</h3>
        <span className="trend-pill">
          {mealsDoneCount} of {meals.length} Completed
        </span>
      </div>

      {/* Meal Cards */}
      {meals.map((meal, idx) => {
        const isDone = meal.status === 'done';
        const cleanName = meal.title.replace(/\s*\+\s*Water/i, '');
        const badgeLabel = isDone
          ? 'Completed'
          : idx === 1
            ? 'Upcoming'
            : 'Scheduled';

        return (
          <section
            key={meal.id}
            className={`meal-card ${isDone ? 'is-done' : ''}`}
          >
            <div className="meal-card-top">
              <div className="meal-icon-box">
                {cleanName.toLowerCase().includes('breakfast') ? (
                  <Coffee size={17} />
                ) : cleanName.toLowerCase().includes('lunch') ? (
                  <Utensils size={17} />
                ) : (
                  <Soup size={17} />
                )}
              </div>

              {isDone ? (
                <span
                  className="trend-pill"
                  style={{ background: '#ffffff' }}
                >
                  {badgeLabel}
                </span>
              ) : (
                <span
                  className={
                    badgeLabel === 'Upcoming'
                      ? 'status-pill-amber'
                      : 'status-pill-neutral'
                  }
                >
                  {badgeLabel}
                </span>
              )}
            </div>

            <div className="meal-time">{formatTime12h(meal.scheduledTime)}</div>
            <div className="meal-title">{cleanName}</div>
            <p className="meal-desc">{getMealDescription(meal.title)}</p>

            {isDone ? (
              <div className="meal-logged-at">
                <CheckCircle2 size={14} />
                Logged at{' '}
                {meal.completedAt
                  ? new Date(meal.completedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                  : formatTime12h(meal.scheduledTime)}
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
                onClick={() => onMarkDone(meal.id)}
              >
                <Check size={15} />
                Mark {cleanName} Done
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
};

