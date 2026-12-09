import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { AdminUser } from '../services/adminApi';

interface AdminAlertsViewProps {
  users: AdminUser[];
  selectedUserId: string;
  onSelectUser: (id: string) => void;
  routineDate: string;
  onSaveNotification: (payload: {
    title: string;
    category: 'water' | 'meal' | 'juice' | 'activity';
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
    routineDate: string;
  }) => Promise<void>;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

export const AdminAlertsView: React.FC<AdminAlertsViewProps> = ({
  users,
  selectedUserId,
  onSelectUser,
  routineDate,
  onSaveNotification,
}) => {
  const [title, setTitle] = useState('Hydration Check-In');
  const [message, setMessage] = useState('Time to drink 300 ml of fresh water!');
  const [time, setTime] = useState('10:30');
  const [sound, setSound] = useState('Gentle Water Drop');
  const [days, setDays] = useState('Mon, Tue, Wed, Thu, Fri');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSaveNotification({
        title: title.trim(),
        category: 'water',
        amountMl: 300,
        scheduledTime: time,
        subtitle: `${message.trim()} (${sound} · ${days})`,
        routineDate,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div>
        <h2 style={{ fontSize: 21, fontWeight: 800 }}>Notifications</h2>
        <p style={{ fontSize: 12, color: '#5c6e65' }}>
          Push &amp; FCM Reminder Rules
        </p>
      </div>

      {users.length > 1 && (
        <div className="card" style={{ padding: '12px 14px' }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
            Target User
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

      {/* Schedule Custom Notification Card */}
      <section className="card">
        <h3 style={{ fontSize: 18, fontWeight: 800 }}>
          Schedule Custom Notification
        </h3>

        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
              Title
            </label>
            <input
              className="text-input"
              style={{ marginTop: 5 }}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
              Message
            </label>
            <input
              className="text-input"
              style={{ marginTop: 5 }}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                Time
              </label>
              <input
                type="time"
                className="text-input"
                style={{ marginTop: 5 }}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                Sound
              </label>
              <select
                className="text-input"
                style={{ marginTop: 5 }}
                value={sound}
                onChange={(e) => setSound(e.target.value)}
              >
                <option value="Gentle Water Drop">Gentle Water Drop</option>
                <option value="Soft Chime">Soft Chime</option>
                <option value="Morning Bell">Morning Bell</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
              Days
            </label>
            <input
              className="text-input"
              style={{ marginTop: 5 }}
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', padding: '12px 16px', marginTop: 4 }}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Notification'}
          </button>
        </form>
      </section>

      {/* Mobile Push Preview Card */}
      <section className="card">
        <div style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
          Mobile Push Preview
        </div>

        <div
          style={{
            marginTop: 12,
            background: '#f4f7f5',
            border: '1px solid #e4ece7',
            borderRadius: 16,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: '#126349',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Heart size={18} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: '#14231c' }}>
                {title || 'Hydration Check-In'}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#5c6e65',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {formatTime12h(time)}
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#5c6e65', marginTop: 2 }}>
              {message || 'Time to drink 300 ml of fresh water!'}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

