import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  createEmptyDailyRecord,
  createMoodLog,
  createOrUpdateUserProfile,
  createStudySession,
  fetchUserProfile,
  loadCollection,
  makeId,
  provisionDefaultStructureAndDemo,
  removeBookEntry,
  removeGoal,
  removeHabit,
  removeJournalNote,
  removeMoodLog,
  removeScheduleEvent,
  removeStudySession,
  removeSubject,
  removeSyllabusTopic,
  removeTaskItem,
  restoreUserBackup,
  saveBookEntry,
  saveGoal,
  saveHabit,
  saveJournalNote,
  saveScheduleEvent,
  saveSubject,
  saveSyllabusTopic,
  saveTaskItem,
  upsertDailyRecord,
} from '../services/firestoreService';
import {
  buildOnboardingLocalData,
  clearLocalWorkspace,
  createInitialLocalProfile,
  loadLocalWorkspace,
  saveLocalWorkspace,
} from '../services/localStoreService';
import {
  BookEntry,
  DailyRecord,
  Goal,
  Habit,
  HabitFrequency,
  HabitStatus,
  JournalNote,
  MoodLog,
  MoodOption,
  NavTab,
  ScheduleEvent,
  SessionType,
  StudySession,
  Subject,
  SyllabusTopic,
  TaskItem,
  ThemeMode,
  UserProfile,
} from '../types/studentOs';
import { formatLocalDate, getTodayKey } from '../utils/dateUtils';

const TIMER_STORAGE_KEY = 'student_os_active_timer_v1';
const THEME_STORAGE_KEY = 'student_os_theme';

export interface ActiveTimerState {
  mode: 'stopwatch' | 'pomodoro';
  pomodoroPhase: 'work' | 'break' | 'long_break';
  pomodoroCycleCount: number;
  status: 'idle' | 'running' | 'paused';
  subjectId: string;
  topicsCovered: string;
  elapsedSeconds: number;
  lastTickMs: number | null;
  startedAtIso: string | null;
}

const DEFAULT_TIMER: ActiveTimerState = {
  mode: 'stopwatch',
  pomodoroPhase: 'work',
  pomodoroCycleCount: 0,
  status: 'idle',
  subjectId: '',
  topicsCovered: '',
  elapsedSeconds: 0,
  lastTickMs: null,
  startedAtIso: null,
};

export interface OnboardingHabitInput {
  title: string;
  category: string;
  frequency: HabitFrequency;
  selectedDays: number[];
}

interface StudentOsContextValue {
  authReady: boolean;
  user: User | null;
  isLocalMode: boolean;
  authError: string | null;
  signingIn: boolean;
  loadingData: boolean;
  isOnline: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  todayKey: string;
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  reminderBanner: string | null;
  dismissReminder: () => void;

  // Auth & Open Local Mode actions
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  startLocalMode: () => void;
  exitLocalMode: () => void;

  // Data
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

  // Onboarding & Profile
  completeOnboarding: (params: {
    displayName: string;
    gradeLevel: string;
    dailyStudyTargetMinutes: number;
    selectedHabits: OnboardingHabitInput[];
    selectedSubjects: Array<{ name: string; color: string; dailyTargetMinutes: number }>;
    includeDemoHistory: boolean;
  }) => Promise<void>;
  updateProfileSettings: (patch: Partial<UserProfile>) => Promise<void>;

  // Timer actions
  timer: ActiveTimerState;
  currentTimerSeconds: number;
  startTimer: (subjectId?: string, topics?: string) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopAndSaveTimer: (notes?: string) => Promise<void>;
  discardTimer: () => void;
  setTimerMode: (mode: 'stopwatch' | 'pomodoro') => void;
  setTimerSubject: (subjectId: string) => void;
  setTimerTopics: (topics: string) => void;
  switchPomodoroPhase: (phase: 'work' | 'break' | 'long_break') => void;

  // Habits & Daily Record
  setHabitStatus: (dateKey: string, habitId: string, status: HabitStatus) => Promise<void>;
  addHabit: (habit: Omit<Habit, 'id' | 'ownerId' | 'sortOrder'>) => Promise<void>;
  editHabit: (habit: Habit) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  updateDailyWellbeing: (dateKey: string, patch: Partial<DailyRecord>) => Promise<void>;

