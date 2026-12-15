import {
  BookEntry,
  DailyRecord,
  DEFAULT_SUBJECT_TEMPLATES,
  Goal,
  Habit,
  HabitFrequency,
  JournalNote,
  MoodLog,
  MoodOption,
  ScheduleEvent,
  StudySession,
  Subject,
  SyllabusTopic,
  TaskItem,
  ThemeMode,
  UserProfile,
} from '../types/studentOs';
import { addDays, getTodayKey } from '../utils/dateUtils';
import { makeId } from './firestoreService';

const LOCAL_WORKSPACE_KEY = 'student_os_local_workspace_v1';

export interface LocalWorkspaceSnapshot {
  active: boolean;
  profile: UserProfile | null;
  habits: Habit[];
  dailyRecords: Record<string, DailyRecord>;
  subjects: Subject[];
  syllabusTopics: SyllabusTopic[];
  studySessions: StudySession[];
  tasks: TaskItem[];
  moodLogs: MoodLog[];
  scheduleEvents: ScheduleEvent[];
  goals: Goal[];
  journalNotes: JournalNote[];
  books: BookEntry[];
}

export function loadLocalWorkspace(): LocalWorkspaceSnapshot | null {
  try {
    const raw = localStorage.getItem(LOCAL_WORKSPACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalWorkspaceSnapshot;
    if (!parsed || !parsed.active) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalWorkspace(snapshot: LocalWorkspaceSnapshot): void {
  try {
    localStorage.setItem(LOCAL_WORKSPACE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export function clearLocalWorkspace(): void {
  try {
    localStorage.removeItem(LOCAL_WORKSPACE_KEY);
  } catch {
    // ignore
  }
}

export function createInitialLocalProfile(theme: ThemeMode): UserProfile {
  return {
    ownerId: 'local_user',
    displayName: 'Student',
    gradeLevel: 'Class 10',
    dailyStudyTargetMinutes: 180,
    pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5,
    pomodoroLongBreakMinutes: 15,
    waterTargetGlasses: 8,
    themePreference: theme,
    waterReminderEnabled: false,
    waterReminderIntervalMinutes: 60,
    revisionReminderEnabled: true,
    dailyReminderTime: '20:00',
    onboarded: false,
    demoSeeded: false,
  };
}

export function buildOnboardingLocalData(params: {
  ownerId: string;
  selectedHabits: Array<{
    title: string;
    category: string;
    frequency: HabitFrequency;
    selectedDays: number[];
  }>;
  selectedSubjects: Array<{ name: string; color: string; dailyTargetMinutes: number }>;
  includeDemoHistory: boolean;
}): Omit<LocalWorkspaceSnapshot, 'active' | 'profile'> {
  const { ownerId, selectedHabits, selectedSubjects, includeDemoHistory } = params;
  const today = getTodayKey();

  const habits: Habit[] = selectedHabits.slice(0, 30).map((h, idx) => ({
    id: makeId('hab'),
    ownerId,
    title: h.title.trim().slice(0, 100),
    category: h.category.trim().slice(0, 40) || 'Personal',
    frequency: h.frequency || 'daily',
    selectedDays: h.selectedDays.length ? h.selectedDays : [0, 1, 2, 3, 4, 5, 6],
    archived: false,
    sortOrder: idx,
  }));

  const chosenSubjects =
    selectedSubjects.length > 0
      ? selectedSubjects
      : DEFAULT_SUBJECT_TEMPLATES.slice(0, 4).map((s) => ({
          name: s.name,
          color: s.color,
          dailyTargetMinutes: s.dailyTargetMinutes,
        }));

  const subjects: Subject[] = chosenSubjects.slice(0, 12).map((s, idx) => ({
    id: makeId('sub'),
    ownerId,
    name: s.name.trim().slice(0, 60),
    color: s.color || '#2563EB',
    dailyTargetMinutes: Math.max(15, Math.round(s.dailyTargetMinutes)),
    weeklyTargetMinutes: Math.max(60, Math.round(s.dailyTargetMinutes * 6)),
    sortOrder: idx,
  }));

  const dailyRecords: Record<string, DailyRecord> = {};
  const studySessions: StudySession[] = [];
  const moodLogs: MoodLog[] = [];
  const tasks: TaskItem[] = [];
  const syllabusTopics: SyllabusTopic[] = [];
  const scheduleEvents: ScheduleEvent[] = [];
  const goals: Goal[] = [];
  const journalNotes: JournalNote[] = [];
  const books: BookEntry[] = [];

  if (includeDemoHistory) {
    const moodsSeq: MoodOption[] = [
      'Motivated',
      'Calm',
      'Happy',
      'Normal',
      'Tired',
      'Motivated',
      'Calm',
      'Happy',
      'Stressed',
      'Motivated',
    ];
    for (let offset = 9; offset >= 0; offset--) {
      const dateKey = addDays(today, -offset);
      const ratio = offset === 0 ? 0.5 : 0.62 + ((9 - offset) % 4) * 0.08;
      const doneCount = Math.min(habits.length, Math.floor(habits.length * ratio));
      const completedHabitIds = habits.slice(0, doneCount).map((h) => h.id);
      const partialHabitIds =
        offset % 2 === 0 && habits[doneCount] ? [habits[doneCount].id] : [];
      const missedHabitIds =
        offset > 0 && habits[doneCount + 1] ? [habits[doneCount + 1].id] : [];

      dailyRecords[dateKey] = {
        ownerId,
        dateKey,
        completedHabitIds,
        partialHabitIds,
        missedHabitIds,
        sleepHours: Number((7 + ((offset % 3) - 1) * 0.5).toFixed(1)),
        bedtime: '22:45',
        wakeTime: '06:15',
        sleepQuality: offset % 3 === 0 ? 5 : 4,
        physicalActivityMinutes: offset % 2 === 0 ? 35 : 20,
        physicalActivityType: offset % 2 === 0 ? 'Brisk walk & stretching' : 'Cycling',
        breakMinutes: 25,
        breakActivity: 'Tea & outdoor walk',
        waterGlasses: offset === 0 ? 4 : 7,
        screenTimeMinutes: 75 + (offset % 4) * 15,
        distractionNotes: offset % 3 === 0 ? 'Phone notifications during evening math' : '',
        reflectionAccomplished:
          offset === 0 ? '' : 'Finished planned revision block without rushing.',
        reflectionImprove: offset === 0 ? '' : 'Keep phone in another room during morning study.',
        reflectionDistracted: offset === 0 ? '' : 'Short video check between chapters.',
        reflectionLearned: offset === 0 ? '' : 'Writing derivations by hand improved recall.',
        reflectionTomorrowPriority:
          offset === 0 ? 'Complete problem set & revise key formulas' : 'Morning practice',
      };

      const sub = subjects[offset % subjects.length];
      if (sub) {
        studySessions.push({
          id: makeId('ses'),
          ownerId,
          dateKey,
          subjectId: sub.id,
          subjectName: sub.name,
          durationSeconds: (45 + (offset % 4) * 20) * 60,
          topicsCovered: `${sub.name} Core Concepts & Practice`,
          notes: 'Worked through core examples and summarized formulas.',
          sessionType: offset % 2 === 0 ? 'pomodoro' : 'stopwatch',
          startedAt: `${dateKey}T16:30:00`,
        });
      }

      moodLogs.push({
        id: makeId('mood'),
        ownerId,
        dateKey,
        timeStr: offset === 0 ? '09:00' : '19:30',
        mood: moodsSeq[9 - offset] || 'Calm',
        note:
          offset === 0
            ? 'Fresh start for the day, ready for focused study.'
            : 'Steady focus after taking a short walk.',
      });
    }

    tasks.push(
      {
        id: makeId('task'),
        ownerId,
        dateKey: today,
        title: 'Solve 15 practice problems',
        priority: 'High',
        deadline: '20:00',
        estimatedMinutes: 45,
        status: 'completed',
        unfinishedReason: '',
        subjectTag: subjects[0]?.name || 'Mathematics',
      },
      {
        id: makeId('task'),
        ownerId,
        dateKey: today,
        title: 'Write concise summary notes for today’s chapter',
        priority: 'Medium',
        deadline: '21:00',
        estimatedMinutes: 25,
        status: 'pending',
        unfinishedReason: '',
        subjectTag: subjects[1]?.name || 'Science',
      }
    );

    if (subjects[0]) {
      syllabusTopics.push({
        id: makeId('top'),
        ownerId,
        subjectId: subjects[0].id,
        chapterName: 'Chapter 1: Foundations',
        topicName: 'Core Formulas & Problem Solving',
        status: 'in_progress',
        needsRevision: true,
        isDifficult: false,
        homeworkDone: true,
        examPrepared: false,
        notes: 'Review worked examples.',
      });
    }

    scheduleEvents.push({
      id: makeId('evt'),
      ownerId,
      title: 'Evening Study Block',
      category: 'revision',
      recurrence: 'weekly',
      dateKey: '',
      dayOfWeek: 1,
      startTime: '17:00',
      endTime: '18:30',
      notes: 'Focused practice & revision',
    });

    goals.push({
      id: makeId('goal'),
      ownerId,
      title: 'Build steady weekly study & habit consistency',
      timeframe: 'Monthly',
      targetDate: addDays(today, 14),
      completed: false,
      milestoneLabels: [
        'Complete 5 focused study blocks',
        'Review tricky topics on weekend',
      ],
      milestoneDone: [true, false],
    });

    books.push({
      id: makeId('book'),
      ownerId,
      title: 'Make It Stick: The Science of Successful Learning',
      author: 'Peter C. Brown',
      totalPages: 313,
      pagesRead: 64,
      status: 'reading',
      notes: 'Retrieval practice strengthens memory.',
    });
  }

  return {
    habits,
    dailyRecords,
    subjects,
    syllabusTopics,
    studySessions,
    tasks,
    moodLogs,
    scheduleEvents,
    goals,
    journalNotes,
    books,
  };
}
