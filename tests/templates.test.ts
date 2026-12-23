import {
  NOTE_TEMPLATES,
  PROJECT_COLORS,
  PROJECT_TEMPLATES,
  applyNoteTemplate,
  applyProjectTemplate,
  dateFromOffset,
  findNoteTemplate,
  findProjectTemplate,
} from '@/data/templates';

describe('project templates', () => {
  it('keeps the required project templates in order', () => {
    expect(PROJECT_TEMPLATES.map((template) => template.label)).toEqual([
      'Blank',
      'Course',
      'Assignment',
      'Exam revision',
      'Group work',
      'Lab report',
      'Final year',
    ]);
  });

  it('applies a project template to form fields', () => {
    const template = findProjectTemplate('lab-report');
    expect(template).toBeDefined();
    const now = new Date(2026, 2, 1);
    const applied = applyProjectTemplate(template!, now);
    expect(applied.name).toBe('Lab report');
    expect(applied.plan).toContain('Aim');
    expect(applied.deadline).toBe('2026-03-11');
    expect(applied.templateId).toBe('lab-report');
    expect(PROJECT_COLORS).toContain(applied.color);
  });

  it('blank project template clears name and plan', () => {
    const applied = applyProjectTemplate(findProjectTemplate('blank')!, new Date(2026, 0, 1));
    expect(applied.name).toBe('');
    expect(applied.plan).toBe('');
  });
});

describe('note templates', () => {
  it('keeps the required note templates in order', () => {
    expect(NOTE_TEMPLATES.map((template) => template.label)).toEqual([
      'Blank',
      'Cornell',
      'Lecture',
      'Lab',
      'Essay plan',
      'Revision',
      'Meeting',
    ]);
  });

  it('applies a note template with a ready structure', () => {
    const template = findNoteTemplate('cornell');
    expect(template).toBeDefined();
    const applied = applyNoteTemplate(template!);
    expect(applied.title).toBe('Cornell notes');
    expect(applied.body).toContain('Cue column');
    expect(applied.templateId).toBe('cornell');
  });

  it('blank note template is empty', () => {
    const applied = applyNoteTemplate(findNoteTemplate('blank')!);
    expect(applied.title).toBe('');
    expect(applied.body).toBe('');
  });
});

describe('dateFromOffset', () => {
  it('adds days across month boundaries', () => {
    expect(dateFromOffset(1, new Date(2026, 0, 31))).toBe('2026-02-01');
    expect(dateFromOffset(0, new Date(2026, 11, 22))).toBe('2026-12-22');
  });
});
