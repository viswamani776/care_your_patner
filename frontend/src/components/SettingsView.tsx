import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CloudUpload,
  KeyRound,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { ExactAlarmStatus, UserProfile } from '../types/care';
import { PasswordInput } from './PasswordInput';

interface SettingsViewProps {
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

export const SettingsView: React.FC<SettingsViewProps> = ({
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
  const [wakeTime, setWakeTime] = useState('07:30 AM');
  const [sleepTime, setSleepTime] = useState('10:30 PM');
  const [url, setUrl] = useState(apiBaseUrl);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMessage, setPwMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword !== confirmPassword) {
      setPwMessage({ text: 'New passwords do not match', isError: true });
      return;
    }
    setPwLoading(true);
    try {
      const res = await apiClient.changePassword({ currentPassword, newPassword });
      setPwMessage({ text: res.message, isError: false });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwMessage({
        text: err instanceof Error ? err.message : 'Failed to change password',
        isError: true,
      });
    } finally {
      setPwLoading(false);
    }
  };

  const displayName = user?.name || 'Maya Lin';
  const displayEmail = user?.email || 'maya.lin@caringapp.io';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="main-content">
      {/* Profile Card */}
      <section className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              border: '2px solid #126349',
              background: '#f7faf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 800,
              color: '#126349',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#14231c' }}>
              {displayName}
            </div>
            <div style={{ fontSize: 12, color: '#5c6e65', marginTop: 2 }}>
              {displayEmail} · Personal Wellness Plan
            </div>
          </div>
        </div>

        <div
          className="planner-mode-pill"
          style={{ justifyContent: 'flex-start', gap: 8, marginTop: 14 }}
        >
          <CheckCircle2 size={15} />
          Daily Goal: {dailyGoalMl.toLocaleString()} ml
        </div>
      </section>

      {/* Assigned Hydration & Routine Targets + Notifications & Plan Details */}
      <section className="card">
        <div className="section-header-row" style={{ alignItems: 'flex-start' }}>
          <h2 className="section-title" style={{ lineHeight: 1.25 }}>
            Assigned Hydration &amp;
            <br />
            Routine Targets
          </h2>
          <span className="status-pill-neutral">Managed by Admin</span>
        </div>

        <div className="input-group" style={{ marginTop: 14 }}>
          <label className="input-label">Daily water target (ml)</label>
          <input
            type="number"
            className="text-input"
            value={dailyGoalMl}
            readOnly
          />
        </div>

        <div className="input-group">
          <label className="input-label">Bottle capacity (ml)</label>
          <input
            type="number"
            className="text-input"
            value={bottleCapacityMl}
            readOnly
          />
        </div>

        <div className="input-group">
          <label className="input-label">Wake-up time</label>
          <input
            className="text-input"
            value={wakeTime}
            readOnly
          />
        </div>

        <div className="input-group">
          <label className="input-label">Sleep time</label>
          <input
            className="text-input"
            value={sleepTime}
            readOnly
          />
        </div>

        <hr
          style={{
            border: 'none',
            borderTop: '1px solid var(--border-subtle)',
            margin: '18px 0',
          }}
        />

        <div className="section-header-row">
          <h3 className="section-title">Notifications &amp; Plan Details</h3>
          <span className="status-pill-neutral">View Only</span>
        </div>

        <div className="water-goal-rows" style={{ marginTop: 12 }}>
          <div className="water-goal-row">
            <span>Reminder sound</span>
            <strong>Gentle Water Drop</strong>
          </div>
          <div className="water-goal-row">
            <span>Week starts on</span>
            <strong>Monday</strong>
          </div>
          <div className="water-goal-row">
            <span>Push Notifications</span>
            <span className="trend-pill">
              {alarmStatus.postNotificationsGranted || !alarmStatus.isNativeAndroid
                ? 'Enabled'
                : 'Permission Needed'}
            </span>
          </div>
          <div className="water-goal-row">
            <span>Plan Status</span>
            <span className="trend-pill">Active</span>
          </div>
        </div>
      </section>

      {/* Native Android AlarmManager & Exact Alarm Controls */}
      <section className="card">
        <div className="eyebrow">Android Native Kotlin Modules</div>
        <h3 className="section-title" style={{ marginTop: 2 }}>
          AlarmManager &amp; Exact Alarms
        </h3>

        <div className="water-goal-rows" style={{ marginTop: 12 }}>
          <div className="water-goal-row">
            <span>POST_NOTIFICATIONS</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                fontSize: 12,
                color: alarmStatus.postNotificationsGranted ? '#126349' : '#c77c3b',
              }}
            >
              {alarmStatus.postNotificationsGranted ? (
                <ShieldCheck size={14} />
              ) : (
                <ShieldAlert size={14} />
              )}
              {alarmStatus.postNotificationsGranted ? 'Granted' : 'Not Granted'}
            </span>
          </div>
          <div className="water-goal-row">
            <span>SCHEDULE_EXACT_ALARM</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                fontSize: 12,
                color: alarmStatus.canScheduleExactAlarms ? '#126349' : '#c77c3b',
              }}
            >
              {alarmStatus.canScheduleExactAlarms ? (
                <ShieldCheck size={14} />
              ) : (
                <ShieldAlert size={14} />
              )}
              {alarmStatus.canScheduleExactAlarms ? 'Allowed' : 'Settings Required'}
            </span>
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

      {/* Change Password Card */}
      <section className="card">
        <div className="eyebrow">Account Security</div>
        <h3 className="section-title" style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
          <KeyRound size={16} color="#126349" />
          Change Password
        </h3>

        {pwMessage && (
          <div className={`status-banner ${pwMessage.isError ? 'error' : ''}`}>
            {pwMessage.text}
          </div>
        )}

        <form onSubmit={handleChangePassword}>
          <div className="input-group">
            <label className="input-label">Current Password</label>
            <PasswordInput
              value={currentPassword}
              onChange={setCurrentPassword}
              placeholder="Enter current password"
            />
          </div>
          <div className="input-group">
            <label className="input-label">New Password</label>
            <PasswordInput
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Minimum 6 characters"
            />
          </div>
          <div className="input-group">
            <label className="input-label">Confirm New Password</label>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Re-enter new password"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={pwLoading}>
            {pwLoading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* NestJS + Hostingial MySQL Sync & JWT Auth */}
      <section className="card">
        <div className="eyebrow">NestJS + Hostingial MySQL</div>
        <h3 className="section-title" style={{ marginTop: 2 }}>
          JWT Account &amp; Offline SQLite Sync
        </h3>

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

