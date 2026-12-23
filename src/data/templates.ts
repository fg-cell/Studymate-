export type ProjectTemplate = {
  id: string;
  label: string;
  name: string;
  description: string;
  plan: string;
  deadlineOffsetDays: number;
  color: string;
};

export type NoteTemplate = {
  id: string;
  label: string;
  title: string;
  body: string;
};

export const PROJECT_COLORS = [
  '#4F46E5',
  '#7C3AED',
  '#DB2777',
  '#D4A537',
  '#0D9488',
  '#2563EB',
  '#EA580C',
] as const;

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'blank',
    label: 'Blank',
    name: '',
    description: '',
    plan: '',
    deadlineOffsetDays: 14,
    color: '#4F46E5',
  },
  {
    id: 'course',
    label: 'Course',
    name: 'Course project',
    description: 'Coursework plan and deliverables.',
    plan: 'What this course covers\n• \n\nDeliverables\n• \n\nWeekly plan\n• ',
    deadlineOffsetDays: 30,
    color: '#2563EB',
  },
  {
    id: 'assignment',
    label: 'Assignment',
    name: 'Assignment',
    description: 'Plan, draft and submit an assignment.',
    plan: 'Task\n• Read the brief\n• Collect sources\n\nDraft\n• Outline\n• Write\n• Review',
    deadlineOffsetDays: 7,
    color: '#4F46E5',
  },
  {
    id: 'exam-revision',
    label: 'Exam revision',
    name: 'Exam revision plan',
    description: 'Organise revision topics and practice.',
    plan: 'Topics to revise\n• \n\nPractice\n• Past questions\n• Flashcards\n\nFinal review\n• Summary sheet',
    deadlineOffsetDays: 21,
    color: '#DB2777',
  },
  {
    id: 'group-work',
    label: 'Group work',
    name: 'Group project',
    description: 'Track team roles and milestones.',
    plan: 'Team\n• Members:\n\nRoles\n• \n\nMilestones\n• ',
    deadlineOffsetDays: 14,
    color: '#0D9488',
  },
  {
    id: 'lab-report',
    label: 'Lab report',
    name: 'Lab report',
    description: 'Structure for a practical lab report.',
    plan: 'Aim\n• \n\nMethod\n• \n\nResults\n• \n\nDiscussion\n• ',
    deadlineOffsetDays: 10,
    color: '#EA580C',
  },
  {
    id: 'final-year',
    label: 'Final year',
    name: 'Final year project',
    description: 'Long-term research project plan.',
    plan: 'Research question\n• \n\nLiterature review\n• \n\nMethod\n• \n\nTimeline\n• ',
    deadlineOffsetDays: 90,
    color: '#7C3AED',
  },
];

export const NOTE_TEMPLATES: NoteTemplate[] = [
  { id: 'blank', label: 'Blank', title: '', body: '' },
  {
    id: 'cornell',
    label: 'Cornell',
    title: 'Cornell notes',
    body: 'Cue column\n• \n\nNotes\n• \n\nSummary\n',
  },
  {
    id: 'lecture',
    label: 'Lecture',
    title: 'Lecture notes',
    body: 'Topic:\nDate:\n\nKey points\n• \n\nDefinitions\n• \n\nQuestions\n• ',
  },
  {
    id: 'lab',
    label: 'Lab',
    title: 'Lab notes',
    body: 'Aim\n\nMaterials\n\nMethod\n\nObservations\n\nConclusion',
  },
  {
    id: 'essay-plan',
    label: 'Essay plan',
    title: 'Essay plan',
    body: 'Question\n\nThesis\n\nArguments\n1. \n2. \n3. \n\nEvidence\n\nConclusion',
  },
  {
    id: 'revision',
    label: 'Revision',
    title: 'Revision notes',
    body: 'Topic\n\nMust know\n• \n\nFormulas and definitions\n• \n\nPractice questions\n• ',
  },
  {
    id: 'meeting',
    label: 'Meeting',
    title: 'Meeting notes',
    body: 'Attendees\n\nAgenda\n\nDecisions\n\nActions\n• ',
  },
];

export function dateFromOffset(offsetDays: number, now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function applyProjectTemplate(
  template: ProjectTemplate,
  now: Date = new Date()
): { name: string; description: string; plan: string; color: string; deadline: string; templateId: string } {
  return {
    name: template.name,
    description: template.description,
    plan: template.plan,
    color: template.color,
    deadline: dateFromOffset(template.deadlineOffsetDays, now),
    templateId: template.id,
  };
}

export function applyNoteTemplate(
  template: NoteTemplate
): { title: string; body: string; templateId: string } {
  return { title: template.title, body: template.body, templateId: template.id };
}

export function findProjectTemplate(id: string): ProjectTemplate | undefined {
  return PROJECT_TEMPLATES.find((t) => t.id === id);
}

export function findNoteTemplate(id: string): NoteTemplate | undefined {
  return NOTE_TEMPLATES.find((t) => t.id === id);
}
