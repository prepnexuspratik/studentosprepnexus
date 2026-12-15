import React, { useMemo, useState } from 'react';
import { Check, Edit2, Minus, Plus, Trash2, X } from 'lucide-react';
import { TrendLineChart } from '../components/Charts';
import { useStudentOs } from '../context/StudentOsContext';
import {
  HABIT_CATEGORIES,
  Habit,
  HabitFrequency,
  HabitStatus,
} from '../types/studentOs';
import {
  addDays,
  formatMonthYear,
  getMonthDateKeys,
  parseLocalDate,
  WEEKDAY_NAMES_SHORT,
} from '../utils/dateUtils';

export const HabitsView: React.FC = () => {
  const {
    habits,
    dailyRecords,
    selectedDate,
    setSelectedDate,
    setHabitStatus,
    addHabit,
    editHabit,
    deleteHabit,
  } = useStudentOs();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academics');
  const [customCategory, setCustomCategory] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [saving, setSaving] = useState(false);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All', ...HABIT_CATEGORIES]);
    activeHabits.forEach((h) => set.add(h.category));
    return Array.from(set);
  }, [activeHabits]);

  const filteredHabits = useMemo(
    () =>
      categoryFilter === 'All'
        ? activeHabits
        : activeHabits.filter((h) => h.category === categoryFilter),
    [activeHabits, categoryFilter]
  );

  const record = dailyRecords[selectedDate];
  const selDateObj = parseLocalDate(selectedDate);
  const monthKeys = useMemo(
    () => getMonthDateKeys(selDateObj.getFullYear(), selDateObj.getMonth()),
    [selDateObj]
  );

  const getStatus = (dateKey: string, habitId: string): HabitStatus => {
    const r = dailyRecords[dateKey];
    if (!r) return 'unlogged';
    if (r.completedHabitIds.includes(habitId)) return 'completed';
    if (r.partialHabitIds.includes(habitId)) return 'partial';
    if (r.missedHabitIds.includes(habitId)) return 'missed';
    return 'unlogged';
  };

  // Daily & Monthly completion percentages
  const dailyPct = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    let score = 0;
    activeHabits.forEach((h) => {
      const st = getStatus(selectedDate, h.id);
      if (st === 'completed') score += 1;
      else if (st === 'partial') score += 0.5;
    });
    return Math.round((score / activeHabits.length) * 100);
  }, [activeHabits, dailyRecords, selectedDate]);

  const monthlyPct = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    let score = 0;
    monthKeys.forEach((dk) => {
      activeHabits.forEach((h) => {
        const st = getStatus(dk, h.id);
        if (st === 'completed') score += 1;
        else if (st === 'partial') score += 0.5;
      });
    });
    return Math.round((score / (activeHabits.length * monthKeys.length)) * 100);
  }, [activeHabits, dailyRecords, monthKeys]);

  // 14-day habit consistency chart
  const consistencyData = useMemo(() => {
    const arr = [];
    for (let i = 13; i >= 0; i--) {
      const dk = addDays(selectedDate, -i);
      let score = 0;
      activeHabits.forEach((h) => {
        const st = getStatus(dk, h.id);
        if (st === 'completed') score += 1;
        else if (st === 'partial') score += 0.5;
      });
      const pct = activeHabits.length > 0 ? Math.round((score / activeHabits.length) * 100) : 0;
      arr.push({ label: dk.slice(8), value: pct, caption: `${dk}: ${pct}%` });
    }
    return arr;
  }, [selectedDate, activeHabits, dailyRecords]);

  const openNewForm = () => {
    setEditingHabit(null);
    setTitle('');
    setCategory('Academics');
    setCustomCategory('');
    setFrequency('daily');
    setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
    setShowForm(true);
  };

  const openEditForm = (h: Habit) => {
    setEditingHabit(h);
    setTitle(h.title);
    if (HABIT_CATEGORIES.includes(h.category)) {
      setCategory(h.category);
      setCustomCategory('');
    } else {
      setCategory('__custom__');
      setCustomCategory(h.category);
    }
    setFrequency(h.frequency);
    setSelectedDays(h.selectedDays.length ? h.selectedDays : [0, 1, 2, 3, 4, 5, 6]);
    setShowForm(true);
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const finalCategory =
      category === '__custom__' ? customCategory.trim() || 'Personal' : category;
    const days =
      frequency === 'daily'
        ? [0, 1, 2, 3, 4, 5, 6]
        : frequency === 'weekly'
          ? [selectedDays[0] ?? 0]
          : selectedDays.length > 0
            ? selectedDays
            : [1, 3, 5];

    setSaving(true);
    try {
      if (editingHabit) {
        await editHabit({
          ...editingHabit,
          title: title.trim(),
          category: finalCategory,
          frequency,
          selectedDays: days,
        });
      } else {
        await addHabit({
          title: title.trim(),
          category: finalCategory,
          frequency,
          selectedDays: days,
          archived: false,
        });
      }
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (d: number) => {
    setSelectedDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  return (
    <div className="space-y-6">
      {/* Top summary + Add Habit */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">Daily Habit Tracker</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Today ({selectedDate}): <span className="font-mono font-semibold tabular-nums">{dailyPct}%</span> ·{' '}
            {formatMonthYear(selDateObj.getFullYear(), selDateObj.getMonth())}:{' '}
            <span className="font-mono font-semibold tabular-nums">{monthlyPct}%</span>
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Habit
        </button>
      </div>

      {/* Add / Edit Habit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveHabit}
          className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">
              {editingHabit ? 'Edit Habit' : 'Create New Habit'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Habit Title</label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Morning reading for 20 minutes"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">Custom category...</option>
              </select>
            </div>
          </div>

          {category === '__custom__' && (
            <div>
              <label className="block text-xs font-medium mb-1">Custom Category Name</label>
              <input
                type="text"
                maxLength={40}
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g. Exam Prep"
                className="w-full sm:w-72 px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-medium">Frequency</label>
            <div className="flex flex-wrap items-center gap-2">
              {(['daily', 'weekly', 'custom'] as const).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setFrequency(freq)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium capitalize ${
                    frequency === freq
                      ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A] dark:border-[#FACC15]'
                      : 'border-[#E6E0D4] dark:border-slate-700'
                  }`}
                >
                  {freq === 'custom' ? 'Selected days' : freq}
                </button>
              ))}
            </div>

            {frequency !== 'daily' && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {WEEKDAY_NAMES_SHORT.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() =>
                      frequency === 'weekly' ? setSelectedDays([idx]) : toggleDay(idx)
                    }
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                      selectedDays.includes(idx)
                        ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A]'
                        : 'border-[#E6E0D4] dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === cat
                ? 'bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A]'
                : 'bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Habit List with explicit Done / Partial / Missed controls */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl divide-y divide-[#E6E0D4] dark:divide-slate-800">
        {filteredHabits.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No habits match this category.
          </div>
        ) : (
          filteredHabits.map((h) => {
            const st = getStatus(selectedDate, h.id);
            const freqLabel =
              h.frequency === 'daily'
                ? 'Daily'
                : h.frequency === 'weekly'
                  ? `Weekly (${WEEKDAY_NAMES_SHORT[h.selectedDays[0] ?? 0]})`
                  : h.selectedDays.map((d) => WEEKDAY_NAMES_SHORT[d]).join(', ');

            return (
              <div
                key={h.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-semibold truncate">{h.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {h.category} · {freqLabel}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void setHabitStatus(
                        selectedDate,
                        h.id,
                        st === 'completed' ? 'unlogged' : 'completed'
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      st === 'completed'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'border-[#E6E0D4] dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void setHabitStatus(
                        selectedDate,
                        h.id,
                        st === 'partial' ? 'unlogged' : 'partial'
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      st === 'partial'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'border-[#E6E0D4] dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                    Partial
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void setHabitStatus(
                        selectedDate,
                        h.id,
                        st === 'missed' ? 'unlogged' : 'missed'
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      st === 'missed'
                        ? 'bg-slate-600 text-white border-slate-600'
                        : 'border-[#E6E0D4] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    Missed
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(h)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={`Edit ${h.title}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteHabit(h.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    aria-label={`Delete ${h.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Supportive Consistency Message + Monthly Calendar + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Monthly Habit Calendar · {formatMonthYear(selDateObj.getFullYear(), selDateObj.getMonth())}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Missed days are simply data points—tap any day to review or log gently.
          </p>
          <div className="grid grid-cols-7 gap-1.5 pt-2">
            {WEEKDAY_NAMES_SHORT.map((w) => (
              <div key={w} className="text-center text-[11px] text-slate-400 font-medium">
                {w}
              </div>
            ))}
            {Array.from({ length: parseLocalDate(monthKeys[0]).getDay() }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {monthKeys.map((dk) => {
              const done = activeHabits.filter((h) => getStatus(dk, h.id) === 'completed').length;
              const pct = activeHabits.length > 0 ? Math.round((done / activeHabits.length) * 100) : 0;
              const isSelected = dk === selectedDate;
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => setSelectedDate(dk)}
                  className={`p-1.5 rounded-lg border text-center transition-colors ${
                    isSelected
                      ? 'border-[#0F172A] dark:border-[#FACC15] ring-1 ring-[#0F172A] dark:ring-[#FACC15]'
                      : 'border-[#EFECE4] dark:border-slate-800'
                  } ${
                    pct >= 75
                      ? 'bg-emerald-50 dark:bg-emerald-950/40'
                      : pct >= 40
                        ? 'bg-amber-50 dark:bg-amber-950/30'
                        : 'bg-[#FAF8F3] dark:bg-[#0B1120]'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold tabular-nums">
                    {Number(dk.slice(8))}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {pct}%
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">14-Day Habit Consistency Trend</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Percentage of habits completed (with partial credit) over the last two weeks
          </p>
          <TrendLineChart
            data={consistencyData}
            minY={0}
            maxY={100}
            unit="%"
            strokeColor="#16A34A"
            height={210}
          />
          {record && (
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Selected day progress: {record.completedHabitIds.length} completed,{' '}
              {record.partialHabitIds.length} partial. Keep building steady momentum.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
