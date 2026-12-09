export type RoutineCategory = 'water' | 'meal' | 'juice' | 'activity';
export type RoutineStatus = 'upcoming' | 'done' | 'snoozed';
export type TabId = 'home' | 'planner' | 'water' | 'meals' | 'reports' | 'settings' | 'notifications';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  name: string;
  dateOfBirth: string;
  dailyWaterGoalMl: number;
  bottleCapacityMl: number;
}

export interface HydrationLog {
  id: string;
  amountMl: number;
  logDate: string;
  source: string;
  loggedAt: string;
  synced: number;
}

export interface BottleState {
  logDate: string;
  capacityMl: number;
  remainingMl: number;
  refillsToday: number;
  synced: number;
}

export interface RoutineItem {
  id: string;
  title: string;
  category: RoutineCategory;
  amountMl: number | null;
  scheduledTime: string; // HH:mm (24h) e.g. "12:30"
  subtitle: string | null;
  routineDate: string;
  status: RoutineStatus;
  completedAt: string | null;
  snoozedUntil: string | null;
  notifyEnabled: boolean;
  synced: number;
}

export interface WeeklyDayStat {
  dayLabel: string;
  date: string;
  totalMl: number;
  isToday: boolean;
}

export interface ExactAlarmStatus {
  canScheduleExactAlarms: boolean;
  postNotificationsGranted: boolean;
  androidSdkInt: number;
  isNativeAndroid: boolean;
}

