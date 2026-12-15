import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BookEntry,
  DailyRecord,
  DEFAULT_HABIT_TEMPLATES,
  DEFAULT_SUBJECT_TEMPLATES,
  FIELD_LIMITS,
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
  UserProfile,
} from '../types/studentOs';
import { addDays, getTodayKey } from '../utils/dateUtils';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clamp(n: number, min: number, max: number): number {
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function createEmptyDailyRecord(uid: string, dateKey: string): DailyRecord {
  return {
    ownerId: uid,
    dateKey,
    completedHabitIds: [],
    partialHabitIds: [],
    missedHabitIds: [],
    sleepHours: 7.5,
    bedtime: '22:30',
    wakeTime: '06:00',
    sleepQuality: 4,
    physicalActivityMinutes: 0,
    physicalActivityType: '',
    breakMinutes: 0,
    breakActivity: '',
    waterGlasses: 0,
    screenTimeMinutes: 0,
    distractionNotes: '',
    reflectionAccomplished: '',
    reflectionImprove: '',
    reflectionDistracted: '',
    reflectionLearned: '',
    reflectionTomorrowPriority: '',
  };
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  uid: string,
  profile: UserProfile,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = {
    ownerId: uid,
    displayName: clip(profile.displayName || 'Student', FIELD_LIMITS.displayName) || 'Student',
    gradeLevel: clip(profile.gradeLevel || 'Class 10', FIELD_LIMITS.gradeLevel) || 'Class 10',
    dailyStudyTargetMinutes: clamp(Math.round(profile.dailyStudyTargetMinutes), 15, 960),
    pomodoroWorkMinutes: clamp(Math.round(profile.pomodoroWorkMinutes), 5, 120),
    pomodoroBreakMinutes: clamp(Math.round(profile.pomodoroBreakMinutes), 1, 60),
    pomodoroLongBreakMinutes: clamp(Math.round(profile.pomodoroLongBreakMinutes), 5, 60),
    waterTargetGlasses: clamp(Math.round(profile.waterTargetGlasses), 1, 30),
    themePreference: profile.themePreference === 'dark' ? 'dark' : 'light',
    waterReminderEnabled: Boolean(profile.waterReminderEnabled),
    waterReminderIntervalMinutes: clamp(Math.round(profile.waterReminderIntervalMinutes), 15, 240),
    revisionReminderEnabled: Boolean(profile.revisionReminderEnabled),
    dailyReminderTime: clip(profile.dailyReminderTime || '20:00', 10),
    onboarded: Boolean(profile.onboarded),
    demoSeeded: Boolean(profile.demoSeeded),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), {
        ...clean,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), clean);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function loadCollection<T>(
  uid: string,
  subcollection: string,
  maxItems = 250
): Promise<T[]> {
  const path = `users/${uid}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollection),
      where('ownerId', '==', uid),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHabit(uid: string, habit: Habit, isNew: boolean): Promise<void> {
  const path = `users/${uid}/habits/${habit.id}`;
  const payload = {
    ownerId: uid,
    title: clip(habit.title, FIELD_LIMITS.habitTitle),
    category: clip(habit.category || 'Academics', FIELD_LIMITS.habitCategory),
    frequency: habit.frequency,
    selectedDays: habit.selectedDays.slice(0, 7).map((d) => clamp(Math.round(d), 0, 6)),
    archived: Boolean(habit.archived),
    sortOrder: clamp(Math.round(habit.sortOrder), 0, 500),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'habits', habit.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'habits', habit.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeHabit(uid: string, habitId: string): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertDailyRecord(
  uid: string,
  record: DailyRecord,
  existsInDb: boolean
): Promise<void> {
  const path = `users/${uid}/dailyRecords/${record.dateKey}`;
  const payload = {
    ownerId: uid,
    dateKey: record.dateKey,
    completedHabitIds: record.completedHabitIds.slice(0, 50),
    partialHabitIds: record.partialHabitIds.slice(0, 50),
    missedHabitIds: record.missedHabitIds.slice(0, 50),
    sleepHours: clamp(Number(record.sleepHours) || 0, 0, 24),
    bedtime: clip(record.bedtime || '', 10),
    wakeTime: clip(record.wakeTime || '', 10),
    sleepQuality: clamp(Math.round(record.sleepQuality || 3), 1, 5),
    physicalActivityMinutes: clamp(Math.round(record.physicalActivityMinutes || 0), 0, 600),
    physicalActivityType: clip(record.physicalActivityType || '', 80),
    breakMinutes: clamp(Math.round(record.breakMinutes || 0), 0, 600),
    breakActivity: clip(record.breakActivity || '', 80),
    waterGlasses: clamp(Math.round(record.waterGlasses || 0), 0, 30),
    screenTimeMinutes: clamp(Math.round(record.screenTimeMinutes || 0), 0, 1440),
    distractionNotes: clip(record.distractionNotes || '', FIELD_LIMITS.distractionNotes),
    reflectionAccomplished: clip(record.reflectionAccomplished || '', FIELD_LIMITS.reflectionLong),
    reflectionImprove: clip(record.reflectionImprove || '', FIELD_LIMITS.reflectionLong),
    reflectionDistracted: clip(record.reflectionDistracted || '', FIELD_LIMITS.reflectionLong),
    reflectionLearned: clip(record.reflectionLearned || '', FIELD_LIMITS.reflectionLong),
    reflectionTomorrowPriority: clip(record.reflectionTomorrowPriority || '', FIELD_LIMITS.reflectionShort),
    updatedAt: serverTimestamp(),
  };
  try {
    if (!existsInDb) {
      await setDoc(doc(db, 'users', uid, 'dailyRecords', record.dateKey), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'dailyRecords', record.dateKey), payload);
    }
  } catch (error) {
    handleFirestoreError(error, existsInDb ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveSubject(uid: string, subject: Subject, isNew: boolean): Promise<void> {
  const path = `users/${uid}/subjects/${subject.id}`;
  const payload = {
    ownerId: uid,
    name: clip(subject.name, FIELD_LIMITS.subjectName),
    color: clip(subject.color || '#2563EB', 20),
    dailyTargetMinutes: clamp(Math.round(subject.dailyTargetMinutes), 0, 720),
    weeklyTargetMinutes: clamp(Math.round(subject.weeklyTargetMinutes), 0, 5040),
    sortOrder: clamp(Math.round(subject.sortOrder), 0, 200),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'subjects', subject.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'subjects', subject.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeSubject(uid: string, subjectId: string): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSyllabusTopic(
  uid: string,
  topic: SyllabusTopic,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/syllabusTopics/${topic.id}`;
  const payload = {
    ownerId: uid,
    subjectId: topic.subjectId,
    chapterName: clip(topic.chapterName, FIELD_LIMITS.chapterName),
    topicName: clip(topic.topicName, FIELD_LIMITS.topicName),
    status: topic.status,
    needsRevision: Boolean(topic.needsRevision),
    isDifficult: Boolean(topic.isDifficult),
    homeworkDone: Boolean(topic.homeworkDone),
    examPrepared: Boolean(topic.examPrepared),
    notes: clip(topic.notes || '', 1000),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'syllabusTopics', topic.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'syllabusTopics', topic.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeSyllabusTopic(uid: string, topicId: string): Promise<void> {
  const path = `users/${uid}/syllabusTopics/${topicId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'syllabusTopics', topicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStudySession(uid: string, session: StudySession): Promise<void> {
  const path = `users/${uid}/studySessions/${session.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'studySessions', session.id), {
      ownerId: uid,
      dateKey: session.dateKey,
      subjectId: session.subjectId,
      subjectName: clip(session.subjectName, FIELD_LIMITS.subjectName),
      durationSeconds: clamp(Math.round(session.durationSeconds), 1, 86400),
      topicsCovered: clip(session.topicsCovered || '', FIELD_LIMITS.topicsCovered),
      notes: clip(session.notes || '', FIELD_LIMITS.sessionNotes),
      sessionType: session.sessionType,
      startedAt: clip(session.startedAt || new Date().toISOString(), 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeStudySession(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/studySessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'studySessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTaskItem(uid: string, task: TaskItem, isNew: boolean): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  const payload = {
    ownerId: uid,
    dateKey: task.dateKey,
    title: clip(task.title, FIELD_LIMITS.taskTitle),
    priority: task.priority,
    deadline: clip(task.deadline || '', 40),
    estimatedMinutes: clamp(Math.round(task.estimatedMinutes || 0), 0, 1440),
    status: task.status,
    unfinishedReason: clip(task.unfinishedReason || '', FIELD_LIMITS.unfinishedReason),
    subjectTag: clip(task.subjectTag || '', 60),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'tasks', task.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'tasks', task.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeTaskItem(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMoodLog(uid: string, log: MoodLog): Promise<void> {
  const path = `users/${uid}/moodLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'moodLogs', log.id), {
      ownerId: uid,
      dateKey: log.dateKey,
      timeStr: clip(log.timeStr, 20),
      mood: log.mood,
      note: clip(log.note || '', FIELD_LIMITS.moodNote),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMoodLog(uid: string, logId: string): Promise<void> {
  const path = `users/${uid}/moodLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'moodLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveScheduleEvent(
  uid: string,
  event: ScheduleEvent,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/scheduleEvents/${event.id}`;
  const payload = {
    ownerId: uid,
    title: clip(event.title, FIELD_LIMITS.eventTitle),
    category: event.category,
    recurrence: event.recurrence,
    dateKey: clip(event.dateKey || '', 10),
    dayOfWeek: clamp(Math.round(event.dayOfWeek), -1, 6),
    startTime: clip(event.startTime, 10),
    endTime: clip(event.endTime, 10),
    notes: clip(event.notes || '', FIELD_LIMITS.eventNotes),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'scheduleEvents', event.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'scheduleEvents', event.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeScheduleEvent(uid: string, eventId: string): Promise<void> {
  const path = `users/${uid}/scheduleEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scheduleEvents', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGoal(uid: string, goal: Goal, isNew: boolean): Promise<void> {
  const path = `users/${uid}/goals/${goal.id}`;
  const labels = goal.milestoneLabels.slice(0, 15).map((l) => clip(l, 120));
  const done = goal.milestoneDone.slice(0, labels.length).map(Boolean);
  while (done.length < labels.length) done.push(false);

  const payload = {
    ownerId: uid,
    title: clip(goal.title, FIELD_LIMITS.goalTitle),
    timeframe: goal.timeframe,
    targetDate: clip(goal.targetDate || '', 10),
    completed: Boolean(goal.completed),
    milestoneLabels: labels,
    milestoneDone: done,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'goals', goal.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'goals', goal.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveJournalNote(
  uid: string,
  entry: JournalNote,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/journalNotes/${entry.id}`;
  const payload = {
    ownerId: uid,
    dateKey: entry.dateKey,
    kind: entry.kind,
    title: clip(entry.title, FIELD_LIMITS.journalTitle),
    content: clip(entry.content, FIELD_LIMITS.journalContent),
    subjectTag: clip(entry.subjectTag || '', 60),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'journalNotes', entry.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'journalNotes', entry.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeJournalNote(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/journalNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journalNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBookEntry(uid: string, book: BookEntry, isNew: boolean): Promise<void> {
  const path = `users/${uid}/books/${book.id}`;
  const totalPages = clamp(Math.round(book.totalPages || 1), 1, 10000);
  const pagesRead = clamp(Math.round(book.pagesRead || 0), 0, totalPages);
  const payload = {
    ownerId: uid,
    title: clip(book.title, FIELD_LIMITS.bookTitle),
    author: clip(book.author, FIELD_LIMITS.bookAuthor),
    totalPages,
    pagesRead,
    status: pagesRead >= totalPages ? 'completed' : book.status,
    notes: clip(book.notes || '', FIELD_LIMITS.bookNotes),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'books', book.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'books', book.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeBookEntry(uid: string, bookId: string): Promise<void> {
  const path = `users/${uid}/books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function provisionDefaultStructureAndDemo(
  uid: string,
  options: {
    selectedHabits: Array<{
      title: string;
      category: string;
      frequency: HabitFrequency;
      selectedDays: number[];
    }>;
    selectedSubjects: Array<{ name: string; color: string; dailyTargetMinutes: number }>;
    includeDemoHistory: boolean;
  }
): Promise<void> {
  const batch = writeBatch(db);
  const today = getTodayKey();

  // Habits (honors custom habits and allows starting from 0 habits)
  const habitIds: string[] = [];
  options.selectedHabits.slice(0, 30).forEach((hab, idx) => {
    const id = `hab_${idx + 1}_${Date.now().toString(36)}`;
    habitIds.push(id);
    batch.set(doc(db, 'users', uid, 'habits', id), {
      ownerId: uid,
      title: clip(hab.title, FIELD_LIMITS.habitTitle),
      category: clip(hab.category || 'Personal', FIELD_LIMITS.habitCategory),
      frequency: hab.frequency || 'daily',
      selectedDays: (hab.selectedDays && hab.selectedDays.length
        ? hab.selectedDays
        : [0, 1, 2, 3, 4, 5, 6]
      ).slice(0, 7),
      archived: false,
      sortOrder: idx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // Subjects
  const subjectDocs: Array<{ id: string; name: string }> = [];
  const chosenSubjects =
    options.selectedSubjects.length > 0
      ? options.selectedSubjects
      : DEFAULT_SUBJECT_TEMPLATES.map((s) => ({
          name: s.name,
          color: s.color,
          dailyTargetMinutes: s.dailyTargetMinutes,
        }));

  chosenSubjects.slice(0, 12).forEach((sub, idx) => {
    const id = `sub_${idx + 1}_${Date.now().toString(36)}`;
    subjectDocs.push({ id, name: sub.name });
    batch.set(doc(db, 'users', uid, 'subjects', id), {
      ownerId: uid,
      name: clip(sub.name, FIELD_LIMITS.subjectName),
      color: sub.color || '#2563EB',
      dailyTargetMinutes: clamp(Math.round(sub.dailyTargetMinutes), 15, 360),
      weeklyTargetMinutes: clamp(Math.round(sub.dailyTargetMinutes * 6), 60, 2160),
      sortOrder: idx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  if (options.includeDemoHistory) {
    // 10 days of realistic historical daily records + sessions + moods + tasks + goals + routine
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
      const doneCount = Math.min(habitIds.length, Math.max(2, Math.floor(habitIds.length * ratio)));
      const completed = habitIds.slice(0, doneCount);
      const partial = offset % 2 === 0 && habitIds[doneCount] ? [habitIds[doneCount]] : [];
      const missed =
        offset > 0 && habitIds[doneCount + 1] ? [habitIds[doneCount + 1]] : [];

      batch.set(doc(db, 'users', uid, 'dailyRecords', dateKey), {
        ownerId: uid,
        dateKey,
        completedHabitIds: completed,
        partialHabitIds: partial,
        missedHabitIds: missed,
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
          offset === 0 ? 'Complete problem set & revise key formulas' : 'Morning math practice',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const sub = subjectDocs[offset % subjectDocs.length] || {
        id: subjectDocs[0]?.id || 'sub_1',
        name: subjectDocs[0]?.name || 'Mathematics',
      };
      const sessId = `ses_demo_${offset}_${Date.now().toString(36)}`;
      batch.set(doc(db, 'users', uid, 'studySessions', sessId), {
        ownerId: uid,
        dateKey,
        subjectId: sub.id,
        subjectName: sub.name,
        durationSeconds: (45 + (offset % 4) * 20) * 60,
        topicsCovered: `${sub.name} Core Concepts & Practice`,
        notes: 'Worked through core examples and summarized formulas.',
        sessionType: offset % 2 === 0 ? 'pomodoro' : 'stopwatch',
        startedAt: `${dateKey}T16:30:00`,
        createdAt: serverTimestamp(),
      });

      const moodId = `mood_demo_${offset}_${Date.now().toString(36)}`;
      batch.set(doc(db, 'users', uid, 'moodLogs', moodId), {
        ownerId: uid,
        dateKey,
        timeStr: offset === 0 ? '09:00' : '19:30',
        mood: moodsSeq[9 - offset] || 'Calm',
        note:
          offset === 0
            ? 'Fresh start for the day, ready for focused study.'
            : 'Steady focus after taking a short walk.',
        createdAt: serverTimestamp(),
      });
    }

    // Today's sample tasks
    const demoTasks: Array<{ title: string; priority: 'High' | 'Medium' | 'Low'; mins: number; status: 'pending' | 'completed'; tag: string }> = [
      { title: 'Solve 15 practice problems (Quadratic Equations)', priority: 'High', mins: 45, status: 'completed', tag: subjectDocs[0]?.name || 'Mathematics' },
      { title: 'Review Physics mechanics derivations & units', priority: 'High', mins: 40, status: 'pending', tag: subjectDocs[1]?.name || 'Physics' },
      { title: 'Write concise summary notes for today’s chapter', priority: 'Medium', mins: 25, status: 'pending', tag: subjectDocs[4]?.name || 'English' },
    ];
    demoTasks.forEach((t, i) => {
      const tid = `task_demo_${i}_${Date.now().toString(36)}`;
      batch.set(doc(db, 'users', uid, 'tasks', tid), {
        ownerId: uid,
        dateKey: today,
        title: t.title,
        priority: t.priority,
        deadline: '20:00',
        estimatedMinutes: t.mins,
        status: t.status,
        unfinishedReason: '',
        subjectTag: t.tag,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // Sample syllabus topics
    if (subjectDocs[0]) {
      batch.set(doc(db, 'users', uid, 'syllabusTopics', `top_demo_1_${Date.now().toString(36)}`), {
        ownerId: uid,
        subjectId: subjectDocs[0].id,
        chapterName: 'Chapter 1: Algebra Foundations',
        topicName: 'Quadratic Formula & Discriminant',
        status: 'completed',
        needsRevision: true,
        isDifficult: false,
        homeworkDone: true,
        examPrepared: true,
        notes: 'Remember b^2 - 4ac conditions for real roots.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (subjectDocs[1]) {
      batch.set(doc(db, 'users', uid, 'syllabusTopics', `top_demo_2_${Date.now().toString(36)}`), {
        ownerId: uid,
        subjectId: subjectDocs[1].id,
        chapterName: 'Chapter 2: Kinematics & Motion',
        topicName: 'Projectile Motion Equations',
        status: 'in_progress',
        needsRevision: true,
        isDifficult: true,
        homeworkDone: false,
        examPrepared: false,
        notes: 'Revisit horizontal vs vertical velocity components.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Sample schedule events
    batch.set(doc(db, 'users', uid, 'scheduleEvents', `evt_demo_1_${Date.now().toString(36)}`), {
      ownerId: uid,
      title: 'School / Classes',
      category: 'school',
      recurrence: 'weekly',
      dateKey: '',
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '14:00',
      notes: 'Regular weekday classes',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'scheduleEvents', `evt_demo_2_${Date.now().toString(36)}`), {
      ownerId: uid,
      title: 'Unit Assessment — Mathematics & Science',
      category: 'exam',
      recurrence: 'once',
      dateKey: addDays(today, 9),
      dayOfWeek: -1,
      startTime: '09:30',
      endTime: '11:30',
      notes: 'Revise chapters 1-3 beforehand',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Sample Goal & Book
    batch.set(doc(db, 'users', uid, 'goals', `goal_demo_1_${Date.now().toString(36)}`), {
      ownerId: uid,
      title: 'Complete core Mathematics & Science syllabus revision',
      timeframe: 'Monthly',
      targetDate: addDays(today, 14),
      completed: false,
      milestoneLabels: [
        'Finish Chapter 1 problem sets',
        'Summarize key formulas on 2 pages',
        'Complete 2 timed practice papers',
      ],
      milestoneDone: [true, false, false],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'books', `book_demo_1_${Date.now().toString(36)}`), {
      ownerId: uid,
      title: 'Make It Stick: The Science of Successful Learning',
      author: 'Peter C. Brown',
      totalPages: 313,
      pagesRead: 112,
      status: 'reading',
      notes: 'Spaced retrieval practice beats passive rereading.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'journalNotes', `note_demo_1_${Date.now().toString(36)}`), {
      ownerId: uid,
      dateKey: today,
      kind: 'journal',
      title: 'Weekly Study Intention',
      content: 'Focus on steady 45-minute study blocks with proper hydration and consistent sleep before 23:00.',
      subjectTag: 'Personal Growth',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/batchSeed`);
  }
}

export async function restoreUserBackup(
  uid: string,
  backup: {
    habits?: Habit[];
    subjects?: Subject[];
    dailyRecords?: DailyRecord[];
    tasks?: TaskItem[];
    goals?: Goal[];
    books?: BookEntry[];
    journalNotes?: JournalNote[];
    scheduleEvents?: ScheduleEvent[];
  }
): Promise<number> {
  const batch = writeBatch(db);
  let count = 0;

  const capAdd = (fn: () => void) => {
    if (count < 400) {
      fn();
      count++;
    }
  };

  backup.habits?.forEach((h) => {
    const id = h.id && /^[a-zA-Z0-9_-]+$/.test(h.id) ? h.id : makeId('hab');
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'habits', id), {
        ownerId: uid,
        title: clip(h.title || 'Habit', FIELD_LIMITS.habitTitle),
        category: clip(h.category || 'Personal', FIELD_LIMITS.habitCategory),
        frequency: h.frequency || 'daily',
        selectedDays: (h.selectedDays || [0, 1, 2, 3, 4, 5, 6]).slice(0, 7),
        archived: Boolean(h.archived),
        sortOrder: clamp(Number(h.sortOrder) || 0, 0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.subjects?.forEach((s) => {
    const id = s.id && /^[a-zA-Z0-9_-]+$/.test(s.id) ? s.id : makeId('sub');
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'subjects', id), {
        ownerId: uid,
        name: clip(s.name || 'Subject', FIELD_LIMITS.subjectName),
        color: clip(s.color || '#2563EB', 20),
        dailyTargetMinutes: clamp(Math.round(s.dailyTargetMinutes || 30), 0, 720),
        weeklyTargetMinutes: clamp(Math.round(s.weeklyTargetMinutes || 180), 0, 5040),
        sortOrder: clamp(Math.round(s.sortOrder || 0), 0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.dailyRecords?.forEach((r) => {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.dateKey)) return;
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'dailyRecords', r.dateKey), {
        ...createEmptyDailyRecord(uid, r.dateKey),
        ...r,
        ownerId: uid,
        dateKey: r.dateKey,
        completedHabitIds: (r.completedHabitIds || []).slice(0, 50),
        partialHabitIds: (r.partialHabitIds || []).slice(0, 50),
        missedHabitIds: (r.missedHabitIds || []).slice(0, 50),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.tasks?.forEach((t) => {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(t.dateKey)) return;
    const id = t.id && /^[a-zA-Z0-9_-]+$/.test(t.id) ? t.id : makeId('task');
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'tasks', id), {
        ownerId: uid,
        dateKey: t.dateKey,
        title: clip(t.title || 'Task', FIELD_LIMITS.taskTitle),
        priority: t.priority || 'Medium',
        deadline: clip(t.deadline || '', 40),
        estimatedMinutes: clamp(Math.round(t.estimatedMinutes || 30), 0, 1440),
        status: t.status || 'pending',
        unfinishedReason: clip(t.unfinishedReason || '', FIELD_LIMITS.unfinishedReason),
        subjectTag: clip(t.subjectTag || '', 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.goals?.forEach((g) => {
    const id = g.id && /^[a-zA-Z0-9_-]+$/.test(g.id) ? g.id : makeId('goal');
    const labels = (g.milestoneLabels || []).slice(0, 15);
    const done = (g.milestoneDone || []).slice(0, labels.length);
    while (done.length < labels.length) done.push(false);
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'goals', id), {
        ownerId: uid,
        title: clip(g.title || 'Goal', FIELD_LIMITS.goalTitle),
        timeframe: g.timeframe || 'Monthly',
        targetDate: clip(g.targetDate || '', 10),
        completed: Boolean(g.completed),
        milestoneLabels: labels,
        milestoneDone: done,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.books?.forEach((b) => {
    const id = b.id && /^[a-zA-Z0-9_-]+$/.test(b.id) ? b.id : makeId('book');
    const total = clamp(Math.round(b.totalPages || 100), 1, 10000);
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'books', id), {
        ownerId: uid,
        title: clip(b.title || 'Book', FIELD_LIMITS.bookTitle),
        author: clip(b.author || 'Author', FIELD_LIMITS.bookAuthor),
        totalPages: total,
        pagesRead: clamp(Math.round(b.pagesRead || 0), 0, total),
        status: b.status || 'reading',
        notes: clip(b.notes || '', FIELD_LIMITS.bookNotes),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.journalNotes?.forEach((j) => {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(j.dateKey)) return;
    const id = j.id && /^[a-zA-Z0-9_-]+$/.test(j.id) ? j.id : makeId('note');
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'journalNotes', id), {
        ownerId: uid,
        dateKey: j.dateKey,
        kind: j.kind || 'note',
        title: clip(j.title || 'Note', FIELD_LIMITS.journalTitle),
        content: clip(j.content || '-', FIELD_LIMITS.journalContent),
        subjectTag: clip(j.subjectTag || '', 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  backup.scheduleEvents?.forEach((e) => {
    const id = e.id && /^[a-zA-Z0-9_-]+$/.test(e.id) ? e.id : makeId('evt');
    capAdd(() =>
      batch.set(doc(db, 'users', uid, 'scheduleEvents', id), {
        ownerId: uid,
        title: clip(e.title || 'Event', FIELD_LIMITS.eventTitle),
        category: e.category || 'personal',
        recurrence: e.recurrence || 'once',
        dateKey: clip(e.dateKey || '', 10),
        dayOfWeek: clamp(Math.round(e.dayOfWeek ?? -1), -1, 6),
        startTime: clip(e.startTime || '09:00', 10),
        endTime: clip(e.endTime || '10:00', 10),
        notes: clip(e.notes || '', FIELD_LIMITS.eventNotes),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  if (count === 0) return 0;
  try {
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/restore`);
  }
}
