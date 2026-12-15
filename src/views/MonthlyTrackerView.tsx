import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, X } from 'lucide-react';
import { StudyHoursBarChart, TrendLineChart } from '../components/Charts';
import { useStudentOs } from '../context/StudentOsContext';
import { HabitStatus, MOOD_META } from '../types/studentOs';
import {
  formatMonthYear,
  formatReadableDate,
  getMonthDateKeys,
  getWeekDateKeys,
  parseLocalDate,
  WEEKDAY_NAMES_SHORT,
} from '../utils/dateUtils';

export const MonthlyTrackerView: React.FC = () => {
  const {
    profile,
    habits,
    dailyRecords,
    studySessions,
    moodLogs,
    selectedDate,
    setSelectedDate,
    setHabitStatus,
  } = useStudentOs();

  const [viewMode, setViewMode] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const initialDate = parseLocalDate(selectedDate);
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const dateKeys = useMemo(() => {
    if (viewMode === 'monthly') return getMonthDateKeys(year, month);
    if (viewMode === 'weekly') return getWeekDateKeys(selectedDate);
    return [selectedDate];
  }, [viewMode, year, month, selectedDate]);

  const goPrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const getStatus = (dateKey: string, habitId: string): HabitStatus => {
    const rec = dailyRecords[dateKey];
    if (!rec) return 'unlogged';
    if (rec.completedHabitIds.includes(habitId)) return 'completed';
    if (rec.partialHabitIds.includes(habitId)) return 'partial';
    if (rec.missedHabitIds.includes(habitId)) return 'missed';
    return 'unlogged';
  };

  const cycleCell = (dateKey: string, habitId: string) => {
    const cur = getStatus(dateKey, habitId);
    const next: HabitStatus =
      cur === 'unlogged'
        ? 'completed'
        : cur === 'completed'
          ? 'partial'
          : cur === 'partial'
            ? 'missed'
            : 'unlogged';
    void setHabitStatus(dateKey, habitId, next);
  };

  // Monthly / range completion percentage
  const summaryStats = useMemo(() => {
    let completed = 0;
    let partial = 0;
    const totalPossible = activeHabits.length * dateKeys.length;
    dateKeys.forEach((dk) => {
      const rec = dailyRecords[dk];
      if (!rec) return;
      activeHabits.forEach((h) => {
        if (rec.completedHabitIds.includes(h.id)) completed++;
        else if (rec.partialHabitIds.includes(h.id)) partial++;
      });
    });
    const pct =
      totalPossible > 0
        ? Math.round(((completed + partial * 0.5) / totalPossible) * 100)
        : 0;
    return { completed, partial, totalPossible, pct };
  }, [activeHabits, dateKeys, dailyRecords]);

  // Study hours chart data aligned to dateKeys
  const studyGraphData = useMemo(
    () =>
      dateKeys.map((dk) => {
        const sec = studySessions
          .filter((s) => s.dateKey === dk)
          .reduce((sum, s) => sum + s.durationSeconds, 0);
        const dayNum = dk.slice(8, 10);
        return {
          label: viewMode === 'monthly' ? String(Number(dayNum)) : dk.slice(5),
          value: Number((sec / 3600).toFixed(2)),
          sublabel: dk,
        };
      }),
    [dateKeys, studySessions, viewMode]
  );

  // Mood trend chart data aligned to dateKeys
  const moodGraphData = useMemo(
    () =>
      dateKeys.map((dk) => {
        const dayMoods = moodLogs.filter((m) => m.dateKey === dk);
        const dayNum = dk.slice(8, 10);
        if (dayMoods.length === 0) {
          return {
            label: viewMode === 'monthly' ? String(Number(dayNum)) : dk.slice(5),
            value: null,
          };
        }
        const avg =
          dayMoods.reduce((sum, m) => sum + MOOD_META[m.mood].score, 0) / dayMoods.length;
        const last = dayMoods[dayMoods.length - 1];
        return {
          label: viewMode === 'monthly' ? String(Number(dayNum)) : dk.slice(5),
          value: Number(avg.toFixed(1)),
          caption: `${last.mood} (${dayMoods.length} check-in${dayMoods.length > 1 ? 's' : ''})`,
        };
      }),
    [dateKeys, moodLogs, viewMode]
  );

  return (
    <div className="space-y-6">
      {/* Header + View Mode Switcher */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            Notebook Habit & Performance Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {viewMode === 'monthly'
              ? `${formatMonthYear(year, month)} · ${summaryStats.pct}% completion across ${activeHabits.length} habits`
              : viewMode === 'weekly'
                ? `Weekly view · ${summaryStats.pct}% completion`
                : `${formatReadableDate(selectedDate)} · ${summaryStats.pct}% completion`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {viewMode === 'monthly' && (
            <div className="flex items-center gap-1 border border-[#E6E0D4] dark:border-slate-700 rounded-lg p-1 bg-[#FAF8F3] dark:bg-[#0B1120]">
              <button
                type="button"
                onClick={goPrevMonth}
                className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-800"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-medium whitespace-nowrap">
                {formatMonthYear(year, month)}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-800"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg">
            {(['monthly', 'weekly', 'daily'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === m
                    ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Physical Notebook Style 1-31 Habit Matrix */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-4 sm:p-6 notebook-paper-grid">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Click any cell to toggle: <span className="font-semibold text-emerald-700 dark:text-emerald-400">Done</span> ·{' '}
            <span className="font-semibold text-amber-600 dark:text-amber-400">Partial</span> ·{' '}
            <span className="font-semibold text-slate-500">Missed</span> · Clear
          </div>
          <div className="font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-[#FACC15]">
            Overall: {summaryStats.pct}%
          </div>
        </div>

        {activeHabits.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No habits configured yet. Add habits in the Habits tab to populate your monthly grid.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E0D4] dark:border-slate-800">
                  <th className="sticky left-0 z-10 bg-white dark:bg-[#111827] text-left py-2 pr-3 font-display font-semibold text-slate-800 dark:text-slate-100 min-w-[170px]">
                    Habit
                  </th>
                  {dateKeys.map((dk) => {
                    const d = parseLocalDate(dk);
                    const isSelected = dk === selectedDate;
                    return (
                      <th
                        key={dk}
                        onClick={() => setSelectedDate(dk)}
                        title={`Select ${dk}`}
                        className={`py-2 px-1 text-center font-mono tabular-nums cursor-pointer min-w-[28px] rounded-t ${
                          isSelected
                            ? 'bg-[#FACC15]/25 text-[#0F172A] dark:text-[#FACC15] font-bold'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div>{d.getDate()}</div>
                        {viewMode !== 'monthly' && (
                          <div className="text-[10px] font-sans font-normal">
                            {WEEKDAY_NAMES_SHORT[d.getDay()]}
                          </div>
                        )}
                      </th>
                    );
                  })}
                  <th className="py-2 pl-3 text-right font-mono text-slate-600 dark:text-slate-300 min-w-[48px]">
                    Rate
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EFECE4] dark:divide-slate-800/80">
                {activeHabits.map((habit) => {
                  let hDone = 0;
                  let hPartial = 0;
                  dateKeys.forEach((dk) => {
                    const st = getStatus(dk, habit.id);
                    if (st === 'completed') hDone++;
                    else if (st === 'partial') hPartial++;
                  });
                  const rowPct = Math.round(
                    ((hDone + hPartial * 0.5) / Math.max(1, dateKeys.length)) * 100
                  );

                  return (
                    <tr
                      key={habit.id}
                      className="hover:bg-[#FAF8F3]/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="sticky left-0 z-10 bg-white dark:bg-[#111827] py-2 pr-3 font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                        {habit.title}
                      </td>
                      {dateKeys.map((dk) => {
                        const st = getStatus(dk, habit.id);
                        return (
                          <td key={dk} className="p-0.5 text-center">
                            <button
                              type="button"
                              onClick={() => cycleCell(dk, habit.id)}
                              aria-label={`${habit.title} on ${dk}: ${st}`}
                              className={`w-6 h-6 mx-auto rounded flex items-center justify-center transition-colors ${
                                st === 'completed'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                                  : st === 'partial'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400'
                                    : st === 'missed'
                                      ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-300 dark:text-slate-700'
                              }`}
                            >
                              {st === 'completed' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                              {st === 'partial' && <Minus className="w-3.5 h-3.5 stroke-[2.5]" />}
                              {st === 'missed' && <X className="w-3 h-3" />}
                              {st === 'unlogged' && <span className="text-[10px]">·</span>}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 pl-3 text-right font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {rowPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr className="border-t border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3]/70 dark:bg-slate-900/50">
                  <td className="sticky left-0 z-10 bg-[#FAF8F3] dark:bg-[#111827] py-2 pr-3 font-semibold text-slate-700 dark:text-slate-200">
                    Daily Completion %
                  </td>
                  {dateKeys.map((dk) => {
                    const rec = dailyRecords[dk];
                    const done = rec
                      ? activeHabits.filter((h) => rec.completedHabitIds.includes(h.id)).length
                      : 0;
                    const part = rec
                      ? activeHabits.filter((h) => rec.partialHabitIds.includes(h.id)).length
                      : 0;
                    const pct =
                      activeHabits.length > 0
                        ? Math.round(((done + part * 0.5) / activeHabits.length) * 100)
                        : 0;
                    return (
                      <td
                        key={dk}
                        className="py-2 px-0.5 text-center font-mono text-[10px] tabular-nums text-slate-600 dark:text-slate-400"
                      >
                        {pct}
                      </td>
                    );
                  })}
                  <td className="py-2 pl-3 text-right font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#FACC15]">
                    {summaryStats.pct}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Aligned Study-Hour Graph & Mood Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-base">Study-Hour Graph</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dashed line indicates your daily study target
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Target {((profile?.dailyStudyTargetMinutes || 180) / 60).toFixed(1)}h
            </span>
          </div>
          <StudyHoursBarChart
            data={studyGraphData}
            targetValue={(profile?.dailyStudyTargetMinutes || 180) / 60}
            unit="h"
            barColor="#EAB308"
          />
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div>
            <h2 className="font-display font-semibold text-base">Mood Graph</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Emotional trajectory across logged check-ins
            </p>
          </div>
          <TrendLineChart
            data={moodGraphData}
            minY={1}
            maxY={8}
            yLabels={[
              { val: 8, text: 'Happy' },
              { val: 5, text: 'Normal' },
              { val: 2, text: 'Frustrated' },
            ]}
            strokeColor="#0D9488"
          />
        </div>
      </div>
    </div>
  );
};
