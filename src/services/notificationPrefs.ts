import type { NotificationPrefs } from '@/types';

import { readJson, scopedKey, writeJson } from './localStore';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  assignments: true,
  exams: true,
};

function normalize(value: Partial<NotificationPrefs> | null | undefined): NotificationPrefs {
  return {
    enabled: value?.enabled === true,
    assignments: value?.assignments !== false,
    exams: value?.exams !== false,
  };
}

export async function loadNotificationPrefs(uid: string | null): Promise<NotificationPrefs> {
  const stored = await readJson<Partial<NotificationPrefs> | null>(scopedKey(uid, 'notification-prefs'), null);
  return normalize(stored);
}

export async function saveNotificationPrefs(uid: string | null, prefs: NotificationPrefs): Promise<void> {
  await writeJson(scopedKey(uid, 'notification-prefs'), normalize(prefs));
}
