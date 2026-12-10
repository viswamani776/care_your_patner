const API_BASE_KEY = 'care_admin_api_base';
const TOKEN_KEY = 'care_admin_jwt_access';
const USER_KEY = 'care_admin_user';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  dateOfBirth: string;
  dailyWaterGoalMl: number;
  bottleCapacityMl: number;
  todayWaterMl?: number;
  refillsToday?: number;
}

export interface AdminOverview {
  date: string;
  totalUsers: number;
  totalWaterMl: number;
  totalRoutines: number;
  doneRoutines: number;
  completionRate: number;
}

export interface AdminRoutineItem {
  id: string;
  userId: string;
  title: string;
  category: 'water' | 'meal' | 'juice' | 'activity';
  amountMl: number | null;
  scheduledTime: string;
  subtitle: string | null;
  routineDate: string;
  status: 'upcoming' | 'done' | 'snoozed';
  notifyEnabled: boolean;
}

class AdminApiClient {
  getBaseUrl(): string {
    return (
      localStorage.getItem(API_BASE_KEY) ||
      'https://harifurnitures.in/care-api/api'
    );
  }

  getStoredAdmin(): AdminUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AdminUser;
    } catch {
      return null;
    }
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${this.getBaseUrl()}${path}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      this.clearSession();
      window.location.reload();
      throw new Error('Session expired. Please sign in again.');
    }

    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        msg = err.message || msg;
      } catch {
        // ignore
      }
      throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
    }

    return (await res.json()) as T;
  }

  async registerAdmin(payload: {
    username: string;
    name: string;
    email: string;
    dateOfBirth: string;
    password: string;
  }): Promise<{ user: AdminUser }> {
    return this.request<{ user: AdminUser }>('/auth/admin/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async login(username: string, password: string): Promise<AdminUser> {
    const data = await this.request<{
      accessToken: string;
      user: AdminUser;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.user.role !== 'admin') {
      throw new Error('This account does not have Admin privileges');
    }
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    return data.user;
  }

  getOverview(date: string): Promise<AdminOverview> {
    return this.request<AdminOverview>(`/admin/overview?date=${date}`);
  }

  listUsers(date: string): Promise<AdminUser[]> {
    return this.request<AdminUser[]>(`/admin/users?date=${date}`);
  }

  updateUserTargets(
    userId: string,
    dailyWaterGoalMl: number,
    bottleCapacityMl: number,
  ) {
    return this.request(`/admin/users/${userId}/targets`, {
      method: 'PATCH',
      body: JSON.stringify({ dailyWaterGoalMl, bottleCapacityMl }),
    });
  }

  getUserRoutines(userId: string, date: string): Promise<AdminRoutineItem[]> {
    return this.request<AdminRoutineItem[]>(
      `/admin/users/${userId}/routines?date=${date}`,
    );
  }

  assignRoutine(
    userId: string,
    payload: {
      title: string;
      category: 'water' | 'meal' | 'juice' | 'activity';
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string;
      routineDate: string;
    },
  ): Promise<AdminRoutineItem> {
    return this.request<AdminRoutineItem>(`/admin/users/${userId}/routines`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateRoutine(
    routineId: string,
    payload: Partial<{
      title: string;
      category: 'water' | 'meal' | 'juice' | 'activity';
      amountMl: number | null;
      scheduledTime: string;
      subtitle: string | null;
      notifyEnabled: boolean;
    }>,
  ) {
    return this.request<AdminRoutineItem>(`/admin/routines/${routineId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  copyDayToWeekdays(
    userId: string,
    sourceDate: string,
    targetDates: string[],
  ): Promise<{ copiedCount: number }> {
    return this.request<{ copiedCount: number }>(
      `/admin/users/${userId}/routines/copy-weekdays`,
      {
        method: 'POST',
        body: JSON.stringify({ sourceDate, targetDates }),
      },
    );
  }

  generateWeeklyBase(
    userId: string,
    weekDates: string[],
  ): Promise<{ createdCount: number; perSlotMl: number; goalMl: number }> {
    return this.request<{ createdCount: number; perSlotMl: number; goalMl: number }>(
      `/admin/users/${userId}/routines/generate-weekly-base`,
      {
        method: 'POST',
        body: JSON.stringify({ weekDates }),
      },
    );
  }

  getUserHistory(userId: string, date: string): Promise<AdminRoutineItem[]> {
    return this.request<AdminRoutineItem[]>(
      `/admin/users/${userId}/history?date=${date}`,
    );
  }

  revertRoutine(routineId: string) {
    return this.request<AdminRoutineItem>(`/admin/routines/${routineId}/revert`, {
      method: 'PATCH',
    });
  }

  deleteRoutine(routineId: string) {
    return this.request(`/admin/routines/${routineId}`, {
      method: 'DELETE',
    });
  }
}

export const adminApi = new AdminApiClient();

