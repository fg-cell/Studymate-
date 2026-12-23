import type { NotificationPrefs, PlannerItem, PlannerItemType } from '@/types';

/**
 * Assignment: one day before the deadline at 09:00.
 * Exam: on the exam date at 09:00.
 * Returns null when the reminder time is in the past.
 */
export function computeReminderDate(
  type: PlannerItemType,
  dueAt: string,
  now: Date = new Date()
): Date | null {
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return null;

  const reminder = new Date(due.getTime());
  if (type === 'assignment') {
    reminder.setDate(reminder.getDate() - 1);
  }
  reminder.setHours(9, 0, 0, 0);

  if (reminder.getTime() <= now.getTime()) return null;
  return reminder;
}

export function categoryEnabled(type: PlannerItemType, prefs: NotificationPrefs): boolean {
  if (!prefs.enabled) return false;
  return type === 'assignment' ? prefs.assignments : prefs.exams;
}

export function shouldSchedule(item: PlannerItem, prefs: NotificationPrefs, now: Date = new Date()): boolean {
  if (item.completed) return false;
  if (!categoryEnabled(item.type, prefs)) return false;
  return computeReminderDate(item.type, item.dueAt, now) !== null;
}

export function reminderTitle(item: Pick<PlannerItem, 'type'>): string {
  return item.type === 'exam' ? 'Exam today' : 'Assignment due tomorrow';
}

export function reminderBody(item: Pick<PlannerItem, 'title' | 'course'>): string {
  return item.course ? `${item.title} · ${item.course}` : item.title;
}
