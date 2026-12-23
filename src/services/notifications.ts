import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { NotificationPrefs, PlannerItem } from '@/types';
import {
  computeReminderDate,
  reminderBody,
  reminderTitle,
  shouldSchedule,
} from '@/utils/reminders';

export const REMINDER_CHANNEL_ID = 'studymate-reminders';
export const REMINDER_CHANNEL_NAME = 'StudyMate reminders';

export const notificationsSupported = Platform.OS !== 'web';

let handlerConfigured = false;

export function configureNotifications(): void {
  if (!notificationsSupported || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: REMINDER_CHANNEL_NAME,
    description: 'Assignment and exam reminders.',
    // eslint-disable-next-line import/namespace -- runtime export exists in expo-notifications
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#4F46E5',
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.canAskAgain === false) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export type ReminderSyncResult = {
  scheduled: boolean;
  reminderId?: string;
  scheduledFor?: number;
  reason?: 'unsupported' | 'permission-denied' | 'not-applicable' | 'error';
};

export async function cancelReminder(reminderId?: string): Promise<void> {
  if (!notificationsSupported || !reminderId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(reminderId);
  } catch {
    // The notification may already have fired.
  }
}

/** Schedules (or clears) one local reminder for a planner item. */
export async function syncItemReminder(
  item: PlannerItem,
  prefs: NotificationPrefs
): Promise<ReminderSyncResult> {
  if (!notificationsSupported) return { scheduled: false, reason: 'unsupported' };
  await cancelReminder(item.reminderId);

  if (!shouldSchedule(item, prefs)) return { scheduled: false, reason: 'not-applicable' };
  const date = computeReminderDate(item.type, item.dueAt);
  if (!date) return { scheduled: false, reason: 'not-applicable' };

  const granted = await ensureNotificationPermission();
  if (!granted) return { scheduled: false, reason: 'permission-denied' };

  try {
    const reminderId = await Notifications.scheduleNotificationAsync({
      content: {
        title: reminderTitle(item),
        body: reminderBody(item),
        data: { itemId: item.id, type: item.type },
        sound: 'default',
        ...(Platform.OS === 'android'
          ? { priority: Notifications.AndroidNotificationPriority.MAX, color: '#4F46E5' }
          : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
    return { scheduled: true, reminderId, scheduledFor: date.getTime() };
  } catch {
    return { scheduled: false, reason: 'error' };
  }
}

/** Re-schedules every planner item after prefs change. Returns items with new reminder ids. */
export async function rescheduleAllReminders(
  items: PlannerItem[],
  prefs: NotificationPrefs
): Promise<PlannerItem[]> {
  const next: PlannerItem[] = [];
  for (const item of items) {
    const result = await syncItemReminder(item, prefs);
    next.push({ ...item, reminderId: result.scheduled ? result.reminderId : undefined });
  }
  return next;
}

/** Calls onItem when the user taps a reminder. Returns an unsubscribe function. */
export function subscribeNotificationTaps(onItem: (itemId: string) => void): () => void {
  if (!notificationsSupported) return () => undefined;

  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    const itemId = data?.itemId;
    if (typeof itemId === 'string' && itemId) onItem(itemId);
  };

  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  Notifications.getLastNotificationResponseAsync()
    .then(handle)
    .catch(() => undefined);

  return () => subscription.remove();
}
