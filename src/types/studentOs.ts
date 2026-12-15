export type ThemeMode = 'light' | 'dark';

export type HabitFrequency = 'daily' | 'weekly' | 'custom';
export type HabitStatus = 'completed' | 'partial' | 'missed' | 'unlogged';

export type MoodOption =
  | 'Happy'
  | 'Motivated'
  | 'Calm'
  | 'Normal'
  | 'Tired'
  | 'Stressed'
  | 'Frustrated'
  | 'Sad';

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'pending' | 'completed' | 'partial' | 'not_completed';
export type TopicStatus = 'not_started' | 'in_progress' | 'completed';
export type SessionType = 'stopwatch' | 'pomodoro' | 'manual';
export type ScheduleCategory = 'school' | 'coaching' | 'exam' | 'assignment' | 'revision' | 'personal';
export type ScheduleRecurrence = 'once' | 'weekly';
export type GoalTimeframe = 'Daily' | 'Weekly' | 'Monthly' | 'Academic' | 'Personal' | 'Reading' | 'Skill';
export type JournalKind = 'journal' | 'note';
export type BookStatus = 'reading' | 'completed' | 'paused';

export type NavTab =
  | 'dashboard'
  | 'monthly'
  | 'habits'
  | 'study'
  | 'tasks'
  | 'mood'
  | 'calendar'
  | 'analytics'
  | 'goals'
  | 'library'
  | 'settings';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  gradeLevel: string;
  dailyStudyTargetMinutes: number;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  waterTargetGlasses: number;
  themePreference: ThemeMode;
  waterReminderEnabled: boolean;
  waterReminderIntervalMinutes: number;
  revisionReminderEnabled: boolean;
  dailyReminderTime: string;
  onboarded: boolean;
  demoSeeded: boolean;
}

export interface Habit {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  frequency: HabitFrequency;
  selectedDays: number[]; // 0 (Sun) - 6 (Sat)
  archived: boolean;
  sortOrder: number;
}

export interface DailyRecord {
  ownerId: string;
  dateKey: string; // YYYY-MM-DD
  completedHabitIds: string[];
  partialHabitIds: string[];
  missedHabitIds: string[];
  sleepHours: number;
  bedtime: string;
  wakeTime: string;
  sleepQuality: number; // 1-5
  physicalActivityMinutes: number;
  physicalActivityType: string;
  breakMinutes: number;
  breakActivity: string;
  waterGlasses: number;
  screenTimeMinutes: number;
  distractionNotes: string;
  reflectionAccomplished: string;
  reflectionImprove: string;
  reflectionDistracted: string;
  reflectionLearned: string;
  reflectionTomorrowPriority: string;
}

export interface Subject {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  sortOrder: number;
}

export interface SyllabusTopic {
  id: string;
  ownerId: string;
  subjectId: string;
  chapterName: string;
  topicName: string;
  status: TopicStatus;
  needsRevision: boolean;
  isDifficult: boolean;
  homeworkDone: boolean;
  examPrepared: boolean;
  notes: string;
}

export interface StudySession {
  id: string;
  ownerId: string;
  dateKey: string;
  subjectId: string;
  subjectName: string;
  durationSeconds: number;
  topicsCovered: string;
  notes: string;
  sessionType: SessionType;
  startedAt: string;
}

export interface TaskItem {
  id: string;
  ownerId: string;
  dateKey: string;
  title: string;
  priority: TaskPriority;
  deadline: string;
  estimatedMinutes: number;
  status: TaskStatus;
  unfinishedReason: string;
  subjectTag: string;
}

export interface MoodLog {
  id: string;
  ownerId: string;
  dateKey: string;
  timeStr: string;
  mood: MoodOption;
  note: string;
}

export interface ScheduleEvent {
  id: string;
  ownerId: string;
  title: string;
  category: ScheduleCategory;
  recurrence: ScheduleRecurrence;
  dateKey: string;
  dayOfWeek: number; // -1 if once, 0-6 if weekly
  startTime: string;
  endTime: string;
  notes: string;
}

export interface Goal {
  id: string;
  ownerId: string;
  title: string;
  timeframe: GoalTimeframe;
  targetDate: string;
  completed: boolean;
  milestoneLabels: string[];
  milestoneDone: boolean[];
}

export interface JournalNote {
  id: string;
  ownerId: string;
  dateKey: string;
  kind: JournalKind;
  title: string;
  content: string;
  subjectTag: string;
}

export interface BookEntry {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  totalPages: number;
  pagesRead: number;
  status: BookStatus;
  notes: string;
}

// Validation limits synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  displayName: 80,
  gradeLevel: 40,
  habitTitle: 100,
  habitCategory: 40,
  subjectName: 60,
  chapterName: 100,
  topicName: 120,
  topicsCovered: 300,
  sessionNotes: 1500,
  taskTitle: 200,
  unfinishedReason: 400,
  moodNote: 1000,
  eventTitle: 160,
  eventNotes: 400,
  goalTitle: 160,
  journalTitle: 160,
  journalContent: 4000,
  bookTitle: 160,
  bookAuthor: 120,
  bookNotes: 1500,
  distractionNotes: 500,
  reflectionLong: 1000,
  reflectionShort: 500,
} as const;

export const MOOD_META: Record<
  MoodOption,
  { score: number; color: string; bgLight: string; bgDark: string; supportiveMessage: string }
