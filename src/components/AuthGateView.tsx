import React, { useState } from 'react';
import { BookOpen, Check, Compass, Layers, Moon, Plus, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { OnboardingHabitInput, useStudentOs } from '../context/StudentOsContext';
import {
  DEFAULT_HABIT_TEMPLATES,
  DEFAULT_SUBJECT_TEMPLATES,
  GRADE_LEVELS,
  HABIT_CATEGORIES,
  HabitFrequency,
} from '../types/studentOs';
import { WEEKDAY_NAMES_SHORT } from '../utils/dateUtils';

export const AuthGateView: React.FC = () => {
  const { signInWithGoogle, startLocalMode, signingIn, authError, theme, toggleTheme } =
    useStudentOs();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#090E1A] text-[#0F172A] dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#E5E0D5] dark:border-slate-800/80">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <img
            src="/src/assets/images/student_os_emblem_1797333419030.jpg"
            alt="STUDENT OS emblem"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-[#E5E0D5] dark:border-slate-700"
          />
          <span className="font-display font-bold text-lg tracking-tight">STUDENT OS</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
          <a href="#features" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
            Habits & Notebook
          </a>
          <a href="#study" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
            Study Timer
          </a>
          <a href="#wellbeing" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
            Mood & Routine
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2.5 rounded-lg border border-[#E5E0D5] dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FACC15]" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
          <button
            type="button"
            onClick={startLocalMode}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Start Now
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs font-mono tracking-wider text-slate-500 dark:text-slate-400">
            Open Source (MIT) · Class 6 to College · Instant Local or Cloud Sync
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-balance">
            Study Smart. Build Habits. Understand Yourself. Improve Daily.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            Set your own habits from scratch or start with a structured template. Track daily
            study hours, monthly 1–31 notebook habits, commitments, mood, and sleep—immediately in
            your browser or synced privately with Google.
          </p>

          {authError && (
            <div className="p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={startLocalMode}
              className="px-6 py-3 rounded-lg font-semibold text-sm bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Set My Habits & Start (No Sign-In)
            </button>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="px-5 py-3 rounded-lg font-medium text-sm border border-[#E5E0D5] dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {signingIn ? 'Connecting...' : 'Sign in with Google'}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Open local mode stores data privately in your browser; Google Sign-In syncs across devices.
          </p>

          <div id="features" className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#E5E0D5] dark:border-slate-800">
            <div id="study" className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="w-4 h-4 text-[#CA8A04] dark:text-[#FACC15]" />
                <span>Study & Syllabus</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Subject timer, Pomodoro, chapters, and revision flags.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Layers className="w-4 h-4 text-[#CA8A04] dark:text-[#FACC15]" />
                <span>1–31 Habit Grid</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paper-style monthly tracker paired with study and mood graphs.
              </p>
            </div>
            <div id="wellbeing" className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#CA8A04] dark:text-[#FACC15]" />
                <span>Balanced Growth</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sleep, breaks, reflections, and CSV/PDF reports.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-[#E5E0D5] dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col">
            {!imgError ? (
              <img
                src="/src/assets/images/student_study_desk_1797333419177.jpg"
                alt="Minimalist wooden study desk with habit notebook and textbooks"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-72 lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-72 lg:h-full bg-gradient-to-br from-[#0F172A] to-[#1E293B] flex flex-col items-center justify-center p-8 text-white">
                <Compass className="w-12 h-12 text-[#FACC15] mb-3" />
                <p className="font-display font-semibold text-lg">STUDENT OS</p>
                <p className="text-xs text-slate-300 mt-1">Your Personal Growth Dashboard</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export const OnboardingWizard: React.FC = () => {
  const { user, profile, completeOnboarding } = useStudentOs();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || 'Student'
  );
  const [gradeLevel, setGradeLevel] = useState(profile?.gradeLevel || 'Class 10');
  const [dailyTargetHours, setDailyTargetHours] = useState(3);

  // Habits list starts empty or user can load presets — complete freedom from beginning!
  const [habitList, setHabitList] = useState<OnboardingHabitInput[]>(() =>
    DEFAULT_HABIT_TEMPLATES.map((h) => ({
      title: h.title,
      category: h.category,
      frequency: 'daily',
      selectedDays: [0, 1, 2, 3, 4, 5, 6],
    }))
  );
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('Personal');
  const [newHabitFreq, setNewHabitFreq] = useState<HabitFrequency>('daily');
  const [newHabitDays, setNewHabitDays] = useState<number[]>([1, 3, 5]);

  // Subjects
  const [subjectsList, setSubjectsList] = useState<
    Array<{ name: string; color: string; dailyTargetMinutes: number }>
  >(() =>
    DEFAULT_SUBJECT_TEMPLATES.map((s) => ({
      name: s.name,
      color: s.color,
      dailyTargetMinutes: s.dailyTargetMinutes,
    }))
  );
  const [newSubjectName, setNewSubjectName] = useState('');
  const [includeDemoHistory, setIncludeDemoHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAddCustomHabit = () => {
    const trimmed = newHabitTitle.trim();
    if (!trimmed) return;
    if (habitList.some((h) => h.title.toLowerCase() === trimmed.toLowerCase())) return;
    const days =
      newHabitFreq === 'daily'
        ? [0, 1, 2, 3, 4, 5, 6]
        : newHabitFreq === 'weekly'
          ? [newHabitDays[0] ?? 0]
          : newHabitDays.length > 0
            ? newHabitDays
            : [1, 3, 5];
    setHabitList((prev) => [
      {
        title: trimmed.slice(0, 100),
        category: newHabitCategory,
        frequency: newHabitFreq,
        selectedDays: days,
      },
      ...prev,
    ]);
    setNewHabitTitle('');
  };

  const removeOnboardingHabit = (title: string) => {
    setHabitList((prev) => prev.filter((h) => h.title !== title));
  };

  const loadPresetHabits = () => {
    setHabitList(
      DEFAULT_HABIT_TEMPLATES.map((h) => ({
        title: h.title,
        category: h.category,
        frequency: 'daily',
        selectedDays: [0, 1, 2, 3, 4, 5, 6],
      }))
    );
  };

  const handleAddCustomSubject = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    if (subjectsList.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;
    setSubjectsList((prev) => [
      ...prev,
      { name: trimmed.slice(0, 60), color: '#EAB308', dailyTargetMinutes: 45 },
    ]);
    setNewSubjectName('');
  };

  const toggleSubject = (name: string) => {
    const exists = subjectsList.some((s) => s.name === name);
    if (exists) {
      setSubjectsList((prev) => prev.filter((s) => s.name !== name));
    } else {
      const tpl = DEFAULT_SUBJECT_TEMPLATES.find((s) => s.name === name);
      setSubjectsList((prev) => [
        ...prev,
        tpl || { name, color: '#2563EB', dailyTargetMinutes: 30 },
      ]);
    }
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim() || 'Student',
        gradeLevel,
        dailyStudyTargetMinutes: Math.round(dailyTargetHours * 60),
        selectedHabits: habitList,
        selectedSubjects: subjectsList,
        includeDemoHistory,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#090E1A] text-[#0F172A] dark:text-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-2xl w-full bg-white dark:bg-[#111827] border border-[#E5E0D5] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E0D5] dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Setup · Step {step} of 3
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
              Personalize your STUDENT OS
            </h1>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {Math.round((step / 3) * 100)}%
          </span>
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5">Your Name</label>
              <input
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm focus:outline-none focus:ring-2 focus:ring-[#EAB308]"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Class / Academic Level</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm focus:outline-none focus:ring-2 focus:ring-[#EAB308]"
              >
                {GRADE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium">Daily Study Target</label>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {dailyTargetHours} hours / day
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={dailyTargetHours}
                onChange={(e) => setDailyTargetHours(Number(e.target.value))}
                className="w-full accent-[#EAB308]"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Aim for sustainable daily focus with proper sleep and breaks.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Set your habits from the beginning</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Add your own custom habits, remove defaults, or start completely fresh.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHabitList([])}
                  className="px-2.5 py-1 text-xs rounded-md border border-[#E5E0D5] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Start Empty
                </button>
                <button
                  type="button"
                  onClick={loadPresetHabits}
                  className="px-2.5 py-1 text-xs rounded-md border border-[#E5E0D5] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Load Presets
                </button>
              </div>
            </div>

            {/* Inline Custom Habit Builder */}
            <div className="p-3.5 rounded-xl border border-[#E5E0D5] dark:border-slate-800 bg-[#FAF8F3] dark:bg-[#0B1120] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  maxLength={100}
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomHabit();
                    }
                  }}
                  placeholder="Write your own habit (e.g. Solve 10 math problems)"
                  className="sm:col-span-6 px-3 py-2 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-white dark:bg-[#111827] text-xs"
                />
                <select
                  value={newHabitCategory}
                  onChange={(e) => setNewHabitCategory(e.target.value)}
                  className="sm:col-span-3 px-2.5 py-2 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-white dark:bg-[#111827] text-xs"
                >
                  {HABIT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Personal">Personal</option>
                </select>
                <select
                  value={newHabitFreq}
                  onChange={(e) => setNewHabitFreq(e.target.value as HabitFrequency)}
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-white dark:bg-[#111827] text-xs"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddCustomHabit}
                  className="sm:col-span-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold"
                  aria-label="Add custom habit"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {newHabitFreq !== 'daily' && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_NAMES_SHORT.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        newHabitFreq === 'weekly'
                          ? setNewHabitDays([idx])
                          : setNewHabitDays((prev) =>
                              prev.includes(idx)
                                ? prev.filter((x) => x !== idx)
                                : [...prev, idx].sort()
                            )
                      }
                      className={`px-2 py-1 rounded text-[11px] border ${
                        newHabitDays.includes(idx)
                          ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A]'
                          : 'border-[#E5E0D5] dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {habitList.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-[#E5E0D5] dark:border-slate-800 rounded-xl">
                Starting with a blank slate — add your first habit above or click “Load Presets”.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {habitList.map((h) => (
                  <div
                    key={h.title}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#E5E0D5] dark:border-slate-800 bg-[#FAF8F3]/60 dark:bg-slate-800/50 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{h.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {h.category} · {h.frequency}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeOnboardingHabit(h.title)}
                      className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                      aria-label={`Remove ${h.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold">Choose or add your academic subjects</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Each subject gets its own study timer and syllabus tracker.
              </p>

              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  maxLength={60}
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSubject();
                    }
                  }}
                  placeholder="Add custom subject (e.g. Computer Science)"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E5E0D5] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSubject}
                  className="px-3 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold"
                >
                  Add
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                {Array.from(
                  new Set([
                    ...DEFAULT_SUBJECT_TEMPLATES.map((s) => s.name),
                    ...subjectsList.map((s) => s.name),
                  ])
                ).map((name) => {
                  const active = subjectsList.some((s) => s.name === name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleSubject(name)}
                      className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-lg border text-xs text-left transition-colors ${
                        active
                          ? 'border-[#0F172A] dark:border-[#FACC15] bg-[#FAF8F3] dark:bg-slate-800 font-medium'
                          : 'border-[#E5E0D5] dark:border-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className="truncate">{name}</span>
                      {active && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E5E0D5] dark:border-slate-800 bg-[#FAF8F3] dark:bg-[#0B1120] cursor-pointer">
              <input
                type="checkbox"
                checked={includeDemoHistory}
                onChange={(e) => setIncludeDemoHistory(e.target.checked)}
                className="mt-0.5 accent-[#EAB308]"
              />
              <div>
                <div className="text-sm font-medium">
                  Optional: Load 10 days of sample history to preview charts
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Leave unchecked to start completely clean from today, or check to preview sample
                  study sessions, moods, and habit marks.
                </div>
              </div>
            </label>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-[#E5E0D5] dark:border-slate-800">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E5E0D5] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] hover:opacity-90"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinish}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Setting up workspace...' : 'Launch STUDENT OS'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
