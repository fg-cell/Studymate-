export type ValidationResult = { ok: true } | { ok: false; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): ValidationResult {
  const value = email.trim();
  if (!value) return { ok: false, message: 'Enter your email address.' };
  if (!EMAIL_RE.test(value)) return { ok: false, message: 'Enter a valid email address.' };
  return { ok: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password) return { ok: false, message: 'Enter a password.' };
  if (password.length < 8) return { ok: false, message: 'Use at least 8 characters for your password.' };
  return { ok: true };
}

export function validateDisplayName(name: string): ValidationResult {
  if (!name.trim()) return { ok: false, message: 'Enter your name.' };
  if (name.trim().length > 80) return { ok: false, message: 'Keep your name under 80 characters.' };
  return { ok: true };
}

export function validateProjectName(name: string): ValidationResult {
  if (!name.trim()) return { ok: false, message: 'Enter a project name.' };
  if (name.trim().length > 120) return { ok: false, message: 'Keep the project name under 120 characters.' };
  return { ok: true };
}

export function validateNoteTitle(title: string): ValidationResult {
  if (!title.trim()) return { ok: false, message: 'Enter a note title.' };
  if (title.trim().length > 160) return { ok: false, message: 'Keep the note title under 160 characters.' };
  return { ok: true };
}

export function validatePlannerTitle(title: string): ValidationResult {
  if (!title.trim()) return { ok: false, message: 'Enter a title.' };
  if (title.trim().length > 140) return { ok: false, message: 'Keep the title under 140 characters.' };
  return { ok: true };
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function isValidTimeString(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function validatePlannerDate(dateText: string, timeText: string): ValidationResult {
  if (!isValidDateString(dateText)) return { ok: false, message: 'Enter the date as YYYY-MM-DD.' };
  if (!isValidTimeString(timeText)) return { ok: false, message: 'Enter the time as HH:MM (24-hour).' };
  return { ok: true };
}

export function validateStudyText(text: string): ValidationResult {
  const value = text.trim();
  if (value.length < 20) return { ok: false, message: 'Paste at least 20 characters of notes.' };
  if (value.length > 20000) return { ok: false, message: 'Notes are too long. Use 20,000 characters or less.' };
  return { ok: true };
}
