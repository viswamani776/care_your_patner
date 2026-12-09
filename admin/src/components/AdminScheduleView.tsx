import React, { useMemo, useState } from 'react';
import { Copy, Plus } from 'lucide-react';
import { AdminRoutineItem, AdminUser } from '../services/adminApi';

interface AdminScheduleViewProps {
  users: AdminUser[];
  selectedUserId: string;
  onSelectUser: (id: string) => void;
  routineDate: string;
  onChangeRoutineDate: (dateIso: string) => void;
  routines: AdminRoutineItem[];
  onAssignRoutine: (payload: {
    title: string;
    category: 'water' | 'meal' | 'juice' | 'activity';
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
    routineDate: string;
  }) => Promise<void>;
  onUpdateRoutine: (
    id: string,
    payload: Partial<{
      title: string;
      category: 'water' | 'meal' | 'juice' | 'activity';
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string | null;
      notifyEnabled: boolean;
    }>,
  ) => Promise<void>;
  onDeleteRoutine: (id: string) => Promise<void>;
  onCopyToWeekdays: (sourceDate: string, targetDates: string[]) => Promise<void>;
  onGenerateWeeklyBase: (weekDates: string[]) => Promise<void>;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function getWeekDates(baseIso: string): Array<{ label: string; dateIso: string }> {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const jsDay = dt.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  return DAY_LABELS.map((label, idx) => {
    const t = new Date(y, m - 1, d + mondayOffset + idx);
    const yy = t.getFullYear();
    const mm = String(t.getMonth() + 1).padStart(2, '0');
    const dd = String(t.getDate()).padStart(2, '0');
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

function categoryLabel(cat: AdminRoutineItem['category']): string {
  if (cat === 'water') return 'Water';
  if (cat === 'meal') return 'Food & Meals';
  if (cat === 'juice') return 'Fresh Juice';
  return 'Daily Activity';
}

export const AdminScheduleView: React.FC<AdminScheduleViewProps> = ({
  users,
  selectedUserId,
  onSelectUser,
  routineDate,
  onChangeRoutineDate,
  routines,
  onAssignRoutine,
  onUpdateRoutine,
  onDeleteRoutine,
  onCopyToWeekdays,
  onGenerateWeeklyBase,
}) => {
  const weekDays = useMemo(() => getWeekDates(routineDate), [routineDate]);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('Drink Water');
  const [category, setCategory] = useState<
    'water' | 'meal' | 'juice' | 'activity'
  >('water');
  const [amountMl, setAmountMl] = useState('300');
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [subtitle, setSubtitle] = useState('Mon–Sun');

  const openAddModal = () => {
    setEditingId(null);
    setTitle('Drink Water');
    setCategory('water');
    setAmountMl('300');
    setScheduledTime('08:00');
    setSubtitle('Mon–Sun');
    setShowModal(true);
  };

  const openEditModal = (item: AdminRoutineItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAmountMl(item.amountMl ? String(item.amountMl) : '');
    setScheduledTime(item.scheduledTime);
    setSubtitle(item.subtitle || '');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      await onUpdateRoutine(editingId, {
        title: title.trim(),
        category,
        amountMl: amountMl ? Number(amountMl) : null,
        scheduledTime,
        subtitle: subtitle.trim() || null,
      });
    } else {
      await onAssignRoutine({
        title: title.trim(),
        category,
        amountMl: amountMl ? Number(amountMl) : null,
        scheduledTime,
        subtitle: subtitle.trim() || 'Mon–Sun',
        routineDate,
      });
    }
    setShowModal(false);
  };

  return (
    <>
      {/* Top Bar inside Schedule */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ fontSize: 21, fontWeight: 800 }}>Weekly Schedule</h2>
          <p style={{ fontSize: 12, color: '#5c6e65' }}>
            Monday–Sunday Routine Manager
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={openAddModal}
        >
          <Plus size={15} /> Add
        </button>
      </div>

      {/* User selector */}
      {users.length > 1 && (
        <div className="card" style={{ padding: '12px 14px' }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
            Managing Schedule For
          </label>
          <select
            className="text-input"
            style={{ marginTop: 4 }}
            value={selectedUserId}
            onChange={(e) => onSelectUser(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} (@{u.username})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Day Pills & Copy Weekdays Card */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'space-between',
          }}
        >
          {weekDays.map((d) => {
            const active = d.dateIso === routineDate;
            return (
              <button
                key={d.dateIso}
                type="button"
                onClick={() => onChangeRoutineDate(d.dateIso)}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '7px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active ? '#126349' : '#f4f7f5',
                  color: active ? '#ffffff' : '#5c6e65',
                }}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{
            width: '100%',
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '10px 14px',
          }}
          onClick={() => {
            const weekdayDates = weekDays.slice(0, 5).map((d) => d.dateIso);
            onCopyToWeekdays(routineDate, weekdayDates);
          }}
        >
          <Copy size={14} />
          Copy Day Schedule to Weekdays
        </button>

        <button
          type="button"
          className="btn-primary"
          style={{
            width: '100%',
            marginTop: 8,
            padding: '10px 14px',
          }}
          onClick={() => onGenerateWeeklyBase(weekDays.map((d) => d.dateIso))}
        >
          Auto-Fill 200 ml Water &amp; Meals (Mon–Sun)
        </button>
      </section>

      {/* Routine Cards */}
      {routines.length === 0 ? (
        <section className="card">
          <p style={{ fontSize: 13, color: '#5c6e65' }}>
            No routines assigned for this day yet. Tap <strong>+ Add</strong> above to create one.
          </p>
        </section>
      ) : (
        routines.map((item) => (
          <section key={item.id} className="card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#126349',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatTime12h(item.scheduledTime)}
                {item.amountMl ? ` · ${item.amountMl} ml` : ''}
              </span>

              <button
                type="button"
                onClick={() =>
                  onUpdateRoutine(item.id, {
                    notifyEnabled: !item.notifyEnabled,
                  })
                }
                style={{
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  background: item.notifyEnabled ? '#e5f5ec' : '#f0f3f1',
                  color: item.notifyEnabled ? '#126349' : '#5c6e65',
                }}
              >
                {item.notifyEnabled ? 'Alert On' : 'Muted'}
              </button>
            </div>

            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 6 }}>
              {item.title}
            </div>
            <div style={{ fontSize: 12, color: '#5c6e65', marginTop: 2 }}>
              {categoryLabel(item.category)} · {item.subtitle || 'Mon–Sun'}
            </div>

            <hr
              style={{
                border: 'none',
                borderTop: '1px solid var(--border-subtle)',
                margin: '12px 0',
              }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <button
                type="button"
                className="btn-secondary"
                onClick={() => openEditModal(item)}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDeleteRoutine(item.id)}
                style={{
                  background: '#fde8e8',
                  color: '#b42318',
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Delete
              </button>
            </div>
          </section>
        ))
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 35, 28, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50,
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 390 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>
              {editingId ? 'Edit Routine' : 'Add Routine'}
            </h3>
            <form
              onSubmit={handleSubmit}
              style={{
                marginTop: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                  Title
                </label>
                <input
                  className="text-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                    Category
                  </label>
                  <select
                    className="text-input"
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as 'water' | 'meal' | 'juice' | 'activity',
                      )
                    }
                  >
                    <option value="water">Water</option>
                    <option value="meal">Food &amp; Meals</option>
                    <option value="juice">Fresh Juice</option>
                    <option value="activity">Daily Activity</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    className="text-input"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                  Amount (ml, optional)
                </label>
                <input
                  type="number"
                  className="text-input"
                  value={amountMl}
                  onChange={(e) => setAmountMl(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                  Schedule / Note
                </label>
                <input
                  className="text-input"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  {editingId ? 'Save Changes' : 'Add Routine'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

