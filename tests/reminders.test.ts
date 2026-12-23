import type { NotificationPrefs, PlannerItem } from '@/types';
import {
  categoryEnabled,
  computeReminderDate,
  reminderBody,
  reminderTitle,
  shouldSchedule,
} from '@/utils/reminders';

const PREFS_ON: NotificationPrefs = { enabled: true, assignments: true, exams: true };
const PREFS_OFF: NotificationPrefs = { enabled: false, assignments: true, exams: true };

function item(overrides: Partial<PlannerItem> = {}): PlannerItem {
  return {
    id: 'item-1',
    title: 'Essay',
    type: 'assignment',
    course: 'ENG 101',
    dueAt: '2026-03-10T15:30:00',
    completed: false,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe('computeReminderDate', () => {
  it('schedules assignments one day before the deadline at 09:00', () => {
    const reminder = computeReminderDate('assignment', '2026-03-10T15:30:00', new Date(2026, 2, 1, 12, 0));
    expect(reminder).not.toBeNull();
    expect(reminder!.getFullYear()).toBe(2026);
    expect(reminder!.getMonth()).toBe(2);
    expect(reminder!.getDate()).toBe(9);
    expect(reminder!.getHours()).toBe(9);
    expect(reminder!.getMinutes()).toBe(0);
  });

  it('schedules exams on the exam date at 09:00', () => {
    const reminder = computeReminderDate('exam', '2026-03-10T14:00:00', new Date(2026, 2, 1, 12, 0));
    expect(reminder).not.toBeNull();
    expect(reminder!.getDate()).toBe(10);
    expect(reminder!.getHours()).toBe(9);
  });

  it('handles a month boundary for assignment reminders', () => {
    const reminder = computeReminderDate('assignment', '2026-03-01T10:00:00', new Date(2026, 1, 20));
    expect(reminder!.getMonth()).toBe(1);
    expect(reminder!.getDate()).toBe(28);
  });

  it('returns null for past reminder times', () => {
    const reminder = computeReminderDate('assignment', '2026-03-10T15:30:00', new Date(2026, 2, 20));
    expect(reminder).toBeNull();
  });

  it('returns null for invalid dates', () => {
    expect(computeReminderDate('exam', 'not-a-date')).toBeNull();
  });
});

describe('notification preferences', () => {
  it('checks enabled state and category', () => {
    expect(categoryEnabled('assignment', PREFS_ON)).toBe(true);
    expect(categoryEnabled('assignment', { enabled: true, assignments: false, exams: true })).toBe(false);
    expect(categoryEnabled('exam', PREFS_ON)).toBe(true);
    expect(categoryEnabled('exam', PREFS_OFF)).toBe(false);
  });

  it('shouldSchedule respects completed items and categories', () => {
    const now = new Date(2026, 2, 1);
    expect(shouldSchedule(item(), PREFS_ON, now)).toBe(true);
    expect(shouldSchedule(item({ completed: true }), PREFS_ON, now)).toBe(false);
    expect(shouldSchedule(item(), PREFS_OFF, now)).toBe(false);
    expect(shouldSchedule(item({ type: 'exam' }), { enabled: true, assignments: true, exams: false }, now)).toBe(false);
  });
});

describe('reminder text', () => {
  it('uses clear titles and includes the course', () => {
    expect(reminderTitle({ type: 'assignment' })).toBe('Assignment due tomorrow');
    expect(reminderTitle({ type: 'exam' })).toBe('Exam today');
    expect(reminderBody({ title: 'Essay', course: 'ENG 101' })).toBe('Essay · ENG 101');
    expect(reminderBody({ title: 'Essay', course: '' })).toBe('Essay');
  });
});
