import React, { useState } from 'react';
import { GlassWater, Plus } from 'lucide-react';
import { AdminRoutineItem, AdminUser } from '../services/adminApi';

interface AdminJuicesViewProps {
  users: AdminUser[];
  selectedUserId: string;
  onSelectUser: (id: string) => void;
  routineDate: string;
  juices: AdminRoutineItem[];
  onAssignJuice: (payload: {
    title: string;
    category: 'juice';
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
    routineDate: string;
  }) => Promise<void>;
  onUpdateJuice: (
    id: string,
    payload: Partial<{
      title: string;
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string | null;
      notifyEnabled: boolean;
    }>,
  ) => Promise<void>;
  onDeleteJuice: (id: string) => Promise<void>;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

export const AdminJuicesView: React.FC<AdminJuicesViewProps> = ({
  users,
  selectedUserId,
  onSelectUser,
  routineDate,
  juices,
  onAssignJuice,
  onUpdateJuice,
  onDeleteJuice,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('Pomegranate Juice');
  const [ingredients, setIngredients] = useState('Fresh pomegranate arils, mint');
  const [amountMl, setAmountMl] = useState('250');
  const [scheduledTime, setScheduledTime] = useState('16:00');
  const [daysLabel, setDaysLabel] = useState('Mon, Tue, Thu');

  const openAdd = () => {
    setEditingId(null);
    setTitle('Pomegranate Juice');
    setIngredients('Fresh pomegranate arils, mint');
    setAmountMl('250');
    setScheduledTime('16:00');
    setDaysLabel('Mon, Tue, Thu');
    setShowModal(true);
  };

  const openEdit = (item: AdminRoutineItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    const parts = (item.subtitle || '').split(' · ');
    setIngredients(parts[0] || 'Fresh seasonal ingredients');
    setDaysLabel(parts[1] || 'Mon–Sun');
    setAmountMl(item.amountMl ? String(item.amountMl) : '250');
    setScheduledTime(item.scheduledTime);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const combinedSubtitle = `${ingredients.trim()} · ${daysLabel.trim()}`;
    if (editingId) {
      await onUpdateJuice(editingId, {
        title: title.trim(),
        amountMl: amountMl ? Number(amountMl) : null,
        scheduledTime,
        subtitle: combinedSubtitle,
      });
    } else {
      await onAssignJuice({
        title: title.trim(),
        category: 'juice',
        amountMl: amountMl ? Number(amountMl) : null,
        scheduledTime,
        subtitle: combinedSubtitle,
        routineDate,
      });
    }
    setShowModal(false);
  };

  return (
    <>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ fontSize: 21, fontWeight: 800 }}>Fresh Juices</h2>
          <p style={{ fontSize: 12, color: '#5c6e65' }}>
            Recipes &amp; 04:00 PM Reminders
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={openAdd}
        >
          <Plus size={15} /> Add Juice
        </button>
      </div>

      {/* User selector */}
      {users.length > 1 && (
        <div className="card" style={{ padding: '12px 14px' }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
            Assigning Juices For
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

      {/* Juice Cards */}
      {juices.length === 0 ? (
        <section className="card">
          <p style={{ fontSize: 13, color: '#5c6e65' }}>
            No fresh juices assigned for this user yet. Tap{' '}
            <strong>+ Add Juice</strong> to create one.
          </p>
        </section>
      ) : (
        juices.map((item) => {
          const parts = (item.subtitle || '').split(' · ');
          const recipeText = parts[0] || 'Fresh-pressed seasonal juice';
          const daysText = parts[1] || 'Mon–Sun';

          return (
            <section key={item.id} className="card">
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    background: '#fdf8f3',
                    border: '1px solid #f3e4d3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#c77c3b',
                    flexShrink: 0,
                  }}
                >
                  <GlassWater size={24} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 16, fontWeight: 800 }}>
                      {item.title}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateJuice(item.id, {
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
                        flexShrink: 0,
                      }}
                    >
                      {item.notifyEnabled ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <div style={{ fontSize: 12, color: '#5c6e65', marginTop: 2 }}>
                    {recipeText}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#126349',
                      marginTop: 6,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.amountMl ?? 250} ml · {formatTime12h(item.scheduledTime)} ·{' '}
                    {daysText}
                  </div>
                </div>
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
                  onClick={() => openEdit(item)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteJuice(item.id)}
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
          );
        })
      )}

      {/* Add / Edit Juice Modal */}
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
              {editingId ? 'Edit Fresh Juice' : 'Add Fresh Juice'}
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
                  Juice Name
                </label>
                <input
                  className="text-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                  Recipe / Ingredients
                </label>
                <input
                  className="text-input"
                  required
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                    Amount (ml)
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
                    Reminder Time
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
                  Days
                </label>
                <input
                  className="text-input"
                  value={daysLabel}
                  onChange={(e) => setDaysLabel(e.target.value)}
                  placeholder="e.g. Mon, Tue, Thu"
                />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  {editingId ? 'Save Changes' : 'Add Juice'}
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