  // Study
  addSubject: (sub: Omit<Subject, 'id' | 'ownerId' | 'sortOrder'>) => Promise<void>;
  editSubject: (sub: Subject) => Promise<void>;
  deleteSubject: (subjectId: string) => Promise<void>;
  addSyllabusTopic: (topic: Omit<SyllabusTopic, 'id' | 'ownerId'>) => Promise<void>;
  editSyllabusTopic: (topic: SyllabusTopic) => Promise<void>;
  deleteSyllabusTopic: (topicId: string) => Promise<void>;
  logStudySession: (session: {
    dateKey: string;
    subjectId: string;
    subjectName: string;
    durationSeconds: number;
    topicsCovered: string;
    notes: string;
    sessionType: SessionType;
  }) => Promise<void>;
  deleteStudySession: (sessionId: string) => Promise<void>;

  // Tasks
  addTask: (task: Omit<TaskItem, 'id' | 'ownerId'>) => Promise<void>;
  editTask: (task: TaskItem) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;

  // Mood
  addMoodLog: (entry: { dateKey: string; mood: MoodOption; note: string; timeStr?: string }) => Promise<void>;
  deleteMoodLog: (logId: string) => Promise<void>;

  // Schedule
  addScheduleEvent: (evt: Omit<ScheduleEvent, 'id' | 'ownerId'>) => Promise<void>;
  editScheduleEvent: (evt: ScheduleEvent) => Promise<void>;
  deleteScheduleEvent: (eventId: string) => Promise<void>;

  // Goals
  addGoal: (goal: Omit<Goal, 'id' | 'ownerId'>) => Promise<void>;
  editGoal: (goal: Goal) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;

  // Journal & Books
  addJournalNote: (entry: Omit<JournalNote, 'id' | 'ownerId'>) => Promise<void>;
  editJournalNote: (entry: JournalNote) => Promise<void>;
  deleteJournalNote: (id: string) => Promise<void>;
  addBook: (book: Omit<BookEntry, 'id' | 'ownerId'>) => Promise<void>;
  editBook: (book: BookEntry) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;

  // Backup restore
  restoreFromBackup: (jsonObj: Record<string, unknown>) => Promise<number>;
  reloadAllData: () => Promise<void>;
}

const StudentOsContext = createContext<StudentOsContextValue | null>(null);

