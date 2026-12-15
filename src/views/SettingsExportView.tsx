import React, { useRef, useState } from 'react';
import { Cloud, Download, LogOut, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { GRADE_LEVELS } from '../types/studentOs';
import { formatMonthYear, getMonthDateKeys, parseLocalDate } from '../utils/dateUtils';
import {
  exportFullBackupJSON,
  exportFullReportPDF,
  exportMonthlyReportCSV,
  exportStudySessionsCSV,
} from '../utils/exportUtils';

export const SettingsExportView: React.FC = () => {
  const {
    user,
    isLocalMode,
    signingIn,
    authError,
    profile,
    theme,
    toggleTheme,
    updateProfileSettings,
    signInWithGoogle,
    signOutUser,
    exitLocalMode,
    habits,
    subjects,
    syllabusTopics,
    dailyRecords,
    studySessions,
    tasks,
    moodLogs,
    scheduleEvents,
    goals,
    journalNotes,
    books,
    selectedDate,
    restoreFromBackup,
  } = useStudentOs();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [gradeLevel, setGradeLevel] = useState(profile?.gradeLevel || 'Class 10');
  const [dailyTargetMin, setDailyTargetMin] = useState(
    profile?.dailyStudyTargetMinutes || 180
  );
  const [waterTarget, setWaterTarget] = useState(profile?.waterTargetGlasses || 8);
  const [pomoWork, setPomoWork] = useState(profile?.pomodoroWorkMinutes || 25);
  const [pomoBreak, setPomoBreak] = useState(profile?.pomodoroBreakMinutes || 5);
  const [pomoLong, setPomoLong] = useState(profile?.pomodoroLongBreakMinutes || 15);
  const [waterRem, setWaterRem] = useState(profile?.waterReminderEnabled ?? false);
  const [waterInt, setWaterInt] = useState(profile?.waterReminderIntervalMinutes ?? 60);
  const [revRem, setRevRem] = useState(profile?.revisionReminderEnabled ?? true);
  const [dailyTime, setDailyTime] = useState(profile?.dailyReminderTime || '20:00');
  const [savedMsg, setSavedMsg] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      displayName: displayName.trim() || 'Student',
      gradeLevel,
      dailyStudyTargetMinutes: dailyTargetMin,
      waterTargetGlasses: waterTarget,
      pomodoroWorkMinutes: pomoWork,
      pomodoroBreakMinutes: pomoBreak,
      pomodoroLongBreakMinutes: pomoLong,
      waterReminderEnabled: waterRem,
      waterReminderIntervalMinutes: waterInt,
      revisionReminderEnabled: revRem,
      dailyReminderTime: dailyTime,
    });
    setSavedMsg('Preferences saved');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleBackupRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const count = await restoreFromBackup(parsed);
      setRestoreMsg(`Restored ${count} records cleanly into your cloud workspace.`);
    } catch {
      setRestoreMsg('Could not read backup JSON file. Please verify the file format.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selObj = parseLocalDate(selectedDate);
  const monthKeys = getMonthDateKeys(selObj.getFullYear(), selObj.getMonth());
  const monthLabel = formatMonthYear(selObj.getFullYear(), selObj.getMonth());

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold">
              Settings, Reminders & Data Export
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user
                ? `Signed in as ${user.email || 'Student'} · Cloud Sync`
                : 'Local Browser Mode · Open Access (saved locally on this device)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>

            {user ? (
              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              isLocalMode && (
                <>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={signInWithGoogle}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Cloud className="w-4 h-4" />
                    {signingIn ? 'Connecting...' : 'Sign in with Google'}
                  </button>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Reset Local Workspace
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmReset(false);
                          exitLocalMode();
                        }}
                        className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 whitespace-nowrap shrink-0"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2.5 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              )
            )}
          </div>
        </div>
        {authError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>
        )}
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base">
            Profile, Pomodoro & Notification Settings
          </h2>
          {savedMsg && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {savedMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Display Name</label>
            <input
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Academic Level</label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Daily Study Target (minutes)</label>
            <input
              type="number"
              min={15}
              max={960}
              value={dailyTargetMin}
              onChange={(e) => setDailyTargetMin(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Daily Water Target (glasses)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={waterTarget}
              onChange={(e) => setWaterTarget(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E0D4] dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Pomodoro Focus (min)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={pomoWork}
              onChange={(e) => setPomoWork(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Short Break (min)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={pomoBreak}
              onChange={(e) => setPomoBreak(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Long Break (min)</label>
            <input
              type="number"
              min={5}
              max={60}
              value={pomoLong}
              onChange={(e) => setPomoLong(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E0D4] dark:border-slate-800 space-y-3">
          <label className="flex items-center justify-between text-sm">
            <span>Enable in-app water & posture break reminders</span>
            <input
              type="checkbox"
              checked={waterRem}
              onChange={(e) => setWaterRem(e.target.checked)}
              className="accent-[#EAB308] w-4 h-4"
            />
          </label>
          {waterRem && (
            <div className="flex items-center gap-3 text-xs">
              <span>Reminder interval (minutes):</span>
              <input
                type="number"
                min={15}
                max={240}
                value={waterInt}
                onChange={(e) => setWaterInt(Number(e.target.value))}
                className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] font-mono tabular-nums"
              />
            </div>
          )}
          <label className="flex items-center justify-between text-sm">
            <span>Show revision reminders on dashboard</span>
            <input
              type="checkbox"
              checked={revRem}
              onChange={(e) => setRevRem(e.target.checked)}
              className="accent-[#EAB308] w-4 h-4"
            />
          </label>
          <div className="flex items-center justify-between text-sm">
            <span>Evening reflection target time</span>
            <input
              type="time"
              value={dailyTime}
              onChange={(e) => setDailyTime(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] font-mono text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90"
        >
          Save Preferences
        </button>
      </form>

      {/* Reports & Backup/Restore */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-semibold text-base">Reports, Backup & Restore</h2>
          {!user && isLocalMode && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tip: Download a JSON backup before signing in with Google if you want to transfer your local habits and history into Cloud Sync.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              profile &&
              exportFullReportPDF({
                profile,
                monthLabel,
                habits,
                recordsByDate: dailyRecords,
                sessions: studySessions,
                tasks,
                moods: moodLogs,
                goals,
                dateKeys: monthKeys,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export Monthly PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportMonthlyReportCSV(
                monthLabel,
                monthKeys,
                habits,
                dailyRecords,
                studySessions,
                moodLogs
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            Export Monthly CSV
          </button>
          <button
            type="button"
            onClick={() => exportStudySessionsCSV(studySessions)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            Study History CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportFullBackupJSON({
                profile,
                habits,
                subjects,
                syllabusTopics,
                dailyRecords: Object.values(dailyRecords),
                studySessions,
                tasks,
                moodLogs,
                scheduleEvents,
                goals,
                journalNotes,
                books,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            Download Full Backup (JSON)
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-4 h-4" />
            Restore from JSON
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleBackupRestore}
              className="hidden"
            />
          </label>
        </div>
        {restoreMsg && (
          <p className="text-xs text-slate-600 dark:text-slate-300">{restoreMsg}</p>
        )}
      </div>
    </div>
  );
};
