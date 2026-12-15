import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { TrendLineChart } from '../components/Charts';
import { useStudentOs } from '../context/StudentOsContext';
import { ALL_MOODS, MOOD_META, MoodOption } from '../types/studentOs';
import {
  formatMonthYear,
  getMonthDateKeys,
  parseLocalDate,
  WEEKDAY_NAMES_SHORT,
} from '../utils/dateUtils';

export const MoodWellbeingView: React.FC = () => {
  const {
    selectedDate,
    setSelectedDate,
    moodLogs,
    dailyRecords,
    addMoodLog,
    deleteMoodLog,
    updateDailyWellbeing,
  } = useStudentOs();

  const [selectedMood, setSelectedMood] = useState<MoodOption>('Calm');
  const [moodNote, setMoodNote] = useState('');
  const [loggingMood, setLoggingMood] = useState(false);

  const rec = dailyRecords[selectedDate];
  const [sleepHours, setSleepHours] = useState(rec?.sleepHours ?? 7.5);
  const [bedtime, setBedtime] = useState(rec?.bedtime || '22:30');
  const [wakeTime, setWakeTime] = useState(rec?.wakeTime || '06:00');
  const [sleepQuality, setSleepQuality] = useState(rec?.sleepQuality ?? 4);
  const [activityMin, setActivityMin] = useState(rec?.physicalActivityMinutes ?? 0);
  const [activityType, setActivityType] = useState(rec?.physicalActivityType || '');
  const [breakMin, setBreakMin] = useState(rec?.breakMinutes ?? 0);
  const [breakActivity, setBreakActivity] = useState(rec?.breakActivity || '');
  const [screenMin, setScreenMin] = useState(rec?.screenTimeMinutes ?? 0);
  const [distractionNotes, setDistractionNotes] = useState(rec?.distractionNotes || '');
  const [wellbeingSaved, setWellbeingSaved] = useState('');

  useEffect(() => {
    setSleepHours(rec?.sleepHours ?? 7.5);
    setBedtime(rec?.bedtime || '22:30');
    setWakeTime(rec?.wakeTime || '06:00');
    setSleepQuality(rec?.sleepQuality ?? 4);
    setActivityMin(rec?.physicalActivityMinutes ?? 0);
    setActivityType(rec?.physicalActivityType || '');
    setBreakMin(rec?.breakMinutes ?? 0);
    setBreakActivity(rec?.breakActivity || '');
    setScreenMin(rec?.screenTimeMinutes ?? 0);
    setDistractionNotes(rec?.distractionNotes || '');
    setWellbeingSaved('');
  }, [selectedDate, rec]);

  const dayMoods = useMemo(
    () => moodLogs.filter((m) => m.dateKey === selectedDate),
    [moodLogs, selectedDate]
  );

  const selDateObj = parseLocalDate(selectedDate);
  const monthKeys = useMemo(
    () => getMonthDateKeys(selDateObj.getFullYear(), selDateObj.getMonth()),
    [selDateObj]
  );

  const moodTrendData = useMemo(
    () =>
      monthKeys.map((dk) => {
        const list = moodLogs.filter((m) => m.dateKey === dk);
        if (list.length === 0) return { label: String(Number(dk.slice(8))), value: null };
        const avg = list.reduce((s, m) => s + MOOD_META[m.mood].score, 0) / list.length;
        const last = list[list.length - 1];
        return {
          label: String(Number(dk.slice(8))),
          value: Number(avg.toFixed(1)),
          caption: `${dk}: ${last.mood}`,
        };
      }),
    [monthKeys, moodLogs]
  );

  const handleLogMood = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingMood(true);
    try {
      await addMoodLog({
        dateKey: selectedDate,
        mood: selectedMood,
        note: moodNote.trim(),
      });
      setMoodNote('');
    } finally {
      setLoggingMood(false);
    }
  };

  const handleSaveWellbeing = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDailyWellbeing(selectedDate, {
      sleepHours,
      bedtime,
      wakeTime,
      sleepQuality,
      physicalActivityMinutes: activityMin,
      physicalActivityType: activityType,
      breakMinutes: breakMin,
      breakActivity,
      screenTimeMinutes: screenMin,
      distractionNotes,
    });
    setWellbeingSaved('Wellbeing saved');
    setTimeout(() => setWellbeingSaved(''), 2500);
  };

  const latestToday = dayMoods[dayMoods.length - 1];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5">
        <h1 className="font-display text-xl sm:text-2xl font-bold">Mood & Wellbeing Tracker</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Track emotional check-ins throughout the day alongside sleep, movement, breaks, and screen awareness.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mood Logger + Day Timeline */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleLogMood}
            className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display font-semibold text-base">
              How are you feeling? ({selectedDate})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMood(m)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    selectedMood === m
                      ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A] dark:border-[#FACC15]'
                      : 'border-[#E6E0D4] dark:border-slate-700 hover:bg-[#FAF8F3] dark:hover:bg-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {MOOD_META[selectedMood].supportiveMessage}
            </p>

            <textarea
              rows={2}
              maxLength={900}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Optional personal note about what influenced your mood..."
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />

            <button
              type="submit"
              disabled={loggingMood}
              className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {loggingMood ? 'Saving check-in...' : 'Log Mood Check-in'}
            </button>
          </form>

          {/* Today's Mood Timeline */}
          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-semibold text-base">
              Check-ins on {selectedDate} ({dayMoods.length})
            </h2>
            {dayMoods.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No mood entries logged for this date yet. You can record multiple check-ins as your day evolves.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
                {dayMoods.map((entry) => (
                  <div key={entry.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {entry.timeStr}
                        </span>
                        <span className="font-semibold text-sm">{entry.mood}</span>
                      </div>
                      {entry.note && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">{entry.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteMoodLog(entry.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      aria-label="Delete mood entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {latestToday && (
              <div className="pt-2 border-t border-[#E6E0D4] dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                Supportive note: {MOOD_META[latestToday.mood].supportiveMessage}
              </div>
            )}
          </div>
        </div>

        {/* Sleep, Physical Activity, Breaks, Screen Time */}
        <form
          onSubmit={handleSaveWellbeing}
          className="lg:col-span-6 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">
              Sleep, Activity & Screen Awareness ({selectedDate})
            </h2>
            {wellbeingSaved && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {wellbeingSaved}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Sleep (hrs)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bedtime</label>
              <input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Wake Time</label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Quality (1–5)</label>
              <select
                value={sleepQuality}
                onChange={(e) => setSleepQuality(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
              >
                {[1, 2, 3, 4, 5].map((q) => (
                  <option key={q} value={q}>
                    {q} / 5
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Physical Activity (minutes)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={activityMin}
                onChange={(e) => setActivityMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Activity Type</label>
              <input
                type="text"
                maxLength={80}
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                placeholder="e.g. Walk, Yoga, Football"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Breaks & Relaxation (minutes)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={breakMin}
                onChange={(e) => setBreakMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Relaxation Activity</label>
              <input
                type="text"
                maxLength={80}
                value={breakActivity}
                onChange={(e) => setBreakActivity(e.target.value)}
                placeholder="e.g. Music, Stretching, Nap"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E6E0D4] dark:border-slate-800">
            <div>
              <label className="block text-xs font-medium mb-1">
                Non-Study Screen Time (minutes)
              </label>
              <input
                type="number"
                min={0}
                max={1440}
                value={screenMin}
                onChange={(e) => setScreenMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Digital Distraction Notes</label>
              <input
                type="text"
                maxLength={400}
                value={distractionNotes}
                onChange={(e) => setDistractionNotes(e.target.value)}
                placeholder="e.g. Social feeds during evening break"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90"
          >
            Save Wellbeing Log
          </button>
        </form>
      </div>

      {/* Monthly Mood Calendar + Trend Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Monthly Mood Calendar · {formatMonthYear(selDateObj.getFullYear(), selDateObj.getMonth())}
          </h2>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAY_NAMES_SHORT.map((w) => (
              <div key={w} className="text-center text-[11px] text-slate-400 font-medium">
                {w}
              </div>
            ))}
            {Array.from({ length: parseLocalDate(monthKeys[0]).getDay() }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {monthKeys.map((dk) => {
              const list = moodLogs.filter((m) => m.dateKey === dk);
              const last = list[list.length - 1];
              const isSelected = dk === selectedDate;
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => setSelectedDate(dk)}
                  title={last ? `${dk}: ${last.mood}` : dk}
                  className={`p-1.5 rounded-lg border text-center transition-colors ${
                    isSelected
                      ? 'border-[#0F172A] dark:border-[#FACC15] ring-1 ring-[#0F172A] dark:ring-[#FACC15]'
                      : 'border-[#EFECE4] dark:border-slate-800'
                  } bg-[#FAF8F3] dark:bg-[#0B1120]`}
                >
                  <div className="font-mono text-xs tabular-nums">{Number(dk.slice(8))}</div>
                  <div
                    className="text-[10px] truncate font-medium mt-0.5"
                    style={{ color: last ? MOOD_META[last.mood].color : undefined }}
                  >
                    {last ? last.mood.slice(0, 4) : '—'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Monthly Mood Trend</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visualizing mood shifts gently alongside your routines — never a clinical score
          </p>
          <TrendLineChart
            data={moodTrendData}
            minY={1}
            maxY={8}
            yLabels={[
              { val: 8, text: 'Happy' },
              { val: 5, text: 'Normal' },
              { val: 2, text: 'Frustrated' },
            ]}
            strokeColor="#0D9488"
            height={210}
          />
        </div>
      </div>
    </div>
  );
};
