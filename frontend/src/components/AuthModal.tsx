import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { UserProfile } from '../types/care';
import { PasswordInput } from './PasswordInput';

interface AuthModalProps {
  onSuccess: (user: UserProfile) => void;
  onClose?: () => void;
  fullScreen?: boolean;
}

type AuthMode = 'login' | 'register' | 'forgot';

export const AuthModal: React.FC<AuthModalProps> = ({
  onSuccess,
  onClose,
  fullScreen = false,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');

  // Forgot password state
  const [dobVerified, setDobVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiClient.login({ username, password });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiClient.register({
        username,
        name,
        email,
        dateOfBirth,
        password,
      });
      setMode('login');
      setUsername(res.user.username);
      setPassword('');
      setInfo('Registration successful! Sign in with your username and password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDob = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await apiClient.verifyForgotPassword({ username, dateOfBirth });
      setDobVerified(true);
      setInfo('Date of birth verified! Enter your new password below.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Username or date of birth does not match',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await apiClient.resetForgotPassword({
        username,
        dateOfBirth,
        newPassword,
      });
      setMode('login');
      setDobVerified(false);
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
      setInfo('Password changed successfully! Sign in with your new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  const wrapperStyle: React.CSSProperties = fullScreen
    ? {
      minHeight: '100vh',
      maxWidth: 440,
      margin: '0 auto',
      background: 'var(--bg-page)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: 18,
    }
    : {
      position: 'fixed',
      inset: 0,
      background: 'rgba(20, 35, 28, 0.45)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      zIndex: 50,
    };

  return (
    <div style={wrapperStyle}>
      <div className="card" style={{ width: '100%', maxWidth: 404, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <img
            src="/app-logo.jpg"
            alt="Care Your Partner"
            style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '1px solid #e4ece7' }}
          />
          <div>
            <div className="eyebrow">Care Your Partner · Self-Managed JWT</div>
            <h2 className="card-title" style={{ marginTop: 0 }}>
              {mode === 'login'
                ? 'Welcome Back'
                : mode === 'register'
                  ? 'Create Care Account'
                  : 'Reset Password'}
            </h2>
          </div>
        </div>

        {/* Mode Tabs (Login / Register) */}
        {mode !== 'forgot' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              background: 'var(--bg-soft)',
              padding: 4,
              borderRadius: 999,
              marginBottom: 8,
            }}
          >
            <button
              type="button"
              className={`day-pill-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`day-pill-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                resetMessages();
                setMode('register');
              }}
            >
              Register
            </button>
          </div>
        )}

        {error && <div className="status-banner error">{error}</div>}
        {info && <div className="status-banner">{info}</div>}

        {/* LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label className="input-label">Username or Email</label>
              <input
                className="text-input"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username or email"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <PasswordInput
                value={password}
                onChange={setPassword}
                placeholder="Enter your password"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setDobVerified(false);
                  setMode('forgot');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#126349',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* REGISTER FORM */}
        {mode === 'register' && (
          <form onSubmit={handleRegister}>
            <div className="input-group">
              <label className="input-label">Username</label>
              <input
                className="text-input"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. mayalin"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input
                className="text-input"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Email</label>
              <input
                type="email"
                className="text-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Date of Birth</label>
              <input
                type="date"
                className="text-input"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <PasswordInput
                value={password}
                onChange={setPassword}
                placeholder="Minimum 6 characters"
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating Account...' : 'Register'}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' && !dobVerified && (
          <form onSubmit={handleVerifyDob}>
            <p className="section-sub" style={{ marginTop: 4 }}>
              Enter your registered username and date of birth to verify your account.
            </p>

            <div className="input-group">
              <label className="input-label">Username or Email</label>
              <input
                className="text-input"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Date of Birth</label>
              <input
                type="date"
                className="text-input"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Date of Birth'}
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'forgot' && dobVerified && (
          <form onSubmit={handleResetPassword}>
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

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating Password...' : 'Change Password'}
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                resetMessages();
                setDobVerified(false);
                setMode('login');
              }}
            >
              Cancel
            </button>
          </form>
        )}

        {onClose && (
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        )}
      </div>
    </div>
  );
};
