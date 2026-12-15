import React, { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { StudyHoursBarChart, TrendLineChart } from '../components/Charts';
import { useStudentOs } from '../context/StudentOsContext';
import { MOOD_META } from '../types/studentOs';
import {
  addDays,
  formatDurationHM,
  formatMonthYear,
  getMonthDateKeys,
  parseLocalDate,
} from '../utils/dateUtils';
import {
  exportFullReportPDF,
  exportMonthlyReportCSV,
  exportStudySessionsCSV,
} from '../utils/exportUtils';

export const AnalyticsView: React.FC = () => {
  const {
    profile,
    habits,
    dailyRecords,
    subjects,
    studySessions,
    tasks,
    moodLogs,
    goals,
    selectedDate,
  } = useStudentOs();

  const [range, setRange] = useState<'7d' | '30d' | 'month'>('month');
  const selObj = parseLocalDate(selectedDate);
  const year = selObj.getFullYear();
  const month = selObj.getMonth();
  const monthLabel = formatMonthYear(year, month);

  const dateKeys = useMemo(() => {
    if (range === 'month') return getMonthDateKeys(year, month);
    const count = range === '7d' ? 7 : 30;
    const keys: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      keys.push(addDays(selectedDate, -i));
    }
    return keys;
  }, [range, year, month, selectedDate]);

  const dateSet = useMemo(() => new Set(dateKeys), [dateKeys]);
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const rangeSessions = useMemo(
    () => studySessions.filter((s) => dateSet.has(s.dateKey)),
    [studySessions, dateSet]
  );

  const totalStudySec = rangeSessions.reduce((sum, s) => sum + s.durationSeconds, 0);

  // Study hours bar chart
  const studyBars = useMemo(
    () =>
      dateKeys.map((dk) => {
        const sec = rangeSessions
          .filter((s) => s.dateKey === dk)
          .reduce((sum, s) => sum + s.durationSeconds, 0);
        return {
          label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
          value: Number((sec / 3600).toFixed(2)),
          sublabel: dk,
        };
      }),
    [dateKeys, rangeSessions, range]
  );

  // Subject distribution
  const subjectBreakdown = useMemo(() => {
    const map: Record<string, { name: string; seconds: number; color: string }> = {};
    rangeSessions.forEach((s) => {
      const sub = subjects.find((x) => x.id === s.subjectId);
      const key = s.subjectName;
      if (!map[key]) {
        map[key] = { name: key, seconds: 0, color: sub?.color || '#64748B' };
      }
      map[key].seconds += s.durationSeconds;
    });
    return Object.values(map).sort((a, b) => b.seconds - a.seconds);
  }, [rangeSessions, subjects]);

  // Habit completion trend
  const habitTrend = useMemo(
    () =>
      dateKeys.map((dk) => {
        const rec = dailyRecords[dk];
        if (!rec || activeHabits.length === 0) {
          return {
            label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
            value: null,
          };
        }
        const done = activeHabits.filter((h) => rec.completedHabitIds.includes(h.id)).length;
        const part = activeHabits.filter((h) => rec.partialHabitIds.includes(h.id)).length;
        const pct = Math.round(((done + part * 0.5) / activeHabits.length) * 100);
        return {
          label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
          value: pct,
          caption: `${dk}: ${pct}%`,
        };
      }),
    [dateKeys, dailyRecords, activeHabits, range]
  );

  // Sleep consistency trend
  const sleepTrend = useMemo(
    () =>
      dateKeys.map((dk) => {
        const rec = dailyRecords[dk];
        if (!rec || !rec.sleepHours) {
          return {
            label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
            value: null,
          };
        }
        return {
          label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
          value: rec.sleepHours,
          caption: `${dk}: ${rec.sleepHours}h`,
        };
      }),
    [dateKeys, dailyRecords, range]
  );

  // Mood trend
  const moodTrend = useMemo(
    () =>
      dateKeys.map((dk) => {
        const list = moodLogs.filter((m) => m.dateKey === dk);
        if (list.length === 0) {
          return {
            label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
            value: null,
          };
        }
        const avg = list.reduce((s, m) => s + MOOD_META[m.mood].score, 0) / list.length;
        return {
          label: range === 'month' ? String(Number(dk.slice(8))) : dk.slice(5),
          value: Number(avg.toFixed(1)),
          caption: `${dk}: ${list[list.length - 1].mood}`,
        };
      }),
    [dateKeys, moodLogs, range]
  );

  // Task completion rate & Sleep avg & Productive days
  const rangeTasks = useMemo(
    () => tasks.filter((t) => dateSet.has(t.dateKey)),
    [tasks, dateSet]
  );
  const completedTasks = rangeTasks.filter((t) => t.status === 'completed').length;
  const taskRate =
    rangeTasks.length > 0 ? Math.round((completedTasks / rangeTasks.length) * 100) : 0;

  const sleepVals = dateKeys
    .map((dk) => dailyRecords[dk]?.sleepHours || 0)
    .filter((v) => v > 0);
  const avgSleep =
    sleepVals.length > 0
      ? (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1)
      : '—';

  const mostProductiveDays = useMemo(() => {
    return dateKeys
      .map((dk) => {
        const sec = rangeSessions
          .filter((s) => s.dateKey === dk)
          .reduce((sum, s) => sum + s.durationSeconds, 0);
        const habDone = dailyRecords[dk]?.completedHabitIds.length || 0;
        return { dateKey: dk, sec, habDone };
      })
      .filter((d) => d.sec > 0 || d.habDone > 0)
      .sort((a, b) => b.sec - a.sec)
      .slice(0, 3);
  }, [dateKeys, rangeSessions, dailyRecords]);

  // Personal growth areas (supportive, non-comparative)
  const areasToImprove = useMemo(() => {
    const items: string[] = [];
    if (sleepVals.length > 0 && Number(avgSleep) < 7) {
      items.push('Sleep average is under 7 hours — prioritizing earlier wind-down supports memory recall.');
    }
    const habitRates = activeHabits
      .map((h) => {
        let done = 0;
        let logged = 0;
        dateKeys.forEach((dk) => {
          const rec = dailyRecords[dk];
          if (rec) {
            logged++;
            if (rec.completedHabitIds.includes(h.id)) done++;
          }
        });
        return { title: h.title, rate: logged > 0 ? done / logged : 1 };
      })
      .filter((x) => x.rate < 0.5)
      .slice(0, 2);
    habitRates.forEach((hr) => {
      items.push(`"${hr.title}" was completed less than half of logged days — try shrinking it to a smaller starter version.`);
    });
    if (taskRate > 0 && taskRate < 65) {
      items.push('Task completion is below 65% — scheduling fewer, higher-priority daily commitments can reduce overload.');
    }
    if (items.length === 0) {
      items.push('Your study, habits, and rest look well balanced. Keep refining one small routine at a time.');
    }
    return items;
  }, [sleepVals.length, avgSleep, activeHabits, dateKeys, dailyRecords, taskRate]);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            Analytics & Personal Growth
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track your own consistency, study distribution, sleep, and mood patterns
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg">
            {([
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'month', label: monthLabel },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  range === r.id
                    ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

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
                dateKeys,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportMonthlyReportCSV(
                monthLabel,
                dateKeys,
                habits,
                dailyRecords,
                studySessions,
                moodLogs
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Study Time</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1">
            {formatDurationHM(totalStudySec)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {rangeSessions.length} sessions logged
          </div>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Task Completion Rate</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1">{taskRate}%</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {completedTasks} / {rangeTasks.length} tasks
          </div>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Sleep Consistency</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1">{avgSleep}h</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Average nightly rest
          </div>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Most Studied Subject</div>
          <div className="font-display text-xl font-bold truncate mt-1">
            {subjectBreakdown[0]?.name || '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {subjectBreakdown[0] ? formatDurationHM(subjectBreakdown[0].seconds) : 'No sessions'}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Study Hours</h2>
          <StudyHoursBarChart
            data={studyBars}
            targetValue={(profile?.dailyStudyTargetMinutes || 180) / 60}
            unit="h"
            barColor="#EAB308"
          />
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Subject-Wise Study Distribution</h2>
            <button
              type="button"
              onClick={() => exportStudySessionsCSV(rangeSessions)}
              className="text-xs text-slate-500 hover:underline"
            >
              Sessions CSV
            </button>
          </div>
          {subjectBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
              Log study sessions to see your subject distribution.
            </p>
          ) : (
            <div className="space-y-3">
              {subjectBreakdown.map((item) => {
                const pct =
                  totalStudySec > 0 ? Math.round((item.seconds / totalStudySec) * 100) : 0;
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{item.name}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDurationHM(item.seconds)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Habit Completion Trend</h2>
          <TrendLineChart
            data={habitTrend}
            minY={0}
            maxY={100}
            unit="%"
            strokeColor="#16A34A"
          />
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Sleep & Mood Trajectory</h2>
          <div className="grid grid-cols-1 gap-4">
            <TrendLineChart
              data={sleepTrend}
              minY={4}
              maxY={10}
              unit="h"
              strokeColor="#2563EB"
              height={130}
            />
            <TrendLineChart
              data={moodTrend}
              minY={1}
              maxY={8}
              yLabels={[
                { val: 8, text: 'Happy' },
                { val: 5, text: 'Normal' },
                { val: 2, text: 'Frustrated' },
              ]}
              strokeColor="#0D9488"
              height={130}
            />
          </div>
        </div>
      </div>

      {/* Productive Days + Personal Growth Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Most Productive Days</h2>
          {mostProductiveDays.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No logged activity in this period yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
              {mostProductiveDays.map((d) => (
                <div key={d.dateKey} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums font-medium">{d.dateKey}</span>
                  <span className="text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    {formatDurationHM(d.sec)} study · {d.habDone} habits
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Personal Growth & Areas to Refine
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {areasToImprove.map((msg, i) => (
              <li key={i}>• {msg}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
