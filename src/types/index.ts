export type FileKind = 'pdf' | 'file';

export type StudyFileSource = 'scan' | 'upload' | 'cloud';

export type StudyFile = {
  id: string;
  name: string;
  kind: FileKind;
  mimeType: string;
  /** Display URI or local file URI. Empty when cloud-only. */
  uri: string;
  localUri?: string;
  size?: number;
  pageCount?: number;
  source: StudyFileSource;
  createdAt: number;
  cloudPath?: string;
  cloudUrl?: string;
  ownerUid?: string;
};

export type Profile = {
  displayName: string;
  university: string;
  department: string;
  level: string;
  semester: string;
  photoUri?: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  plan: string;
  color: string;
  deadline: string;
  templateId?: string;
  createdAt: number;
  updatedAt: number;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  templateId?: string;
  createdAt: number;
  updatedAt: number;
};

export type PlannerItemType = 'assignment' | 'exam';

export type PlannerItem = {
  id: string;
  title: string;
  type: PlannerItemType;
  course: string;
  /** ISO date-time string for the deadline or exam start. */
  dueAt: string;
  completed: boolean;
  reminderId?: string;
  createdAt: number;
  updatedAt: number;
};

export type NotificationPrefs = {
  enabled: boolean;
  assignments: boolean;
  exams: boolean;
};

export type Flashcard = {
  question: string;
  answer: string;
};

export type QuizQuestion = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
};

export type StudySet = {
  summary: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
};

export type AuthUser = {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
};

export type SubscriptionState = {
  loading: boolean;
  active: boolean;
  status: string;
  plan: 'Free' | 'Plus';
  /** Local test paywall flag. Never unlocks Plus. */
  devFlag: boolean;
  source: 'firestore' | 'none';
};
