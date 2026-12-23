import {
  isValidDateString,
  isValidTimeString,
  validateDisplayName,
  validateEmail,
  validateNoteTitle,
  validatePassword,
  validatePlannerDate,
  validatePlannerTitle,
  validateProjectName,
  validateStudyText,
} from '@/validation';

describe('auth validation', () => {
  it('validates email addresses', () => {
    expect(validateEmail('student@uni.edu').ok).toBe(true);
    expect(validateEmail('').ok).toBe(false);
    expect(validateEmail('student@').ok).toBe(false);
    expect(validateEmail('not-an-email').ok).toBe(false);
  });

  it('requires passwords of at least 8 characters', () => {
    expect(validatePassword('12345678').ok).toBe(true);
    expect(validatePassword('short').ok).toBe(false);
    expect(validatePassword('').ok).toBe(false);
  });

  it('validates display names', () => {
    expect(validateDisplayName('Ada').ok).toBe(true);
    expect(validateDisplayName('   ').ok).toBe(false);
    expect(validateDisplayName('x'.repeat(81)).ok).toBe(false);
  });
});

describe('content validation', () => {
  it('requires project names and note titles', () => {
    expect(validateProjectName('Lab report').ok).toBe(true);
    expect(validateProjectName('').ok).toBe(false);
    expect(validateNoteTitle('Lecture 4').ok).toBe(true);
    expect(validateNoteTitle('').ok).toBe(false);
  });

  it('validates planner titles and dates', () => {
    expect(validatePlannerTitle('Quiz').ok).toBe(true);
    expect(validatePlannerTitle('').ok).toBe(false);
    expect(isValidDateString('2026-02-28')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('28-02-2026')).toBe(false);
    expect(isValidTimeString('09:00')).toBe(true);
    expect(isValidTimeString('24:00')).toBe(false);
    expect(validatePlannerDate('2026-03-10', '09:00').ok).toBe(true);
    expect(validatePlannerDate('bad', '09:00').ok).toBe(false);
    expect(validatePlannerDate('2026-03-10', '9:00').ok).toBe(false);
  });

  it('validates study text length limits', () => {
    expect(validateStudyText('short').ok).toBe(false);
    expect(validateStudyText('a'.repeat(20)).ok).toBe(true);
    expect(validateStudyText('a'.repeat(20001)).ok).toBe(false);
  });
});
