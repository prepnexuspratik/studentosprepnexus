import React, { useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { formatDurationHMS } from '../utils/dateUtils';

export const StudyTimerCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    profile,
    subjects,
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
    setFocusMode,
  } = useStudentOs();

  const [sessionNotes, setSessionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const workTargetSec = (profile?.pomodoroWorkMinutes || 25) * 60;
  const breakTargetSec = (profile?.pomodoroBreakMinutes || 5) * 60;
  const longBreakTargetSec = (profile?.pomodoroLongBreakMinutes || 15) * 60;

  const targetSec =
    timer.mode === 'pomodoro'
      ? timer.pomodoroPhase === 'work'
        ? workTargetSec
        : timer.pomodoroPhase === 'break'
          ? breakTargetSec
          : longBreakTargetSec
      : 0;

  const displaySeconds =
    timer.mode === 'pomodoro'
      ? Math.max(0, targetSec - currentTimerSeconds)
      : currentTimerSeconds;

  const pomoReachedZero = timer.mode === 'pomodoro' && currentTimerSeconds >= targetSec;

  const handleStopAndSave = async () => {
    setSaving(true);
    try {
      await stopAndSaveTimer(sessionNotes);
      setSessionNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#0F172A] dark:bg-[#111827] text-white border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-800/90 rounded-lg">
          <button
            type="button"
            onClick={() => setTimerMode('stopwatch')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              timer.mode === 'stopwatch'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Study Timer
          </button>
          <button
            type="button"
            onClick={() => setTimerMode('pomodoro')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              timer.mode === 'pomodoro'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Pomodoro
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFocusMode(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Focus Mode
        </button>
      </div>

      {timer.mode === 'pomodoro' && (
        <div className="flex items-center gap-2">
          {(['work', 'break', 'long_break'] as const).map((phase) => (
            <button
              key={phase}
              type="button"
              onClick={() => switchPomodoroPhase(phase)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                timer.pomodoroPhase === phase
                  ? 'bg-slate-700 text-[#FACC15] font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {phase === 'work'
                ? `Focus (${profile?.pomodoroWorkMinutes || 25}m)`
                : phase === 'break'
                  ? `Break (${profile?.pomodoroBreakMinutes || 5}m)`
                  : `Long (${profile?.pomodoroLongBreakMinutes || 15}m)`}
            </button>
          ))}
        </div>
      )}

      <div className="text-center py-2">
        <div className="font-mono text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-[#FACC15]">
          {formatDurationHMS(displaySeconds)}
        </div>
        <p className="text-xs text-slate-400 mt-1.5">
          {timer.status === 'idle'
            ? 'Ready for your next focused session'
            : timer.status === 'running'
              ? pomoReachedZero
                ? 'Interval complete — save or switch phase'
                : 'Session in progress'
              : 'Timer paused'}
        </p>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Subject</label>
            <select
              value={timer.subjectId}
              onChange={(e) => setTimerSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Chapter / Topic</label>
            <input
              type="text"
              maxLength={120}
              value={timer.topicsCovered}
              onChange={(e) => setTimerTopics(e.target.value)}
              placeholder="e.g. Quadratic Equations"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
          </div>
        </div>
      )}

      {(timer.status !== 'idle' || currentTimerSeconds > 0) && !compact && (
        <input
          type="text"
          maxLength={300}
          value={sessionNotes}
          onChange={(e) => setSessionNotes(e.target.value)}
          placeholder="Quick note on what you learned (optional)"
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
        />
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {timer.status === 'idle' && (
          <button
            type="button"
            onClick={() => startTimer()}
            className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] text-[#0F172A] font-semibold text-sm hover:bg-yellow-300 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Session
          </button>
        )}

        {timer.status === 'running' && (
          <button
            type="button"
            onClick={pauseTimer}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 text-white border border-slate-700 font-medium text-sm hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Pause className="w-4 h-4" />
            Pause
          </button>
        )}

        {timer.status === 'paused' && (
          <button
            type="button"
            onClick={resumeTimer}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] text-[#0F172A] font-semibold text-sm hover:bg-yellow-300 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
        )}

        {(timer.status !== 'idle' || currentTimerSeconds >= 5) && (
          <>
            <button
              type="button"
              disabled={saving}
              onClick={handleStopAndSave}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-500 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {saving ? 'Saving...' : 'Stop & Save'}
            </button>
            <button
              type="button"
              onClick={discardTimer}
              title="Reset timer without saving"
              className="p-2.5 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