export const StudentOsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLocalMode, setIsLocalMode] = useState<boolean>(() => Boolean(loadLocalWorkspace()));
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [focusMode, setFocusMode] = useState(false);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [dailyRecords, setDailyRecords] = useState<Record<string, DailyRecord>>({});
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [syllabusTopics, setSyllabusTopics] = useState<SyllabusTopic[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [journalNotes, setJournalNotes] = useState<JournalNote[]>([]);
  const [books, setBooks] = useState<BookEntry[]>([]);

  const [timer, setTimer] = useState<ActiveTimerState>(() => {
    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ActiveTimerState;
        return { ...DEFAULT_TIMER, ...parsed };
      }
    } catch {
      // ignore
    }
    return DEFAULT_TIMER;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const dailyRecordsRef = useRef(dailyRecords);
  dailyRecordsRef.current = dailyRecords;

  const activeOwnerId = user?.uid || (isLocalMode ? 'local_user' : null);

  // Persist local workspace automatically whenever local mode state changes
  useEffect(() => {
    if (!user && isLocalMode && profile) {
      saveLocalWorkspace({
        active: true,
        profile,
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
      });
    }
  }, [
    user,
    isLocalMode,
    profile,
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
  ]);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Network connectivity listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Midnight local timezone rollover detector
  useEffect(() => {
    const interval = setInterval(() => {
      const current = getTodayKey();
      if (current !== todayKey) {
        setTodayKey(current);
        setSelectedDate((prev) => (prev === todayKey ? current : prev));
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [todayKey]);

  // Persist timer state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // ignore
    }
  }, [timer]);

  // Live 1s ticker when timer is running
  useEffect(() => {
    if (timer.status !== 'running') return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => clearInterval(id);
  }, [timer.status]);

  const currentTimerSeconds = useMemo(() => {
    if (timer.status !== 'running' || !timer.lastTickMs) {
      return timer.elapsedSeconds;
    }
    const delta = Math.max(0, Math.floor((nowMs - timer.lastTickMs) / 1000));
    return timer.elapsedSeconds + delta;
  }, [timer.status, timer.lastTickMs, timer.elapsedSeconds, nowMs]);

  const applyLocalSnapshotToState = useCallback(() => {
    const snap = loadLocalWorkspace();
    if (!snap) return false;
    setProfile(snap.profile);
    setHabits((snap.habits || []).sort((a, b) => a.sortOrder - b.sortOrder));
    setDailyRecords(snap.dailyRecords || {});
    const sortedSubs = (snap.subjects || []).sort((a, b) => a.sortOrder - b.sortOrder);
    setSubjects(sortedSubs);
    setSyllabusTopics(snap.syllabusTopics || []);
    setStudySessions(snap.studySessions || []);
    setTasks(snap.tasks || []);
    setMoodLogs(snap.moodLogs || []);
    setScheduleEvents(snap.scheduleEvents || []);
    setGoals(snap.goals || []);
    setJournalNotes(snap.journalNotes || []);
    setBooks(snap.books || []);
    setTimer((prev) => ({
      ...prev,
      subjectId: prev.subjectId || sortedSubs[0]?.id || '',
    }));
    return true;
  }, []);

  const loadAllUserData = useCallback(async (uid: string, displayNameFallback: string) => {
    setLoadingData(true);
    try {
      let existingProfile = await fetchUserProfile(uid);
      if (!existingProfile) {
        const freshProfile: UserProfile = {
          ownerId: uid,
          displayName: displayNameFallback || 'Student',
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
        await createOrUpdateUserProfile(uid, freshProfile, true);
        existingProfile = freshProfile;
      }
      setProfile(existingProfile);
      if (existingProfile.themePreference === 'dark' || existingProfile.themePreference === 'light') {
        setTheme(existingProfile.themePreference);
      }

      const [
        habList,
        recList,
        subList,
        topList,
        sesList,
        taskList,
        moodList,
        evtList,
        goalList,
        noteList,
        bookList,
      ] = await Promise.all([
        loadCollection<Habit>(uid, 'habits', 100),
        loadCollection<DailyRecord>(uid, 'dailyRecords', 180),
        loadCollection<Subject>(uid, 'subjects', 50),
        loadCollection<SyllabusTopic>(uid, 'syllabusTopics', 250),
        loadCollection<StudySession>(uid, 'studySessions', 300),
        loadCollection<TaskItem>(uid, 'tasks', 250),
        loadCollection<MoodLog>(uid, 'moodLogs', 300),
        loadCollection<ScheduleEvent>(uid, 'scheduleEvents', 150),
        loadCollection<Goal>(uid, 'goals', 100),
        loadCollection<JournalNote>(uid, 'journalNotes', 200),
        loadCollection<BookEntry>(uid, 'books', 100),
      ]);

      setHabits(habList.sort((a, b) => a.sortOrder - b.sortOrder));
      const recMap: Record<string, DailyRecord> = {};
      recList.forEach((r) => {
        recMap[r.dateKey] = r;
      });
      setDailyRecords(recMap);
      const sortedSubs = subList.sort((a, b) => a.sortOrder - b.sortOrder);
      setSubjects(sortedSubs);
      setSyllabusTopics(topList);
      setStudySessions(sesList.sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
      setTasks(taskList);
      setMoodLogs(moodList.sort((a, b) => `${a.dateKey} ${a.timeStr}`.localeCompare(`${b.dateKey} ${b.timeStr}`)));
      setScheduleEvents(evtList);
      setGoals(goalList);
      setJournalNotes(noteList.sort((a, b) => b.dateKey.localeCompare(a.dateKey)));
      setBooks(bookList);

      setTimer((prev) => ({
        ...prev,
        subjectId: prev.subjectId || sortedSubs[0]?.id || '',
      }));
    } finally {
      setLoadingData(false);
    }
  }, [theme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsLocalMode(false);
        void loadAllUserData(firebaseUser.uid, firebaseUser.displayName || 'Student');
      } else if (!applyLocalSnapshotToState()) {
        setProfile(null);
        setHabits([]);
        setDailyRecords({});
        setSubjects([]);
        setSyllabusTopics([]);
        setStudySessions([]);
        setTasks([]);
        setMoodLogs([]);
        setScheduleEvents([]);
        setGoals([]);
        setJournalNotes([]);
        setBooks([]);
      }
    });
    return unsub;
  }, [loadAllUserData, applyLocalSnapshotToState]);

  // Gentle water & revision reminders
  useEffect(() => {
    if (!profile || !profile.onboarded) return;
    if (!profile.waterReminderEnabled) return;
    const ms = Math.max(15, profile.waterReminderIntervalMinutes || 60) * 60 * 1000;
    const id = setInterval(() => {
      setReminderBanner('Hydration check: take a sip of water and rest your eyes for 20 seconds.');
    }, ms);
    return () => clearInterval(id);
  }, [profile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const startLocalMode = useCallback(() => {
    const existing = loadLocalWorkspace();
    if (existing) {
      setIsLocalMode(true);
      applyLocalSnapshotToState();
      return;
    }
    const freshProfile = createInitialLocalProfile(theme);
    const snap = {
      active: true,
      profile: freshProfile,
      habits: [],
      dailyRecords: {},
      subjects: [],
      syllabusTopics: [],
      studySessions: [],
      tasks: [],
      moodLogs: [],
      scheduleEvents: [],
      goals: [],
      journalNotes: [],
      books: [],
    };
    saveLocalWorkspace(snap);
    setIsLocalMode(true);
    setProfile(freshProfile);
  }, [theme, applyLocalSnapshotToState]);

  const exitLocalMode = useCallback(() => {
    clearLocalWorkspace();
    setIsLocalMode(false);
    setProfile(null);
    setHabits([]);
    setDailyRecords({});
    setSubjects([]);
    setSyllabusTopics([]);
    setStudySessions([]);
    setTasks([]);
    setMoodLogs([]);
    setScheduleEvents([]);
    setGoals([]);
    setJournalNotes([]);
    setBooks([]);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      if (profile) {
        const updated = { ...profile, themePreference: next };
        setProfile(updated);
        if (user) {
          void createOrUpdateUserProfile(user.uid, updated, false);
        }
      }
      return next;
    });
  }, [user, profile]);

  const updateProfileSettings = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!profile) return;
      const updated = { ...profile, ...patch };
      setProfile(updated);
      if (user) {
        await createOrUpdateUserProfile(user.uid, updated, false);
      }
    },
    [user, profile]
  );

  const completeOnboarding = useCallback(
    async (params: {
      displayName: string;
      gradeLevel: string;
      dailyStudyTargetMinutes: number;
      selectedHabits: OnboardingHabitInput[];
      selectedSubjects: Array<{ name: string; color: string; dailyTargetMinutes: number }>;
      includeDemoHistory: boolean;
    }) => {
      if (!profile) return;
      const updated: UserProfile = {
        ...profile,
        displayName: params.displayName.trim() || 'Student',
        gradeLevel: params.gradeLevel,
        dailyStudyTargetMinutes: params.dailyStudyTargetMinutes,
        onboarded: true,
        demoSeeded: params.includeDemoHistory,
      };

      if (user) {
        await createOrUpdateUserProfile(user.uid, updated, false);
        await provisionDefaultStructureAndDemo(user.uid, {
          selectedHabits: params.selectedHabits,
          selectedSubjects: params.selectedSubjects,
          includeDemoHistory: params.includeDemoHistory,
        });
        await loadAllUserData(user.uid, updated.displayName);
      } else if (isLocalMode) {
        const built = buildOnboardingLocalData({
          ownerId: 'local_user',
          selectedHabits: params.selectedHabits,
          selectedSubjects: params.selectedSubjects,
          includeDemoHistory: params.includeDemoHistory,
        });
        setProfile(updated);
        setHabits(built.habits);
        setDailyRecords(built.dailyRecords);
        setSubjects(built.subjects);
        setSyllabusTopics(built.syllabusTopics);
        setStudySessions(built.studySessions);
        setTasks(built.tasks);
        setMoodLogs(built.moodLogs);
        setScheduleEvents(built.scheduleEvents);
        setGoals(built.goals);
        setJournalNotes(built.journalNotes);
        setBooks(built.books);
        setTimer((prev) => ({
          ...prev,
          subjectId: built.subjects[0]?.id || '',
        }));
      }
    },
    [user, isLocalMode, profile, loadAllUserData]
  );

  // Timer actions
  const startTimer = useCallback(
    (subjectId?: string, topics?: string) => {
      const targetSubject = subjectId || timer.subjectId || subjects[0]?.id || '';
      setNowMs(Date.now());
      setTimer((prev) => ({
        ...prev,
        subjectId: targetSubject,
        topicsCovered: topics !== undefined ? topics : prev.topicsCovered,
        status: 'running',
        elapsedSeconds: prev.status === 'idle' ? 0 : prev.elapsedSeconds,
        lastTickMs: Date.now(),
        startedAtIso: prev.startedAtIso || new Date().toISOString(),
      }));
    },
    [timer.subjectId, subjects]
  );

  const pauseTimer = useCallback(() => {
    const now = Date.now();
    setTimer((prev) => {
      if (prev.status !== 'running') return prev;
      const delta = prev.lastTickMs ? Math.max(0, Math.floor((now - prev.lastTickMs) / 1000)) : 0;
      return {
        ...prev,
        status: 'paused',
        elapsedSeconds: prev.elapsedSeconds + delta,
        lastTickMs: null,
      };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer((prev) => ({
      ...prev,
      status: 'running',
      lastTickMs: now,
    }));
  }, []);

  const discardTimer = useCallback(() => {
    setTimer((prev) => ({
      ...DEFAULT_TIMER,
      mode: prev.mode,
      subjectId: prev.subjectId || subjects[0]?.id || '',
    }));
  }, [subjects]);

  const stopAndSaveTimer = useCallback(
    async (notes = '') => {
      if (!activeOwnerId) return;
      const now = Date.now();
      const totalSec =
        timer.status === 'running' && timer.lastTickMs
          ? timer.elapsedSeconds + Math.max(0, Math.floor((now - timer.lastTickMs) / 1000))
          : timer.elapsedSeconds;

      if (totalSec >= 5 && (timer.mode === 'stopwatch' || timer.pomodoroPhase === 'work')) {
        const sub = subjects.find((s) => s.id === timer.subjectId) || subjects[0];
        if (sub) {
          const session: StudySession = {
            id: makeId('ses'),
            ownerId: activeOwnerId,
            dateKey: formatLocalDate(new Date()),
            subjectId: sub.id,
            subjectName: sub.name,
            durationSeconds: totalSec,
            topicsCovered: timer.topicsCovered || `${sub.name} Focus Session`,
            notes,
            sessionType: timer.mode,
            startedAt: timer.startedAtIso || new Date().toISOString(),
          };
          setStudySessions((prev) => [session, ...prev]);
          if (user) {
            await createStudySession(user.uid, session);
          }
        }
      }
      setTimer((prev) => ({
        ...DEFAULT_TIMER,
        mode: prev.mode,
        subjectId: prev.subjectId || subjects[0]?.id || '',
      }));
    },
    [activeOwnerId, user, timer, subjects]
  );

  const setTimerMode = useCallback((mode: 'stopwatch' | 'pomodoro') => {
    setTimer((prev) => ({
      ...prev,
      mode,
      pomodoroPhase: 'work',
      elapsedSeconds: 0,
      status: 'idle',
      lastTickMs: null,
    }));
  }, []);

  const setTimerSubject = useCallback((subjectId: string) => {
    setTimer((prev) => ({ ...prev, subjectId }));
  }, []);

  const setTimerTopics = useCallback((topicsCovered: string) => {
    setTimer((prev) => ({ ...prev, topicsCovered }));
  }, []);

  const switchPomodoroPhase = useCallback((phase: 'work' | 'break' | 'long_break') => {
    setTimer((prev) => ({
      ...prev,
      pomodoroPhase: phase,
      elapsedSeconds: 0,
      status: 'idle',
      lastTickMs: null,
    }));
  }, []);

  // Habits & Daily Records
  const setHabitStatus = useCallback(
    async (dateKey: string, habitId: string, status: HabitStatus) => {
      if (!activeOwnerId) return;
      const existingRec = dailyRecordsRef.current[dateKey];
      const base = existingRec
        ? { ...existingRec }
        : createEmptyDailyRecord(activeOwnerId, dateKey);

      const completed = base.completedHabitIds.filter((id) => id !== habitId);
      const partial = base.partialHabitIds.filter((id) => id !== habitId);
      const missed = base.missedHabitIds.filter((id) => id !== habitId);

      if (status === 'completed') completed.push(habitId);
      if (status === 'partial') partial.push(habitId);
      if (status === 'missed') missed.push(habitId);

      const nextRec: DailyRecord = {
        ...base,
        completedHabitIds: completed,
        partialHabitIds: partial,
        missedHabitIds: missed,
      };
      setDailyRecords((prev) => ({ ...prev, [dateKey]: nextRec }));
      if (user) {
        await upsertDailyRecord(user.uid, nextRec, Boolean(existingRec));
      }
    },
    [activeOwnerId, user]
  );

  const updateDailyWellbeing = useCallback(
    async (dateKey: string, patch: Partial<DailyRecord>) => {
      if (!activeOwnerId) return;
      const existingRec = dailyRecordsRef.current[dateKey];
      const base = existingRec
        ? { ...existingRec }
        : createEmptyDailyRecord(activeOwnerId, dateKey);
      const nextRec: DailyRecord = { ...base, ...patch, dateKey, ownerId: activeOwnerId };
      setDailyRecords((prev) => ({ ...prev, [dateKey]: nextRec }));
      if (user) {
        await upsertDailyRecord(user.uid, nextRec, Boolean(existingRec));
      }
    },
    [activeOwnerId, user]
  );

  const addHabit = useCallback(
    async (input: Omit<Habit, 'id' | 'ownerId' | 'sortOrder'>) => {
      if (!activeOwnerId) return;
      const habit: Habit = {
        ...input,
        id: makeId('hab'),
        ownerId: activeOwnerId,
        sortOrder: habits.length,
      };
      setHabits((prev) => [...prev, habit]);
      if (user) {
        await saveHabit(user.uid, habit, true);
      }
    },
    [activeOwnerId, user, habits.length]
  );

  const editHabit = useCallback(
    async (habit: Habit) => {
      if (!activeOwnerId) return;
      setHabits((prev) => prev.map((h) => (h.id === habit.id ? habit : h)));
      if (user) {
        await saveHabit(user.uid, habit, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (!activeOwnerId) return;
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      if (user) {
        await removeHabit(user.uid, habitId);
      }
    },
    [activeOwnerId, user]
  );

  // Study CRUD
  const addSubject = useCallback(
    async (sub: Omit<Subject, 'id' | 'ownerId' | 'sortOrder'>) => {
      if (!activeOwnerId) return;
      const created: Subject = {
        ...sub,
        id: makeId('sub'),
        ownerId: activeOwnerId,
        sortOrder: subjects.length,
      };
      setSubjects((prev) => [...prev, created]);
      if (user) {
        await saveSubject(user.uid, created, true);
      }
    },
    [activeOwnerId, user, subjects.length]
  );

  const editSubject = useCallback(
    async (sub: Subject) => {
      if (!activeOwnerId) return;
      setSubjects((prev) => prev.map((s) => (s.id === sub.id ? sub : s)));
      if (user) {
        await saveSubject(user.uid, sub, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteSubject = useCallback(
    async (subjectId: string) => {
      if (!activeOwnerId) return;
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      if (user) {
        await removeSubject(user.uid, subjectId);
      }
    },
    [activeOwnerId, user]
  );

  const addSyllabusTopic = useCallback(
    async (topic: Omit<SyllabusTopic, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: SyllabusTopic = { ...topic, id: makeId('top'), ownerId: activeOwnerId };
      setSyllabusTopics((prev) => [...prev, created]);
      if (user) {
        await saveSyllabusTopic(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editSyllabusTopic = useCallback(
    async (topic: SyllabusTopic) => {
      if (!activeOwnerId) return;
      setSyllabusTopics((prev) => prev.map((t) => (t.id === topic.id ? topic : t)));
      if (user) {
        await saveSyllabusTopic(user.uid, topic, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteSyllabusTopic = useCallback(
    async (topicId: string) => {
      if (!activeOwnerId) return;
      setSyllabusTopics((prev) => prev.filter((t) => t.id !== topicId));
      if (user) {
        await removeSyllabusTopic(user.uid, topicId);
      }
    },
    [activeOwnerId, user]
  );

  const logStudySession = useCallback(
    async (input: {
      dateKey: string;
      subjectId: string;
      subjectName: string;
      durationSeconds: number;
      topicsCovered: string;
      notes: string;
      sessionType: SessionType;
    }) => {
      if (!activeOwnerId) return;
      const session: StudySession = {
        ...input,
        id: makeId('ses'),
        ownerId: activeOwnerId,
        startedAt: `${input.dateKey}T${new Date().toTimeString().slice(0, 8)}`,
      };
      setStudySessions((prev) => [session, ...prev]);
      if (user) {
        await createStudySession(user.uid, session);
      }
    },
    [activeOwnerId, user]
  );

  const deleteStudySession = useCallback(
    async (sessionId: string) => {
      if (!activeOwnerId) return;
      setStudySessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (user) {
        await removeStudySession(user.uid, sessionId);
      }
    },
    [activeOwnerId, user]
  );

  // Tasks
  const addTask = useCallback(
    async (input: Omit<TaskItem, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: TaskItem = { ...input, id: makeId('task'), ownerId: activeOwnerId };
      setTasks((prev) => [created, ...prev]);
      if (user) {
        await saveTaskItem(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editTask = useCallback(
    async (task: TaskItem) => {
      if (!activeOwnerId) return;
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      if (user) {
        await saveTaskItem(user.uid, task, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!activeOwnerId) return;
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (user) {
        await removeTaskItem(user.uid, taskId);
      }
    },
    [activeOwnerId, user]
  );

  // Moods
  const addMoodLog = useCallback(
    async (entry: { dateKey: string; mood: MoodOption; note: string; timeStr?: string }) => {
      if (!activeOwnerId) return;
      const timeStr = entry.timeStr || new Date().toTimeString().slice(0, 5);
      const created: MoodLog = {
        id: makeId('mood'),
        ownerId: activeOwnerId,
        dateKey: entry.dateKey,
        timeStr,
        mood: entry.mood,
        note: entry.note,
      };
      setMoodLogs((prev) => [...prev, created]);
      if (user) {
        await createMoodLog(user.uid, created);
      }
    },
    [activeOwnerId, user]
  );

  const deleteMoodLog = useCallback(
    async (logId: string) => {
      if (!activeOwnerId) return;
      setMoodLogs((prev) => prev.filter((m) => m.id !== logId));
      if (user) {
        await removeMoodLog(user.uid, logId);
      }
    },
    [activeOwnerId, user]
  );

  // Schedule
  const addScheduleEvent = useCallback(
    async (evt: Omit<ScheduleEvent, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: ScheduleEvent = { ...evt, id: makeId('evt'), ownerId: activeOwnerId };
      setScheduleEvents((prev) => [...prev, created]);
      if (user) {
        await saveScheduleEvent(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editScheduleEvent = useCallback(
    async (evt: ScheduleEvent) => {
      if (!activeOwnerId) return;
      setScheduleEvents((prev) => prev.map((e) => (e.id === evt.id ? evt : e)));
      if (user) {
        await saveScheduleEvent(user.uid, evt, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteScheduleEvent = useCallback(
    async (eventId: string) => {
      if (!activeOwnerId) return;
      setScheduleEvents((prev) => prev.filter((e) => e.id !== eventId));
      if (user) {
        await removeScheduleEvent(user.uid, eventId);
      }
    },
    [activeOwnerId, user]
  );

  // Goals
  const addGoal = useCallback(
    async (goal: Omit<Goal, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: Goal = { ...goal, id: makeId('goal'), ownerId: activeOwnerId };
      setGoals((prev) => [created, ...prev]);
      if (user) {
        await saveGoal(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editGoal = useCallback(
    async (goal: Goal) => {
      if (!activeOwnerId) return;
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
      if (user) {
        await saveGoal(user.uid, goal, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!activeOwnerId) return;
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      if (user) {
        await removeGoal(user.uid, goalId);
      }
    },
    [activeOwnerId, user]
  );

  // Journal & Books
  const addJournalNote = useCallback(
    async (entry: Omit<JournalNote, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: JournalNote = { ...entry, id: makeId('note'), ownerId: activeOwnerId };
      setJournalNotes((prev) => [created, ...prev]);
      if (user) {
        await saveJournalNote(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editJournalNote = useCallback(
    async (entry: JournalNote) => {
      if (!activeOwnerId) return;
      setJournalNotes((prev) => prev.map((n) => (n.id === entry.id ? entry : n)));
      if (user) {
        await saveJournalNote(user.uid, entry, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteJournalNote = useCallback(
    async (id: string) => {
      if (!activeOwnerId) return;
      setJournalNotes((prev) => prev.filter((n) => n.id !== id));
      if (user) {
        await removeJournalNote(user.uid, id);
      }
    },
    [activeOwnerId, user]
  );

  const addBook = useCallback(
    async (book: Omit<BookEntry, 'id' | 'ownerId'>) => {
      if (!activeOwnerId) return;
      const created: BookEntry = { ...book, id: makeId('book'), ownerId: activeOwnerId };
      setBooks((prev) => [created, ...prev]);
      if (user) {
        await saveBookEntry(user.uid, created, true);
      }
    },
    [activeOwnerId, user]
  );

  const editBook = useCallback(
    async (book: BookEntry) => {
      if (!activeOwnerId) return;
      setBooks((prev) => prev.map((b) => (b.id === book.id ? book : b)));
      if (user) {
        await saveBookEntry(user.uid, book, false);
      }
    },
    [activeOwnerId, user]
  );

  const deleteBook = useCallback(
    async (id: string) => {
      if (!activeOwnerId) return;
      setBooks((prev) => prev.filter((b) => b.id !== id));
      if (user) {
        await removeBookEntry(user.uid, id);
      }
    },
    [activeOwnerId, user]
  );

  const reloadAllData = useCallback(async () => {
    if (user) {
      await loadAllUserData(user.uid, user.displayName || 'Student');
    } else if (isLocalMode) {
      applyLocalSnapshotToState();
    }
  }, [user, isLocalMode, loadAllUserData, applyLocalSnapshotToState]);

  const restoreFromBackup = useCallback(
    async (jsonObj: Record<string, unknown>) => {
      if (user) {
        const count = await restoreUserBackup(user.uid, {
          habits: Array.isArray(jsonObj.habits) ? (jsonObj.habits as Habit[]) : undefined,
          subjects: Array.isArray(jsonObj.subjects) ? (jsonObj.subjects as Subject[]) : undefined,
          dailyRecords: Array.isArray(jsonObj.dailyRecords)
            ? (jsonObj.dailyRecords as DailyRecord[])
            : undefined,
          tasks: Array.isArray(jsonObj.tasks) ? (jsonObj.tasks as TaskItem[]) : undefined,
          goals: Array.isArray(jsonObj.goals) ? (jsonObj.goals as Goal[]) : undefined,
          books: Array.isArray(jsonObj.books) ? (jsonObj.books as BookEntry[]) : undefined,
          journalNotes: Array.isArray(jsonObj.journalNotes)
            ? (jsonObj.journalNotes as JournalNote[])
            : undefined,
          scheduleEvents: Array.isArray(jsonObj.scheduleEvents)
            ? (jsonObj.scheduleEvents as ScheduleEvent[])
            : undefined,
        });
        await reloadAllData();
        return count;
      }

      if (isLocalMode) {
        let count = 0;
        if (Array.isArray(jsonObj.habits)) {
          setHabits(jsonObj.habits as Habit[]);
          count += jsonObj.habits.length;
        }
        if (Array.isArray(jsonObj.subjects)) {
          setSubjects(jsonObj.subjects as Subject[]);
          count += jsonObj.subjects.length;
        }
        if (Array.isArray(jsonObj.dailyRecords)) {
          const map: Record<string, DailyRecord> = {};
          (jsonObj.dailyRecords as DailyRecord[]).forEach((r) => {
            if (r?.dateKey) map[r.dateKey] = r;
          });
          setDailyRecords(map);
          count += jsonObj.dailyRecords.length;
        }
        if (Array.isArray(jsonObj.tasks)) {
          setTasks(jsonObj.tasks as TaskItem[]);
          count += jsonObj.tasks.length;
        }
        if (Array.isArray(jsonObj.goals)) {
          setGoals(jsonObj.goals as Goal[]);
          count += jsonObj.goals.length;
        }
        if (Array.isArray(jsonObj.books)) {
          setBooks(jsonObj.books as BookEntry[]);
          count += jsonObj.books.length;
        }
        if (Array.isArray(jsonObj.journalNotes)) {
          setJournalNotes(jsonObj.journalNotes as JournalNote[]);
          count += jsonObj.journalNotes.length;
        }
        if (Array.isArray(jsonObj.scheduleEvents)) {
          setScheduleEvents(jsonObj.scheduleEvents as ScheduleEvent[]);
          count += jsonObj.scheduleEvents.length;
        }
        return count;
      }

      return 0;
    },
    [user, isLocalMode, reloadAllData]
  );

  const value: StudentOsContextValue = {
    authReady,
    user,
    isLocalMode,
    authError,
    signingIn,
    loadingData,
    isOnline,
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    selectedDate,
    setSelectedDate,
    todayKey,
    focusMode,
    setFocusMode,
    reminderBanner,
    dismissReminder: () => setReminderBanner(null),
    signInWithGoogle,
    signOutUser,
    startLocalMode,
    exitLocalMode,
    profile,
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
    completeOnboarding,
    updateProfileSettings,
    timer,
    currentTimerSeconds,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopAndSaveTimer,
    discardTimer,
    setTimerMode,
    setTimerSubject,
    setTimerTopics,
    switchPomodoroPhase,
    setHabitStatus,
    addHabit,
    editHabit,
    deleteHabit,
    updateDailyWellbeing,
    addSubject,
    editSubject,
    deleteSubject,
    addSyllabusTopic,
    editSyllabusTopic,
    deleteSyllabusTopic,
    logStudySession,
    deleteStudySession,
    addTask,
    editTask,
    deleteTask,
    addMoodLog,
    deleteMoodLog,
    addScheduleEvent,
    editScheduleEvent,
    deleteScheduleEvent,
    addGoal,
    editGoal,
    deleteGoal,
    addJournalNote,
    editJournalNote,
    deleteJournalNote,
    addBook,
    editBook,
    deleteBook,
    restoreFromBackup,
    reloadAllData,
  };

  return <StudentOsContext.Provider value={value}>{children}</StudentOsContext.Provider>;
};

export function useStudentOs(): StudentOsContextValue {
  const ctx = useContext(StudentOsContext);
  if (!ctx) throw new Error('useStudentOs must be used within StudentOsProvider');
  return ctx;
}
