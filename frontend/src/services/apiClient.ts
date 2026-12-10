import { UserProfile } from '../types/care';

const API_BASE_KEY = 'care_app_api_base';
const TOKEN_KEY = 'care_app_jwt_access';
const REFRESH_KEY = 'care_app_jwt_refresh';
const USER_KEY = 'care_app_user';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

class ApiClient {
  getBaseUrl(): string {
    return (
      localStorage.getItem(API_BASE_KEY) ||
      'https://harifurnitures.in/care-api/api'
    );
  }

  setBaseUrl(url: string): void {
    localStorage.setItem(API_BASE_KEY, url.replace(/\/+$/, ''));
  }

  getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getStoredUser(): UserProfile | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  }

  saveSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = this.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${this.getBaseUrl()}${path}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && localStorage.getItem(REFRESH_KEY)) {
      const refreshed = await this.tryRefreshToken();
      if (refreshed) {
        headers.Authorization = `Bearer ${this.getAccessToken()}`;
        const retry = await fetch(`${this.getBaseUrl()}${path}`, {
          ...options,
          headers,
        });
        if (!retry.ok) {
          throw new Error(await retry.text());
        }
        return (await retry.json()) as T;
      }
    }

    if (!response.ok) {
      let msg = `Request failed (${response.status})`;
      try {
        const err = await response.json();
        msg = err.message || msg;
      } catch {
        // ignore parse error
      }
      throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
    }

    return (await response.json()) as T;
  }

  private async tryRefreshToken(): Promise<boolean> {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${this.getBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        this.clearSession();
        return false;
      }
      const data = (await res.json()) as AuthResponse;
      this.saveSession(data);
      return true;
    } catch {
      return false;
    }
  }

  async register(payload: {
    username: string;
    name: string;
    email: string;
    dateOfBirth: string;
    password: string;
    dailyWaterGoalMl?: number;
    bottleCapacityMl?: number;
  }): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async login(payload: { username: string; password: string }): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    this.saveSession(data);
    return data;
  }

  async verifyForgotPassword(payload: {
    username: string;
    dateOfBirth: string;
  }): Promise<{ verified: boolean; username: string }> {
    return this.request('/auth/forgot-password/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async resetForgotPassword(payload: {
    username: string;
    dateOfBirth: string;
    newPassword: string;
  }): Promise<{ reset: boolean; message: string }> {
    return this.request('/auth/forgot-password/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ changed: boolean; message: string }> {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async syncBatch(payload: {
    hydrationLogs: Array<{
      id: string;
      amountMl: number;
      logDate: string;
      source: string;
      loggedAt: string;
    }>;
    routines: Array<{
      id: string;
      title: string;
      category: string;
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string | null;
      routineDate: string;
      status: string;
      notifyEnabled: boolean;
    }>;
    bottleState: {
      logDate: string;
      capacityMl: number;
      remainingMl: number;
      refillsToday: number;
    };
  }) {
    return this.request<{
      syncedHydrationCount: number;
      syncedRoutineCount: number;
      syncedAt: string;
    }>('/care/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateGoals(dailyWaterGoalMl: number, bottleCapacityMl: number) {
    return this.request('/care/goals', {
      method: 'PATCH',
      body: JSON.stringify({ dailyWaterGoalMl, bottleCapacityMl }),
    });
  }

  async updateRoutineStatus(
    id: string,
    status: 'upcoming' | 'done' | 'snoozed',
    snoozeMinutes?: number,
  ) {
    return this.request(`/care/routines/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, snoozeMinutes }),
    });
  }

  async getDashboard(date: string): Promise<{
    date: string;
    goals: { dailyWaterGoalMl: number; bottleCapacityMl: number };
    hydration: {
      totalConsumedMl: number;
      remainingMl: number;
      logs: Array<{
        id: string;
        amountMl: number;
        logDate: string;
        source: string;
        loggedAt: string;
      }>;
    };
    routines: Array<{
      id: string;
      title: string;
      category: 'water' | 'meal' | 'juice' | 'activity';
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string | null;
      routineDate: string;
      status: 'upcoming' | 'done' | 'snoozed';
      completedAt: string | null;
      snoozedUntil: string | null;
      notifyEnabled: boolean;
    }>;
  }> {
    return this.request(`/care/dashboard?date=${date}`);
  }
}

export const apiClient = new ApiClient();