> = {
  Happy: {
    score: 8,
    color: '#16A34A',
    bgLight: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    bgDark: 'dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    supportiveMessage: 'Great energy today. Notice what habits or routines supported this positive state.',
  },
  Motivated: {
    score: 7,
    color: '#EAB308',
    bgLight: 'bg-amber-50 text-amber-800 border-amber-200',
    bgDark: 'dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    supportiveMessage: 'Channel your momentum into your top one or two priorities, and remember to take short breaks.',
  },
  Calm: {
    score: 6,
    color: '#0D9488',
    bgLight: 'bg-teal-50 text-teal-800 border-teal-200',
    bgDark: 'dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60',
    supportiveMessage: 'A steady, calm mind absorbs complex concepts deeply. Enjoy this unhurried focus.',
  },
  Normal: {
    score: 5,
    color: '#475569',
    bgLight: 'bg-slate-100 text-slate-800 border-slate-200',
    bgDark: 'dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
    supportiveMessage: 'Neutral days are the backbone of steady progress. Keep your routines simple and consistent.',
  },
  Tired: {
    score: 4,
    color: '#D97706',
    bgLight: 'bg-orange-50 text-orange-800 border-orange-200',
    bgDark: 'dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
    supportiveMessage: 'Low energy is a signal for rest, hydration, or lighter revision rather than forcing long hours.',
  },
  Stressed: {
    score: 3,
    color: '#EA580C',
    bgLight: 'bg-orange-50 text-orange-900 border-orange-200',
    bgDark: 'dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
    supportiveMessage: 'Take a slow breath and shrink your list to one small 15-minute step. Progress does not require perfection.',
  },
  Frustrated: {
    score: 2,
    color: '#DC2626',
    bgLight: 'bg-rose-50 text-rose-800 border-rose-200',
    bgDark: 'dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
    supportiveMessage: 'Stepping away for 10 minutes or switching to an easier topic often unlocks tricky problems.',
  },
  Sad: {
    score: 1,
    color: '#6366F1',
    bgLight: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    bgDark: 'dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
    supportiveMessage: 'Be gentle with yourself today. Check in with someone you trust, get fresh air, and keep goals light.',
  },
};

export const ALL_MOODS: MoodOption[] = [
  'Happy',
  'Motivated',
  'Calm',
  'Normal',
  'Tired',
  'Stressed',
  'Frustrated',
  'Sad',
];

export const DEFAULT_HABIT_TEMPLATES: Array<{ title: string; category: string }> = [
  { title: 'Wake up on time', category: 'Morning Routine' },
  { title: 'Morning meditation', category: 'Mindfulness' },
  { title: 'Exercise / physical activity', category: 'Health' },
  { title: 'Drink sufficient water', category: 'Health' },
  { title: 'Morning reading', category: 'Reading' },
  { title: 'Mathematics practice', category: 'Academics' },
  { title: 'English improvement', category: 'Academics' },
  { title: 'Science study', category: 'Academics' },
  { title: 'Social Science study', category: 'Academics' },
  { title: 'School homework', category: 'Academics' },
  { title: 'Revision', category: 'Academics' },
  { title: 'Read a book', category: 'Reading' },
  { title: 'Limit unnecessary screen time', category: 'Digital Discipline' },
  { title: 'Sleep on time', category: 'Evening Routine' },
];

export const DEFAULT_SUBJECT_TEMPLATES: Array<{
  name: string;
  color: string;
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
}> = [
  { name: 'Mathematics', color: '#EAB308', dailyTargetMinutes: 60, weeklyTargetMinutes: 360 },
  { name: 'Physics', color: '#2563EB', dailyTargetMinutes: 45, weeklyTargetMinutes: 270 },
  { name: 'Chemistry', color: '#0D9488', dailyTargetMinutes: 45, weeklyTargetMinutes: 270 },
  { name: 'Biology', color: '#16A34A', dailyTargetMinutes: 30, weeklyTargetMinutes: 180 },
  { name: 'English', color: '#D97706', dailyTargetMinutes: 30, weeklyTargetMinutes: 180 },
  { name: 'Hindi', color: '#EA580C', dailyTargetMinutes: 20, weeklyTargetMinutes: 120 },
  { name: 'Social Science', color: '#6366F1', dailyTargetMinutes: 30, weeklyTargetMinutes: 180 },
  { name: 'Other subjects', color: '#64748B', dailyTargetMinutes: 30, weeklyTargetMinutes: 180 },
];

export const MOTIVATIONAL_MESSAGES = [
  'Small, consistent blocks of focused study beat occasional marathon sessions.',
  'Understand one concept deeply today rather than rushing through ten.',
  'Rest and sleep are part of learning—memory consolidates when you recover.',
  'Clarity comes from action. Start with 15 quiet minutes on your first topic.',
  'Every habit checkmark is a quiet vote for the person you are becoming.',
  'Missed a step yesterday? Reset cleanly today without self-criticism.',
  'Curiosity turns effort into mastery. Ask why before memorizing how.',
];

export const GRADE_LEVELS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate / College',
  'Postgraduate / Competitive Prep',
];

export const HABIT_CATEGORIES = [
  'Morning Routine',
  'Academics',
  'Health',
  'Mindfulness',
  'Reading',
  'Digital Discipline',
  'Evening Routine',
];

export const SCHEDULE_CATEGORY_LABELS: Record<ScheduleCategory, string> = {
  school: 'School Timings',
  coaching: 'Coaching & Tuition',
  exam: 'Examination',
  assignment: 'Assignment Deadline',
  revision: 'Revision Session',
  personal: 'Personal Activity',
};

export const SCHEDULE_CATEGORY_COLORS: Record<ScheduleCategory, string> = {
  school: '#1E3A8A',
  coaching: '#0D9488',
  exam: '#DC2626',
  assignment: '#D97706',
  revision: '#CA8A04',
  personal: '#475569',
};
