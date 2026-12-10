import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarDays,
  Droplets,
  Heart,
  Home,
  Settings,
  Utensils,
} from 'lucide-react';
import { sqliteService, getTodayIso } from './db/sqliteService';
import { apiClient } from './services/apiClient';
import { careNotifications } from './services/careNotifications';
import {
  BottleState,
  ExactAlarmStatus,
  HydrationLog,
  RoutineCategory,
  RoutineItem,
  TabId,
  UserProfile,
  WeeklyDayStat,
} from './types/care';
import { HomeDashboard } from './components/HomeDashboard';
import { PlannerView } from './components/PlannerView';
import { WaterView } from './components/WaterView';
import { MealsView } from './components/MealsView';
import { NotificationsView } from './components/NotificationsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { AuthModal } from './components/AuthModal';

function formatHeaderDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning!';
  if (hour < 17) return 'Good Afternoon!';
  return 'Good Evening!';
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [previousTab, setPreviousTab] = useState<TabId>('home');
  const [todayIso] = useState<string>(getTodayIso);

  const [user, setUser] = useState<UserProfile | null>(() =>
    apiClient.getStoredUser(),
  );
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [dailyGoalMl, setDailyGoalMl] = useState(3700);
  const [bottleCapacityMl, setBottleCapacityMl] = useState(1000);
  const [logs, setLogs] = useState<HydrationLog[]>([]);
  const [bottle, setBottle] = useState<BottleState>({
    logDate: todayIso,
    capacityMl: 1000,
    remainingMl: 1000,
    refillsToday: 0,
    synced: 0,
  });
  const [routines, setRoutines] = useState<RoutineItem[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyDayStat[]>([]);
  const [alarmStatus, setAlarmStatus] = useState<ExactAlarmStatus>({
    canScheduleExactAlarms: true,
    postNotificationsGranted: false,
    androidSdkInt: 0,
    isNativeAndroid: false,
  });
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const loadLocalData = useCallback(async () => {
    const [settings, dayLogs, dayBottle, dayRoutines, week] = await Promise.all([
      sqliteService.getSettings(),
      sqliteService.getHydrationLogs(todayIso),
      sqliteService.getBottleState(todayIso),
      sqliteService.getRoutines(todayIso),
      sqliteService.getWeeklyStats(todayIso),
    ]);

    setDailyGoalMl(settings.dailyWaterGoalMl);
    setBottleCapacityMl(settings.bottleCapacityMl);
    setLogs(dayLogs);
    setBottle(dayBottle);
    setRoutines(dayRoutines);
    setWeeklyStats(week);

    await careNotifications.syncAllUpcomingAlarms(dayRoutines);
  }, [todayIso]);

  const pullFromServer = useCallback(async () => {
    if (!apiClient.getAccessToken()) return;
    try {
      const serverData = await apiClient.getDashboard(todayIso);
      await sqliteService.mergeServerDashboard(todayIso, serverData);
    } catch {
      // Offline-first: ignore if backend unreachable
    }
  }, [todayIso]);

  const syncToServer = useCallback(async () => {
    if (!apiClient.getAccessToken()) return;
    try {
      const raw = await sqliteService.getUnsyncedPayload(todayIso);
      await apiClient.syncBatch({
        hydrationLogs: raw.hydrationLogs.map((l) => ({
          id: l.id,
          amountMl: l.amountMl,
          logDate: l.logDate,
          source: l.source,
          loggedAt: l.loggedAt,
        })),
        routines: raw.routines.map((r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          amountMl: r.amountMl,
          scheduledTime: r.scheduledTime,
          subtitle: r.subtitle,
          routineDate: r.routineDate,
          status: r.status,
          notifyEnabled: r.notifyEnabled,
        })),
        bottleState: {
          logDate: raw.bottleState.logDate,
          capacityMl: raw.bottleState.capacityMl,
          remainingMl: raw.bottleState.remainingMl,
          refillsToday: raw.bottleState.refillsToday,
        },
      });
      await sqliteService.markAllSynced();
    } catch {
      // Offline-first: data remains queued in SQLite
    }
  }, [todayIso]);

  useEffect(() => {
    const init = async () => {
      await sqliteService.init();
      await careNotifications.initialize();
      const status = await careNotifications.getStatus();
      setAlarmStatus(status);
      await syncToServer();
      await pullFromServer();
      await loadLocalData();
    };
    init();
  }, [loadLocalData, pullFromServer, syncToServer]);

  const logsTotalMl = logs.reduce((sum, l) => sum + l.amountMl, 0);
  const doneWaterRoutinesMl = routines
    .filter((r) => r.category === 'water' && r.status === 'done')
    .reduce((sum, r) => sum + (r.amountMl || 0), 0);
  const totalConsumedMl = Math.max(logsTotalMl, doneWaterRoutinesMl);
  const pendingCount = routines.filter((r) => r.status !== 'done').length;

  const handleAddWater = async (amountMl: number) => {
    await sqliteService.addWaterLog(amountMl, todayIso, 'quick_add');
    await loadLocalData();
    await syncToServer();
  };

  const handleRefillBottle = async () => {
    await sqliteService.refillBottle(todayIso);
    await loadLocalData();
    await syncToServer();
  };

  const handleMarkRoutineDone = async (id: string) => {
    const updated = await sqliteService.updateRoutineStatus(id, 'done');
    if (updated) {
      await careNotifications.cancelRoutineAlarm(id);
      if (updated.category === 'water' && updated.amountMl) {
        await sqliteService.addWaterLog(updated.amountMl, todayIso, 'routine_done');
      }
    }
    await loadLocalData();
    try {
      await apiClient.updateRoutineStatus(id, 'done');
    } catch {
      // Offline-first
    }
    await syncToServer();
  };

  const handleSnoozeRoutine = async (id: string) => {
    const updated = await sqliteService.updateRoutineStatus(id, 'snoozed', 10);
    if (updated) {
      await careNotifications.scheduleRoutineAlarm(updated);
    }
    await loadLocalData();
    try {
      await apiClient.updateRoutineStatus(id, 'snoozed', 10);
    } catch {
      // Offline-first
    }
    await syncToServer();
  };

  const handleAddRoutine = async (payload: {
    title: string;
    category: RoutineCategory;
    amountMl: number | null;
    scheduledTime: string;
    subtitle: string;
    routineDate?: string;
  }) => {
    const created = await sqliteService.addRoutine({
      title: payload.title,
      category: payload.category,
      amountMl: payload.amountMl,
      scheduledTime: payload.scheduledTime,
      subtitle: payload.subtitle,
      routineDate: payload.routineDate || todayIso,
      status: 'upcoming',
      completedAt: null,
      snoozedUntil: null,
      notifyEnabled: true,
    });
    await careNotifications.scheduleRoutineAlarm(created);
    await loadLocalData();
  };

  const handleMarkAllCompleted = async () => {
    for (const r of routines) {
      if (r.status !== 'done') {
        await sqliteService.updateRoutineStatus(r.id, 'done');
        await careNotifications.cancelRoutineAlarm(r.id);
      }
    }
    await loadLocalData();
    await syncToServer();
  };

  const handleSaveGoals = async (goalMl: number, bottleMl: number) => {
    await sqliteService.updateSettings(goalMl, bottleMl);
    if (user) {
      try {
        await apiClient.updateGoals(goalMl, bottleMl);
      } catch {
        // Offline-first: SQLite already saved
      }
    }
    await loadLocalData();
    setSyncMessage('Goals saved to offline SQLite.');
  };

  const handleSyncNow = async () => {
    try {
      const payload = await sqliteService.getUnsyncedPayload(todayIso);
      const res = await apiClient.syncBatch(payload);
      await sqliteService.markAllSynced();
      await loadLocalData();
      setSyncMessage(
        `Synced ${res.syncedHydrationCount} logs & ${res.syncedRoutineCount} routines to MySQL.`,
      );
    } catch (err) {
      setSyncMessage(
        err instanceof Error ? err.message : 'Sync failed — data remains safe in SQLite',
      );
    }
  };

  const initials = user?.name
    ? user.name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
    : 'CA';

  if (!user) {
    return (
      <AuthModal
        fullScreen
        onSuccess={(u) => {
          setUser(u);
          setShowLogoutModal(false);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Top Header */}
      <header className="top-header">
        <div className="header-left">
          {activeTab === 'notifications' ? (
            <button
              type="button"
              className="bell-btn"
              aria-label="Back"
              onClick={() => setActiveTab(previousTab)}
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <img
              src="/app-logo.jpg"
              alt="Care Your Partner"
              style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '1px solid #e4ece7', flexShrink: 0 }}
            />
          )}
          <div>
            {activeTab === 'notifications' ? (
              <>
                <h1 className="greeting-title">Notifications Centre</h1>
                <p className="greeting-sub">
                  Reminder history, pending alerts, and push notification preferences.
                </p>
              </>
            ) : activeTab === 'planner' ? (
              <>
                <h1 className="greeting-title">Weekly Health Planner</h1>
                <p className="greeting-sub">
                  Customize your Monday–Sunday hydration, meals, and daily wellness schedule.
                </p>
              </>
            ) : activeTab === 'water' ? (
              <>
                <h1 className="greeting-title">Water Intake Tracker</h1>
                <p className="greeting-sub">
                  Track daily hydration, smart bottle balance, and quick-add sips.
                </p>
              </>
            ) : activeTab === 'meals' ? (
              <>
                <h1 className="greeting-title">Fresh Juice &amp; Meal Tracker</h1>
                <p className="greeting-sub">
                  Track daily meals and fresh-pressed juices separately from plain water.
                </p>
              </>
            ) : activeTab === 'reports' ? (
              <>
                <h1 className="greeting-title">Health Reports &amp; Analytics</h1>
                <p className="greeting-sub">
                  Daily, weekly, and monthly hydration and routine completion insights.
                </p>
              </>
            ) : activeTab === 'settings' ? (
              <>
                <h1 className="greeting-title">Settings</h1>
                <p className="greeting-sub">
                  Personalize your hydration goals, bottle capacity, and routine preferences.
                </p>
              </>
            ) : (
              <>
                <div className="greeting-row">
                  <h1 className="greeting-title">{getGreeting()}</h1>
                  <span className="date-pill">{formatHeaderDate()}</span>
                </div>
                <p className="greeting-sub">Let&apos;s take care of your health today.</p>
              </>
            )}
          </div>
        </div>

        <div className="header-right">
          {activeTab !== 'notifications' && (
            <button
              type="button"
              className="bell-btn"
              aria-label="Reminders"
              onClick={() => {
                setPreviousTab(activeTab);
                setActiveTab('notifications');
              }}
            >
              <Bell size={17} />
              {pendingCount > 0 && <span className="bell-badge">{pendingCount}</span>}
            </button>
          )}
          <button
            type="button"
            className="avatar-circle"
            aria-label="Profile and Logout"
            onClick={() => setShowLogoutModal(true)}
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Tab Views */}
      {activeTab === 'home' && (
        <HomeDashboard
          totalConsumedMl={totalConsumedMl}
          dailyGoalMl={dailyGoalMl}
          bottle={bottle}
          routines={routines}
          weeklyStats={weeklyStats}
          onAddWater={handleAddWater}
          onRefillBottle={handleRefillBottle}
          onMarkRoutineDone={handleMarkRoutineDone}
          onSnoozeRoutine={handleSnoozeRoutine}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'planner' && (
        <PlannerView
          todayIso={todayIso}
          bottleRemainingMl={bottle.remainingMl}
          onAddRoutine={handleAddRoutine}
          onMarkDone={handleMarkRoutineDone}
        />
      )}

      {activeTab === 'water' && (
        <WaterView
          logs={logs}
          bottle={bottle}
          totalConsumedMl={totalConsumedMl}
          dailyGoalMl={dailyGoalMl}
          onAddWater={handleAddWater}
          onRefillBottle={handleRefillBottle}
        />
      )}

      {activeTab === 'meals' && (
        <MealsView routines={routines} onMarkDone={handleMarkRoutineDone} />
      )}

      {activeTab === 'notifications' && (
        <NotificationsView
          routines={routines}
          bottle={bottle}
          onMarkAllCompleted={handleMarkAllCompleted}
          onMarkOneDone={handleMarkRoutineDone}
          onRefillBottle={handleRefillBottle}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsView
          weeklyStats={weeklyStats}
          dailyGoalMl={dailyGoalMl}
          bottle={bottle}
          routines={routines}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          user={user}
          dailyGoalMl={dailyGoalMl}
          bottleCapacityMl={bottleCapacityMl}
          alarmStatus={alarmStatus}
          apiBaseUrl={apiClient.getBaseUrl()}
          syncMessage={syncMessage}
          onSaveGoals={handleSaveGoals}
          onSaveApiUrl={(u) => apiClient.setBaseUrl(u)}
          onSyncNow={handleSyncNow}
          onRequestNotifPerm={async () => {
            await careNotifications.requestPermissions();
            setAlarmStatus(await careNotifications.getStatus());
          }}
          onOpenExactAlarmSettings={() => careNotifications.openExactAlarmSettings()}
          onSendTestNotification={() => careNotifications.sendTestNotification()}
          onOpenAuth={() => setShowLogoutModal(true)}
          onLogout={() => {
            apiClient.clearSession();
            setUser(null);
          }}
        />
      )}

      {/* Bottom Navigation Bar */}
      <nav className="bottom-nav" aria-label="Main navigation">
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'planner', label: 'Planner', Icon: CalendarDays },
            { id: 'water', label: 'Water', Icon: Droplets },
            { id: 'meals', label: 'Meals', Icon: Utensils },
            { id: 'reports', label: 'Reports', Icon: BarChart3 },
            { id: 'settings', label: 'Settings', Icon: Settings },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {showLogoutModal && (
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
          <div className="card" style={{ width: '100%', maxWidth: 360 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: '2px solid #126349',
                  background: '#f7faf8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#126349',
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#14231c' }}>
                  {user.name}
                </div>
                <div style={{ fontSize: 12, color: '#5c6e65' }}>
                  @{user.username} · {user.email}
                </div>
              </div>
            </div>

            <p className="section-sub" style={{ marginTop: 14, fontSize: 13 }}>
              Are you sure you want to log out of Care App?
            </p>

            <button
              type="button"
              className="btn-primary"
              style={{ background: '#b42318' }}
              onClick={() => {
                apiClient.clearSession();
                setShowLogoutModal(false);
                setUser(null);
              }}
            >
              Log Out
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowLogoutModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

