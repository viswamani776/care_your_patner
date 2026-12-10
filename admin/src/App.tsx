import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  EyeOff,
  GlassWater,
  Heart,
  Home,
  LayoutGrid,
  LogIn,
  Menu,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  adminApi,
  AdminOverview,
  AdminRoutineItem,
  AdminUser,
} from './services/adminApi';
import { AdminScheduleView } from './components/AdminScheduleView';
import { AdminJuicesView } from './components/AdminJuicesView';
import { AdminAlertsView } from './components/AdminAlertsView';

type AdminTab = 'home' | 'schedule' | 'juices' | 'alerts' | 'history' | 'more';

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTime12h(hhmm: string): string {
  const [hhStr, mmStr] = hhmm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

export const App: React.FC = () => {
  const [admin, setAdmin] = useState<AdminUser | null>(() =>
    adminApi.getStoredAdmin(),
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [date] = useState<string>(todayIso);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Login / Register form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDob, setRegDob] = useState('');
  const [password, setPassword] = useState('');
  const [accessRole, setAccessRole] = useState('Super Admin — Full System Control');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginInfo, setLoginInfo] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard state
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [routineDate, setRoutineDate] = useState<string>(todayIso);
  const [userRoutines, setUserRoutines] = useState<AdminRoutineItem[]>([]);
  const [targetEdits, setTargetEdits] = useState<
    Record<string, { goal: string; bottle: string }>
  >({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // History edit modal state
  const [editingHistory, setEditingHistory] = useState<AdminRoutineItem | null>(
    null,
  );
  const [hTitle, setHTitle] = useState('');
  const [hTime, setHTime] = useState('08:00');
  const [hAmount, setHAmount] = useState('');

  // Assign routine form
  const [rTitle, setRTitle] = useState('Fresh Pomegranate Juice');
  const [rCategory, setRCategory] = useState<
    'water' | 'meal' | 'juice' | 'activity'
  >('juice');
  const [rAmount, setRAmount] = useState('250');
  const [rTime, setRTime] = useState('16:00');
  const [rSubtitle, setRSubtitle] = useState('Fresh Juice · Assigned by Admin');

  const loadAdminData = useCallback(async () => {
    if (!admin) return;
    try {
      const [ov, userList] = await Promise.all([
        adminApi.getOverview(date),
        adminApi.listUsers(date),
      ]);
      setOverview(ov);
      setUsers(userList);

      const edits: Record<string, { goal: string; bottle: string }> = {};
      for (const u of userList) {
        edits[u.id] = {
          goal: String(u.dailyWaterGoalMl),
          bottle: String(u.bottleCapacityMl),
        };
      }
      setTargetEdits(edits);

      const firstRegular = userList.find((u) => u.role === 'user') ?? userList[0];
      const targetUserId = selectedUserId || firstRegular?.id || '';
      if (!selectedUserId && firstRegular) {
        setSelectedUserId(firstRegular.id);
      }
      if (targetUserId) {
        const latestRoutines = await adminApi.getUserRoutines(
          targetUserId,
          routineDate,
        );
        setUserRoutines(latestRoutines);
      }
      setStatusMsg((prev) =>
        prev === 'Failed to fetch' || prev === 'Refreshing...' ? null : prev,
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to load data');
    }
  }, [admin, date, routineDate, selectedUserId]);

  useEffect(() => {
    loadAdminData();
    const interval = setInterval(() => {
      loadAdminData();
    }, 10000);
    return () => clearInterval(interval);
  }, [loadAdminData]);

  useEffect(() => {
    if (!admin || !selectedUserId) return;
    adminApi
      .getUserRoutines(selectedUserId, routineDate)
      .then(setUserRoutines)
      .catch(() => setUserRoutines([]));
  }, [admin, selectedUserId, routineDate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginInfo(null);
    setLoginLoading(true);
    try {
      const loggedIn = await adminApi.login(username, password);
      setAdmin(loggedIn);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginInfo(null);
    setLoginLoading(true);
    try {
      const res = await adminApi.registerAdmin({
        username,
        name: regName,
        email: regEmail,
        dateOfBirth: regDob,
        password,
      });
      setAuthMode('login');
      setUsername(res.user.email);
      setPassword('');
      setLoginInfo(
        `Admin account created for ${res.user.username}! Sign in with your email/username and password.`,
      );
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Admin registration failed',
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSaveTargets = async (userId: string) => {
    const edit = targetEdits[userId];
    if (!edit) return;
    try {
      await adminApi.updateUserTargets(
        userId,
        Number(edit.goal) || 3700,
        Number(edit.bottle) || 1000,
      );
      setStatusMsg('Updated user hydration & bottle targets.');
      await loadAdminData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleAssignRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !rTitle.trim()) return;
    try {
      await adminApi.assignRoutine(selectedUserId, {
        title: rTitle.trim(),
        category: rCategory,
        amountMl: rAmount ? Number(rAmount) : null,
        scheduledTime: rTime,
        subtitle: rSubtitle.trim() || 'Assigned by Admin',
        routineDate,
      });
      setStatusMsg('Assigned routine synced to User App.');
      const updated = await adminApi.getUserRoutines(selectedUserId, routineDate);
      setUserRoutines(updated);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Failed to assign routine',
      );
    }
  };

  const handleDeleteRoutine = async (id: string) => {
    await adminApi.deleteRoutine(id);
    const updated = await adminApi.getUserRoutines(selectedUserId, routineDate);
    setUserRoutines(updated);
  };

  // ==================== LOGIN / REGISTER SCREEN ====================
  if (!admin) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#e9efec',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            background: '#ffffff',
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: '0 16px 40px rgba(18, 99, 73, 0.14)',
          }}
        >
          {/* Top Dark Green Hero Banner */}
          <div
            style={{
              background: '#126349',
              color: '#ffffff',
              padding: '24px 22px 22px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src="/app-logo.jpg"
                alt="Care Your Partner"
                style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', background: '#ffffff', flexShrink: 0 }}
              />
              <div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                  }}
                >
                  CARE YOUR PARTNER
                </div>
                <div style={{ fontSize: 12, opacity: 0.88 }}>
                  A Little Care, Every Day.
                </div>
              </div>
            </div>

            <h1
              style={{
                fontSize: 23,
                fontWeight: 800,
                lineHeight: 1.2,
                marginTop: 18,
              }}
            >
              Personal Health Coach Control Plane
            </h1>
            <p
              style={{
                fontSize: 12,
                lineHeight: 1.5,
                opacity: 0.88,
                marginTop: 8,
              }}
            >
              Manage hydration targets, fresh juice menus, meal plans, and push
              reminders synced to the Caring mobile app.
            </p>

            {/* Role-Based Access Levels Card */}
            <div
              style={{
                marginTop: 18,
                background: '#ffffff',
                color: '#14231c',
                borderRadius: 16,
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#5c6e65',
                  marginBottom: 10,
                }}
              >
                Role-Based Access Levels
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    Super Admin
                  </span>
                  <span className="pill-green">Full Access</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    Health Coach
                  </span>
                  <span
                    style={{
                      background: '#e3f2fd',
                      color: '#2584d4',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 999,
                    }}
                  >
                    Schedules &amp; Water
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    Nutritionist
                  </span>
                  <span className="pill-amber">Meals &amp; Juices</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sign-In / Register Form */}
          <div style={{ padding: '22px 22px 26px' }}>
            <span
              className="pill-green"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
              }}
            >
              <ShieldCheck size={14} />
              Mobile Admin Portal
            </span>

            <h2 style={{ fontSize: 22, fontWeight: 800, marginTop: 12 }}>
              {authMode === 'login'
                ? 'Sign in to Caring Admin'
                : 'Register Caring Admin'}
            </h2>
            <p style={{ fontSize: 12, color: '#5c6e65', marginTop: 4 }}>
              {authMode === 'login'
                ? 'Enter your admin credentials and select your access role.'
                : 'Create a new admin account with your date of birth and access role.'}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
                background: '#f4f7f5',
                padding: 4,
                borderRadius: 999,
                marginTop: 12,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setLoginInfo(null);
                  setAuthMode('login');
                }}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: authMode === 'login' ? '#126349' : 'transparent',
                  color: authMode === 'login' ? '#ffffff' : '#5c6e65',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setLoginInfo(null);
                  setAuthMode('register');
                }}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background:
                    authMode === 'register' ? '#126349' : 'transparent',
                  color: authMode === 'register' ? '#ffffff' : '#5c6e65',
                }}
              >
                Register Admin
              </button>
            </div>

            {loginError && (
              <div className="status-banner error">{loginError}</div>
            )}
            {loginInfo && <div className="status-banner">{loginInfo}</div>}

            {authMode === 'login' ? (
              <form onSubmit={handleLogin}>
                <div style={{ marginTop: 14 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Admin email or username
                  </label>
                  <input
                    className="text-input"
                    style={{ marginTop: 6 }}
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin@careapp.io"
                  />
                </div>

                <div style={{ marginTop: 12 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Password
                  </label>
                  <div
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      marginTop: 6,
                    }}
                  >
                    <input
                      type={showPw ? 'text' : 'password'}
                      className="text-input"
                      style={{ paddingRight: 40 }}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 10,
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#5c6e65',
                      }}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Access role
                  </label>
                  <select
                    className="text-input"
                    style={{ marginTop: 6 }}
                    value={accessRole}
                    onChange={(e) => setAccessRole(e.target.value)}
                  >
                    <option value="Super Admin — Full System Control">
                      Super Admin — Full System Control
                    </option>
                    <option value="Health Coach — Schedules & Water">
                      Health Coach — Schedules &amp; Water
                    </option>
                    <option value="Nutritionist — Meals & Juices">
                      Nutritionist — Meals &amp; Juices
                    </option>
                  </select>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 14,
                  }}
                >
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#5c6e65',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={keepSignedIn}
                      onChange={(e) => setKeepSignedIn(e.target.checked)}
                      style={{
                        accentColor: '#126349',
                        width: 16,
                        height: 16,
                      }}
                    />
                    Keep signed in
                  </label>

                  <a
                    href="http://localhost:5173"
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#126349',
                      textDecoration: 'none',
                    }}
                  >
                    Open User App
                  </a>
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    width: '100%',
                    marginTop: 16,
                    padding: '13px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                  disabled={loginLoading}
                >
                  <LogIn size={16} />
                  {loginLoading ? 'Signing In...' : 'Sign In to Admin App'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterAdmin}>
                <div style={{ marginTop: 12 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Admin Username
                  </label>
                  <input
                    className="text-input"
                    style={{ marginTop: 6 }}
                    required
                    minLength={3}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. coachmaya"
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Full Name
                  </label>
                  <input
                    className="text-input"
                    style={{ marginTop: 6 }}
                    required
                    minLength={2}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Admin Email
                  </label>
                  <input
                    type="email"
                    className="text-input"
                    style={{ marginTop: 6 }}
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="admin@careapp.io"
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    className="text-input"
                    style={{ marginTop: 6 }}
                    required
                    value={regDob}
                    onChange={(e) => setRegDob(e.target.value)}
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <label
                    style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}
                  >
                    Password
                  </label>
                  <div
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      marginTop: 6,
                    }}
                  >
                    <input
                      type={showPw ? 'text' : 'password'}
                      className="text-input"
                      style={{ paddingRight: 40 }}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 10,
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#5c6e65',
                      }}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    width: '100%',
                    marginTop: 16,
                    padding: '13px 18px',
                  }}
                  disabled={loginLoading}
                >
                  {loginLoading
                    ? 'Creating Admin...'
                    : 'Create Admin Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== AUTHENTICATED ADMIN DASHBOARD ====================
  const selectedUser =
    users.find((u) => u.id === selectedUserId) ?? users[0] ?? null;

  const doneWaterMl = userRoutines
    .filter((r) => r.category === 'water' && r.status === 'done')
    .reduce((sum, r) => sum + (r.amountMl || 0), 0);
  const totalWater = Math.max(
    selectedUser?.todayWaterMl ?? overview?.totalWaterMl ?? 0,
    doneWaterMl,
  );
  const goalWater = selectedUser?.dailyWaterGoalMl ?? 3700;
  const doneCount = userRoutines.filter((r) => r.status === 'done').length;
  const totalCount = userRoutines.length;
  const pendingCount = Math.max(0, totalCount - doneCount);
  const completionPct =
    totalCount > 0 ? ((doneCount / totalCount) * 100).toFixed(1) : '0.0';
  const nextPending = userRoutines.find((r) => r.status !== 'done');

  const initials = admin.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
  const dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const weeklyAdherence = dayLetters.map((day, idx) => ({
    day,
    pct: idx === todayIdx ? Number(completionPct) || 0 : 0,
    isToday: idx === todayIdx,
  }));

  const nutritionItems = userRoutines.filter(
    (r) => r.category === 'meal' || r.category === 'juice',
  );
  const upcomingNotifications = userRoutines
    .filter((r) => r.status !== 'done')
    .slice(0, 4);

  return (
    <div className="admin-shell">
      {/* Top Header */}
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="icon-circle-btn"
            aria-label="Users & Menu"
            onClick={() => setActiveTab('more')}
          >
            <Menu size={18} />
          </button>
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.15 }}>
              Admin Dashboard
            </h1>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#126349' }}>
              Synced with User App
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="icon-circle-btn"
            aria-label="Refresh Admin Data"
            onClick={() => {
              setStatusMsg('Refreshing...');
              void loadAdminData();
            }}
          >
            <RefreshCw size={16} />
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            aria-label="Admin Profile & Logout"
            onClick={() => setShowLogoutModal(true)}
            style={{ color: '#126349' }}
          >
            {initials}
          </button>
        </div>
      </header>

      <div className="admin-content">
        {statusMsg && <div className="status-banner">{statusMsg}</div>}

        {/* HOME TAB */}
        {activeTab === 'home' && (
          <>
            {users.length > 1 && (
              <div className="card" style={{ padding: '10px 14px' }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
                  Viewing User
                </label>
                <select
                  className="text-input"
                  style={{ marginTop: 4 }}
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      @{u.username} ({u.name}) — {u.todayWaterMl ?? 0} ml
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 2x2 KPI Grid */}
            <div className="kpi-grid-2x2">
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Total Water</span>
                  <span
                    className="kpi-icon-badge"
                    style={{ background: '#e3f2fd', color: '#2584d4' }}
                  >
                    <Droplets size={15} />
                  </span>
                </div>
                <div className="kpi-val">{totalWater.toLocaleString()} ml</div>
                <div className="kpi-sub">
                  Goal: {goalWater.toLocaleString()} ml
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Completion</span>
                  <span
                    className="kpi-icon-badge"
                    style={{ background: '#e5f5ec', color: '#126349' }}
                  >
                    <RefreshCw size={14} />
                  </span>
                </div>
                <div className="kpi-val" style={{ color: '#126349' }}>
                  {completionPct}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, Number(completionPct))}%` }}
                  />
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Completed</span>
                  <span
                    className="kpi-icon-badge"
                    style={{ background: '#e5f5ec', color: '#126349' }}
                  >
                    <CheckCircle2 size={15} />
                  </span>
                </div>
                <div className="kpi-val">
                  {doneCount} / {totalCount}
                </div>
                <div
                  className="kpi-sub"
                  style={{ color: '#126349', fontWeight: 700 }}
                >
                  History kept
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Pending</span>
                  <span
                    className="kpi-icon-badge"
                    style={{ background: '#fbead8', color: '#c77c3b' }}
                  >
                    <Clock size={15} />
                  </span>
                </div>
                <div className="kpi-val">{pendingCount} Left</div>
                <div className="kpi-sub">
                  {nextPending
                    ? `Next: ${formatTime12h(nextPending.scheduledTime)}`
                    : 'All caught up'}
                </div>
              </div>
            </div>

            {/* Weekly Performance */}
            <section className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                    Weekly Performance
                  </h2>
                  <p style={{ fontSize: 11, color: '#5c6e65' }}>
                    Mon–Sun routine adherence
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('more')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#126349',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Reports
                </button>
              </div>

              <div className="weekly-chart-box">
                <div className="weekly-bars">
                  {weeklyAdherence.map((d, i) => (
                    <div key={i} className="bar-col">
                      <span className="bar-val">{Math.round(d.pct)}%</span>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${
                            d.isToday ? 'is-today' : d.pct >= 90 ? 'is-goal' : ''
                          }`}
                          style={{ height: `${Math.max(8, d.pct)}%` }}
                        />
                      </div>
                      <span className="bar-day">{d.day}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Upcoming Notifications */}
            <section className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                  Upcoming Notifications
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('alerts')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#126349',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Manage
                </button>
              </div>

              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {upcomingNotifications.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#5c6e65' }}>
                    No queued notifications for {selectedUser?.name || 'this user'} today.
                  </p>
                ) : (
                  upcomingNotifications.map((item) => (
                    <div key={item.id} className="list-row">
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#5c6e65', marginTop: 2 }}>
                          {formatTime12h(item.scheduledTime)} · Push + Sound
                        </div>
                      </div>
                      <span
                        className={
                          item.status === 'snoozed' ? 'pill-green' : 'pill-amber'
                        }
                      >
                        {item.status === 'snoozed' ? 'Active' : 'Queued'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Today's Nutrition */}
            <section className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                    Today&apos;s Nutrition
                  </h2>
                  <p style={{ fontSize: 11, color: '#5c6e65' }}>
                    Synced meals, juices &amp; mixtures
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setActiveTab('schedule')}
                >
                  Edit Schedule
                </button>
              </div>

              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {nutritionItems.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#5c6e65' }}>
                    No nutrition items assigned yet. Tap Edit Schedule to assign meals or fresh juice.
                  </p>
                ) : (
                  nutritionItems.map((item) => (
                    <div key={item.id} className="list-row">
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#5c6e65', marginTop: 2 }}>
                          {formatTime12h(item.scheduledTime)} ·{' '}
                          {item.amountMl ? `${item.amountMl} ml` : '1 serving'} ·{' '}
                          {item.category === 'juice' ? 'Fresh Juice' : 'Food & Meals'}
                        </div>
                      </div>
                      <span
                        className={
                          item.status === 'done' ? 'pill-green' : 'pill-amber'
                        }
                      >
                        {item.status === 'done' ? 'Completed' : 'Upcoming'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {/* SCHEDULE TAB */}
        {activeTab === 'schedule' && (
          <AdminScheduleView
            users={users}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            routineDate={routineDate}
            onChangeRoutineDate={setRoutineDate}
            routines={userRoutines}
            onAssignRoutine={async (payload) => {
              await adminApi.assignRoutine(selectedUserId, payload);
              setStatusMsg('Routine assigned and synced to User App.');
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
            onUpdateRoutine={async (id, payload) => {
              await adminApi.updateRoutine(id, payload);
              setStatusMsg('Routine updated.');
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
            onDeleteRoutine={handleDeleteRoutine}
            onCopyToWeekdays={async (src, targets) => {
              const res = await adminApi.copyDayToWeekdays(
                selectedUserId,
                src,
                targets,
              );
              setStatusMsg(`Copied ${res.copiedCount} routines to weekdays.`);
            }}
            onGenerateWeeklyBase={async (weekDates) => {
              const res = await adminApi.generateWeeklyBase(
                selectedUserId,
                weekDates,
              );
              setStatusMsg(
                `Generated ${res.createdCount} items (${res.perSlotMl} ml/slot for ${res.goalMl} ml goal + Meals) across Mon–Sun.`,
              );
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
          />
        )}

        {/* JUICES TAB */}
        {activeTab === 'juices' && (
          <AdminJuicesView
            users={users}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            routineDate={routineDate}
            juices={userRoutines.filter((r) => r.category === 'juice')}
            onAssignJuice={async (payload) => {
              await adminApi.assignRoutine(selectedUserId, payload);
              setStatusMsg('Fresh juice recipe assigned and synced.');
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
            onUpdateJuice={async (id, payload) => {
              await adminApi.updateRoutine(id, payload);
              setStatusMsg('Fresh juice updated.');
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
            onDeleteJuice={handleDeleteRoutine}
          />
        )}

        {/* ALERTS TAB */}
        {activeTab === 'alerts' && (
          <AdminAlertsView
            users={users}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            routineDate={routineDate}
            onSaveNotification={async (payload) => {
              await adminApi.assignRoutine(selectedUserId, payload);
              setStatusMsg('Custom notification rule saved and synced.');
              setUserRoutines(
                await adminApi.getUserRoutines(selectedUserId, routineDate),
              );
            }}
          />
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <section className="card">
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>
              User Marked History
            </h2>
            <p style={{ fontSize: 12, color: '#5c6e65', marginTop: 4 }}>
              Select a date and user to view, edit, or return completed items back to <strong>Mark Done</strong>.
            </p>

            {/* 1. Date Input & 2. User Selector */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
                  Date
                </label>
                <input
                  type="date"
                  className="text-input"
                  style={{ marginTop: 4 }}
                  value={routineDate}
                  onChange={(e) => setRoutineDate(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#5c6e65' }}>
                  Select User
                </label>
                <select
                  className="text-input"
                  style={{ marginTop: 4 }}
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      @{u.username} ({u.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                marginTop: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {userRoutines.filter((r) => r.status === 'done').length === 0 ? (
                <p style={{ fontSize: 13, color: '#5c6e65' }}>
                  No completed items yet for {selectedUser?.name || 'this user'} on {routineDate}.
                </p>
              ) : (
                userRoutines
                  .filter((r) => r.status === 'done')
                  .map((item) => (
                    <div key={item.id} className="list-row">
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800 }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#5c6e65', marginTop: 2 }}>
                          {formatTime12h(item.scheduledTime)} · {item.category}
                          {item.amountMl ? ` · ${item.amountMl} ml` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            setEditingHistory(item);
                            setHTitle(item.title);
                            setHTime(item.scheduledTime);
                            setHAmount(item.amountMl ? String(item.amountMl) : '');
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.revertRoutine(item.id);
                            setStatusMsg(
                              `"${item.title}" returned to Mark Done (water subtracted).`,
                            );
                            await loadAdminData();
                          }}
                          style={{
                            background: '#fde8e8',
                            color: '#b42318',
                            border: 'none',
                            borderRadius: 999,
                            padding: '7px 12px',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Return
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </section>
        )}

        {/* MORE TAB (USERS & TARGETS) */}
        {activeTab === 'more' && (
          <section className="card">
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>
              Users &amp; Hydration Targets
            </h2>
            <p style={{ fontSize: 12, color: '#5c6e65', marginTop: 4 }}>
              Select a user or update their daily water goal &amp; bottle capacity.
            </p>
            <div
              style={{
                marginTop: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {users.map((u) => (
                <div
                  key={u.id}
                  style={{
                    padding: 14,
                    borderRadius: 16,
                    background: u.id === selectedUserId ? '#dff2e8' : '#f7faf8',
                    border: '1px solid #e4ece7',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: '#5c6e65' }}>
                        @{u.username} · {u.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setSelectedUserId(u.id);
                        setActiveTab('home');
                      }}
                    >
                      View Dashboard
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr auto',
                      gap: 8,
                      marginTop: 10,
                      alignItems: 'end',
                    }}
                  >
                    <div>
                      <label style={{ fontSize: 10, fontWeight: 700, color: '#5c6e65' }}>
                        Goal (ml)
                      </label>
                      <input
                        type="number"
                        className="text-input"
                        value={targetEdits[u.id]?.goal ?? u.dailyWaterGoalMl}
                        onChange={(e) =>
                          setTargetEdits((prev) => ({
                            ...prev,
                            [u.id]: {
                              goal: e.target.value,
                              bottle: prev[u.id]?.bottle ?? String(u.bottleCapacityMl),
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 10, fontWeight: 700, color: '#5c6e65' }}>
                        Bottle (ml)
                      </label>
                      <input
                        type="number"
                        className="text-input"
                        value={targetEdits[u.id]?.bottle ?? u.bottleCapacityMl}
                        onChange={(e) =>
                          setTargetEdits((prev) => ({
                            ...prev,
                            [u.id]: {
                              goal: prev[u.id]?.goal ?? String(u.dailyWaterGoalMl),
                              bottle: e.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => handleSaveTargets(u.id)}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <nav
        className="bottom-nav"
        aria-label="Admin navigation"
        style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}
      >
        {(
          [
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'schedule', label: 'Schedule', Icon: CalendarDays },
            { id: 'juices', label: 'Juices', Icon: GlassWater },
            { id: 'alerts', label: 'Alerts', Icon: Bell },
            { id: 'history', label: 'History', Icon: CheckCircle2 },
            { id: 'more', label: 'More', Icon: LayoutGrid },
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

      {/* Edit History Modal */}
      {editingHistory && (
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
          <div className="card" style={{ width: '100%', maxWidth: 380 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>Edit History Item</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminApi.updateRoutine(editingHistory.id, {
                  title: hTitle.trim(),
                  scheduledTime: hTime,
                  amountMl: hAmount ? Number(hAmount) : null,
                });
                setStatusMsg('History item updated.');
                setEditingHistory(null);
                setUserRoutines(
                  await adminApi.getUserRoutines(selectedUserId, routineDate),
                );
              }}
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
                  value={hTitle}
                  onChange={(e) => setHTitle(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    className="text-input"
                    value={hTime}
                    onChange={(e) => setHTime(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#5c6e65' }}>
                    Amount (ml)
                  </label>
                  <input
                    type="number"
                    className="text-input"
                    value={hAmount}
                    onChange={(e) => setHAmount(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  Save Changes
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingHistory(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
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
            <div style={{ fontSize: 16, fontWeight: 800 }}>{admin.name}</div>
            <div style={{ fontSize: 12, color: '#5c6e65', marginTop: 2 }}>
              @{admin.username} · {accessRole}
            </div>
            <p style={{ fontSize: 13, color: '#5c6e65', marginTop: 14 }}>
              Are you sure you want to log out of Caring Admin?
            </p>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 14, background: '#b42318' }}
              onClick={() => {
                adminApi.clearSession();
                setShowLogoutModal(false);
                setAdmin(null);
              }}
            >
              Log Out
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', marginTop: 8 }}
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
