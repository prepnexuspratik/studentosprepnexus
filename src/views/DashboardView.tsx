import React, { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  Check,
  Droplets,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { StudyTimerCard } from '../components/StudyTimerCard';
import { useStudentOs } from '../context/StudentOsContext';
import {
  ALL_MOODS,
  HabitStatus,
  MOOD_META,
  MoodOption,
  MOTIVATIONAL_MESSAGES,
} from '../types/studentOs';
import {
  daysBetween,
  formatDurationHM,
  formatDurationHMS,
  formatMinutesHM,
  formatReadableDate,
  getGreeting,
  parseLocalDate,
} from '../utils/dateUtils';

export const DashboardView: React.FC = () => {
  const {
    profile,
    selectedDate,
    todayKey,
    habits,
    dailyRecords,
    studySessions,
    tasks,
    moodLogs,
    scheduleEvents,
    syllabusTopics,
    setHabitStatus,
    updateDailyWellbeing,
    addMoodLog,
    setActiveTab,
    timer,
    currentTimerSeconds,
  } = useStudentOs();

  const [clockNow, setClockNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setClockNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const dayOfWeek = parseLocalDate(selectedDate).getDay();
  const scheduledHabits = useMemo(
    () =>
      habits.filter((h) => {
        if (h.archived) return false;
        if (h.frequency === 'daily') return true;
        if (h.frequency === 'weekly') return h.selectedDays.includes(dayOfWeek) || dayOfWeek === 0;
        return h.selectedDays.includes(dayOfWeek);
      }),
    [habits, dayOfWeek]
  );

  const record = dailyRecords[selectedDate];
  const daySessions = useMemo(
    () => studySessions.filter((s) => s.dateKey === selectedDate),
    [studySessions, selectedDate]
  );

  const loggedStudySeconds = daySessions.reduce((sum, s) => sum + s.durationSeconds, 0);
  const liveBonusSeconds =
    selectedDate === todayKey &&
    (timer.mode === 'stopwatch' || timer.pomodoroPhase === 'work') &&
    timer.status !== 'idle'
      ? currentTimerSeconds
      : 0;
  const totalStudySeconds = loggedStudySeconds + liveBonusSeconds;

  const targetSeconds = (profile?.dailyStudyTargetMinutes || 180) * 60;
  const studyPct = Math.min(100, Math.round((totalStudySeconds / Math.max(1, targetSeconds)) * 100));

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dateKey === selectedDate),
    [tasks, selectedDate]
  );
  const completedTasks = dayTasks.filter((t) => t.status === 'completed').length;
  const taskPct = dayTasks.length > 0 ? Math.round((completedTasks / dayTasks.length) * 100) : 0;

  const completedHabitsCount = scheduledHabits.filter((h) =>
    record?.completedHabitIds.includes(h.id)
  ).length;
  const habitPct =
    scheduledHabits.length > 0
      ? Math.round((completedHabitsCount / scheduledHabits.length) * 100)
      : 0;

  // Productive time: study time + physical activity + task estimate of completed tasks (non-overlapping estimate)
  const taskFocusMinutes = dayTasks
    .filter((t) => t.status === 'completed')
    .reduce((sum, t) => sum + Math.min(45, t.estimatedMinutes || 15), 0);
  const productiveMinutes =
    Math.round(totalStudySeconds / 60) +
    (record?.physicalActivityMinutes || 0) +
    Math.round(taskFocusMinutes * 0.5);

  const dayMoods = useMemo(
    () => moodLogs.filter((m) => m.dateKey === selectedDate),
    [moodLogs, selectedDate]
  );
  const latestMood = dayMoods.length > 0 ? dayMoods[dayMoods.length - 1] : null;

  const upcomingExams = useMemo(
    () =>
      scheduleEvents
        .filter((e) => e.category === 'exam' && e.dateKey && e.dateKey >= todayKey)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
        .slice(0, 3),
    [scheduleEvents, todayKey]
  );

  const revisionTopics = useMemo(
    () => syllabusTopics.filter((t) => t.needsRevision || t.isDifficult).slice(0, 4),
    [syllabusTopics]
  );

  const motivationIndex =
    parseLocalDate(selectedDate).getDate() % MOTIVATIONAL_MESSAGES.length;
  const dailyMessage = MOTIVATIONAL_MESSAGES[motivationIndex];

  const getStatusForHabit = (habitId: string): HabitStatus => {
    if (record?.completedHabitIds.includes(habitId)) return 'completed';
    if (record?.partialHabitIds.includes(habitId)) return 'partial';
    if (record?.missedHabitIds.includes(habitId)) return 'missed';
    return 'unlogged';
  };

  const cycleHabitStatus = (habitId: string) => {
    const cur = getStatusForHabit(habitId);
    const next: HabitStatus =
      cur === 'unlogged'
        ? 'completed'
        : cur === 'completed'
          ? 'partial'
          : cur === 'partial'
            ? 'missed'
            : 'unlogged';
    void setHabitStatus(selectedDate, habitId, next);
  };

  const handleQuickMood = (mood: MoodOption) => {
    void addMoodLog({ dateKey: selectedDate, mood, note: '' });
  };

  const waterGlasses = record?.waterGlasses || 0;
  const waterTarget = profile?.waterTargetGlasses || 8;

  return (
    <div className="space-y-6">
      {/* Greeting + Live Digital Clock + Motivation */}
      <section className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {formatReadableDate(selectedDate)}
            {selectedDate !== todayKey ? ' · Viewing historical date' : ''}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            {getGreeting(clockNow.getHours())}, {profile?.displayName || 'Student'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            “{dailyMessage}”
          </p>
        </div>

        <div className="flex flex-col sm:items-end justify-center shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-[#E6E0D4] dark:border-slate-800">
          <div className="font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-[#0F172A] dark:text-[#FACC15]">
            {clockNow.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            })}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {profile?.gradeLevel || 'Student'} · Target {formatMinutesHM(profile?.dailyStudyTargetMinutes || 180)}
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Study Time Today</div>
          <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {formatDurationHMS(totalStudySeconds)}
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#EAB308] rounded-full transition-all"
              style={{ width: `${studyPct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {studyPct}% of {formatMinutesHM(profile?.dailyStudyTargetMinutes || 180)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Productive Time</div>
          <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {formatMinutesHM(productiveMinutes)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Study, movement & tasks
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Habits Completed</div>
          <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {completedHabitsCount} / {scheduledHabits.length}
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${habitPct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {habitPct}% consistency
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Task Completion</div>
          <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
            {taskPct}%
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F172A] dark:bg-slate-300 rounded-full transition-all"
              style={{ width: `${taskPct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {completedTasks} / {dayTasks.length} tasks
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Current Mood</div>
          <div className="text-xl font-display font-bold">
            {latestMood ? latestMood.mood : 'Unlogged'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {latestMood ? `Logged at ${latestMood.timeStr}` : 'Tap below to check in'}
          </div>
        </div>
      </section>

      {/* Main Split: Study Timer + Daily Progress & Mood Check-In */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          <StudyTimerCard />

          {/* Quick Mood Check-in */}
          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Quick Mood Check-in</h2>
              <button
                type="button"
                onClick={() => setActiveTab('mood')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline whitespace-nowrap"
              >
                Open Mood & Sleep
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {ALL_MOODS.map((m) => {
                const active = latestMood?.mood === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleQuickMood(m)}
                    className={`px-2 py-2 rounded-lg border text-xs font-medium transition-colors truncate ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-[#FACC15] dark:bg-[#FACC15] dark:text-[#0F172A]'
                        : 'border-[#E6E0D4] dark:border-slate-800 hover:bg-[#FAF8F3] dark:hover:bg-slate-800'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
            {latestMood && (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {MOOD_META[latestMood.mood].supportiveMessage}
              </p>
            )}
          </div>

          {/* Hydration & Reminders & Exam Countdown */}
          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h2 className="font-display font-semibold text-base">Water & Daily Essentials</h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {waterGlasses} / {waterTarget} glasses
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void updateDailyWellbeing(selectedDate, {
                    waterGlasses: Math.max(0, waterGlasses - 1),
                  })
                }
                className="p-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Decrease water glasses"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.round((waterGlasses / waterTarget) * 100))}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  void updateDailyWellbeing(selectedDate, {
                    waterGlasses: Math.min(30, waterGlasses + 1),
                  })
                }
                className="p-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Add water glass"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {upcomingExams.length > 0 && (
              <div className="pt-3 border-t border-[#E6E0D4] dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <AlarmClock className="w-3.5 h-3.5 text-[#CA8A04] dark:text-[#FACC15]" />
                  <span>Exam Countdown</span>
                </div>
                {upcomingExams.map((ex) => {
                  const diff = daysBetween(todayKey, ex.dateKey);
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between text-xs py-1"
                    >
                      <span className="truncate pr-2">{ex.title}</span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                        {diff === 0 ? 'Today' : `${diff}d left`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {profile?.revisionReminderEnabled && revisionTopics.length > 0 && (
              <div className="pt-3 border-t border-[#E6E0D4] dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#CA8A04] dark:text-[#FACC15]" />
                    Topics Marked for Revision
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('study')}
                    className="text-slate-500 hover:underline"
                  >
                    View all
                  </button>
                </div>
                {revisionTopics.map((t) => (
                  <div key={t.id} className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    • {t.topicName} ({t.chapterName})
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Today's Habits + Today's Tasks + Sessions */}
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Habits Checklist */}
          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-semibold text-lg">Today’s Habit Checklist</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any habit to cycle: Done · Partial · Missed · Clear
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('monthly')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E6E0D4] dark:border-slate-700 hover:bg-[#FAF8F3] dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Monthly Grid
              </button>
            </div>

            {scheduledHabits.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No habits scheduled for this day. Add habits in the Habits tab.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {scheduledHabits.map((h) => {
                  const st = getStatusForHabit(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => cycleHabitStatus(h.id)}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                        st === 'completed'
                          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                          : st === 'partial'
                            ? 'border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30'
                            : st === 'missed'
                              ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 text-slate-500'
                              : 'border-[#E6E0D4] dark:border-slate-800 hover:bg-[#FAF8F3] dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{h.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {h.category}
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                          st === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : st === 'partial'
                              ? 'bg-amber-500 text-white'
                              : st === 'missed'
                                ? 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                : 'border border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {st === 'completed' && <Check className="w-3.5 h-3.5" />}
                        {st === 'partial' && <Minus className="w-3.5 h-3.5" />}
                        {st === 'missed' && <X className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Progress Overview: Tasks + Sessions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-base">Today’s Commitments</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
                >
                  Manage
                </button>
              </div>
              {dayTasks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                  No tasks added for this date yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
                  {dayTasks.slice(0, 5).map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div
                          className={`text-sm truncate ${
                            t.status === 'completed' ? 'line-through text-slate-400' : 'font-medium'
                          }`}
                        >
                          {t.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.priority} priority · {t.estimatedMinutes}m
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {t.status === 'completed'
                          ? 'Done'
                          : t.status === 'partial'
                            ? 'Partial'
                            : t.status === 'not_completed'
                              ? 'Unfinished'
                              : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-base">Study Sessions Today</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('study')}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
                >
                  Log / View
                </button>
              </div>
              {daySessions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                  Start the timer or log a study session to see your breakdown here.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
                  {daySessions.slice(0, 5).map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{s.subjectName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {s.topicsCovered || 'Focused session'}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                        {formatDurationHM(s.durationSeconds)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
