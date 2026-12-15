import React from 'react';
import { Minimize2, Pause, Play, Square } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { formatDurationHMS } from '../utils/dateUtils';

export const FocusModeOverlay: React.FC = () => {
  const {
    focusMode,
    setFocusMode,
    profile,
    subjects,
    timer,
    currentTimerSeconds,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopAndSaveTimer,
  } = useStudentOs();

  if (!focusMode) return null;

  const activeSubject = subjects.find((s) => s.id === timer.subjectId) || subjects[0];
  const targetSec =
    timer.mode === 'pomodoro'
      ? (timer.pomodoroPhase === 'work'
          ? profile?.pomodoroWorkMinutes || 25
          : timer.pomodoroPhase === 'break'
            ? profile?.pomodoroBreakMinutes || 5
            : profile?.pomodoroLongBreakMinutes || 15) * 60
      : 0;

  const displaySeconds =
    timer.mode === 'pomodoro' ? Math.max(0, targetSec - currentTimerSeconds) : currentTimerSeconds;

  return (
    <div className="fixed inset-0 z-50 bg-[#090E1A] text-white flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between">
        <div className="text-xs font-mono text-slate-400">
          Focus Mode · {activeSubject?.name || 'Study'}
          {timer.topicsCovered ? ` · ${timer.topicsCovered}` : ''}
        </div>
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
        >
          <Minimize2 className="w-4 h-4" />
          Exit Focus Mode
        </button>
      </div>

      <div className="max-w-xl mx-auto text-center space-y-6">
        <p className="text-sm text-slate-400">
          {timer.mode === 'pomodoro'
            ? timer.pomodoroPhase === 'work'
              ? 'Pomodoro Deep Work'
              : 'Rest & Recharge Break'
            : 'Deep Study Session'}
        </p>
        <div className="font-mono text-6xl sm:text-8xl font-bold tracking-tight tabular-nums text-[#FACC15]">
          {formatDurationHMS(displaySeconds)}
        </div>
        <p className="text-sm text-slate-300">
          Keep distractions out of sight. One quiet block at a time.
        </p>

        <div className="flex items-center justify-center gap-3 pt-4">
          {timer.status === 'idle' && (
            <button
              type="button"
              onClick={() => startTimer()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FACC15] text-[#0F172A] font-semibold text-sm hover:bg-yellow-300"
            >
              <Play className="w-4 h-4 fill-current" />
              Start
            </button>
          )}
          {timer.status === 'running' && (
            <button
              type="button"
              onClick={pauseTimer}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-800 border border-slate-700 text-white font-medium text-sm hover:bg-slate-700"
            >
              <Pause className="w-4 h-4" />
              Pause
            </button>
          )}
          {timer.status === 'paused' && (
            <button
              type="button"
              onClick={resumeTimer}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FACC15] text-[#0F172A] font-semibold text-sm hover:bg-yellow-300"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume
            </button>
          )}
          {(timer.status !== 'idle' || currentTimerSeconds >= 5) && (
            <button
              type="button"
              onClick={async () => {
                await stopAndSaveTimer();
                setFocusMode(false);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-500"
            >
              <Square className="w-4 h-4 fill-current" />
              Stop & Save
            </button>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">
        STUDENT OS · Study Smart. Build Habits. Understand Yourself. Improve Daily.
      </div>
    </div>
  );
};
