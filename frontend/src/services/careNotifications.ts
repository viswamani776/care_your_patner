import { Capacitor, registerPlugin } from '@capacitor/core';
import { ExactAlarmStatus, RoutineCategory, RoutineItem } from '../types/care';

export interface ScheduleReminderOptions {
  reminderId: string;
  title: string;
  body: string;
  category: RoutineCategory;
  triggerAtMillis: number;
  amountMl?: number | null;
}

export interface CareNotificationsPlugin {
  createNotificationChannels(): Promise<void>;
  checkPermissions(): Promise<{
    canScheduleExactAlarms: boolean;
    postNotificationsGranted: boolean;
    androidSdkInt: number;
  }>;
  requestPostNotificationsPermission(): Promise<{ granted: boolean }>;
  openExactAlarmSettings(): Promise<void>;
  scheduleReminder(options: ScheduleReminderOptions): Promise<{ scheduled: boolean; exact: boolean }>;
  cancelReminder(options: { reminderId: string }): Promise<void>;
  sendTestNotification(options: { title: string; body: string; category: RoutineCategory }): Promise<void>;
}

const NativeCareNotifications =
  registerPlugin<CareNotificationsPlugin>('CareNotifications');

function parseScheduledTimeToMillis(dateIso: string, hhmm: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  return dt.getTime();
}

export const careNotifications = {
  isNativeAndroid(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  },

  async initialize(): Promise<void> {
    if (!this.isNativeAndroid()) return;
    await NativeCareNotifications.createNotificationChannels();
  },

  async getStatus(): Promise<ExactAlarmStatus> {
    if (!this.isNativeAndroid()) {
      const granted =
        typeof Notification !== 'undefined' && Notification.permission === 'granted';
      return {
        canScheduleExactAlarms: true,
        postNotificationsGranted: granted,
        androidSdkInt: 0,
        isNativeAndroid: false,
      };
    }
    const status = await NativeCareNotifications.checkPermissions();
    return {
      ...status,
      isNativeAndroid: true,
    };
  },

  async requestPermissions(): Promise<boolean> {
    if (!this.isNativeAndroid()) {
      if (typeof Notification !== 'undefined') {
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
      return false;
    }
    const res = await NativeCareNotifications.requestPostNotificationsPermission();
    return res.granted;
  },

  async openExactAlarmSettings(): Promise<void> {
    if (!this.isNativeAndroid()) return;
    await NativeCareNotifications.openExactAlarmSettings();
  },

  async scheduleRoutineAlarm(item: RoutineItem): Promise<void> {
    if (!item.notifyEnabled || item.status === 'done') return;

    const triggerAtMillis = item.snoozedUntil
      ? new Date(item.snoozedUntil).getTime()
      : parseScheduledTimeToMillis(item.routineDate, item.scheduledTime);

    if (triggerAtMillis <= Date.now()) return;

    const body = item.amountMl
      ? `${item.amountMl} ml · ${item.subtitle || 'Scheduled care routine'}`
      : item.subtitle || 'Scheduled care routine';

    if (this.isNativeAndroid()) {
      await NativeCareNotifications.scheduleReminder({
        reminderId: item.id,
        title: item.title,
        body,
        category: item.category,
        triggerAtMillis,
        amountMl: item.amountMl,
      });
    }
  },

  async cancelRoutineAlarm(reminderId: string): Promise<void> {
    if (!this.isNativeAndroid()) return;
    await NativeCareNotifications.cancelReminder({ reminderId });
  },

  async syncAllUpcomingAlarms(routines: RoutineItem[]): Promise<void> {
    for (const item of routines) {
      if (item.status === 'done' || !item.notifyEnabled) {
        await this.cancelRoutineAlarm(item.id);
      } else {
        await this.scheduleRoutineAlarm(item);
      }
    }
  },

  async sendTestNotification(): Promise<void> {
    if (this.isNativeAndroid()) {
      await NativeCareNotifications.sendTestNotification({
        title: 'Drink Water · 300 ml',
        body: 'Time to hydrate! Tap Mark Done or Snooze.',
        category: 'water',
      });
      return;
    }

    if (typeof Notification !== 'undefined') {
      if (Notification.permission !== 'granted') {
        await Notification.requestPermission();
      }
      if (Notification.permission === 'granted') {
        new Notification('Care App — Drink Water (300 ml)', {
          body: 'Time to hydrate! (Web preview notification — on Android this fires via AlarmManager + BroadcastReceiver)',
        });
      }
    }
  },
};

