import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit2, Plus, Trash2 } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import {
  SCHEDULE_CATEGORY_COLORS,
  SCHEDULE_CATEGORY_LABELS,
  ScheduleCategory,
  ScheduleEvent,
  ScheduleRecurrence,
} from '../types/studentOs';
import {
  formatDurationHM,
  formatMonthYear,
  formatReadableDate,
  getMonthDateKeys,
  parseLocalDate,
  WEEKDAY_NAMES_SHORT,
} from '../utils/dateUtils';

export const CalendarRoutineView: React.FC = () => {
  const {
    scheduleEvents,
    studySessions,
    selectedDate,
    setSelectedDate,
    addScheduleEvent,
    editScheduleEvent,
    deleteScheduleEvent,
  } = useStudentOs();

  const [subTab, setSubTab] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const selObj = parseLocalDate(selectedDate);
  const [year, setYear] = useState(selObj.getFullYear());
  const [month, setMonth] = useState(selObj.getMonth());

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ScheduleEvent | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>('school');
  const [recurrence, setRecurrence] = useState<ScheduleRecurrence>('weekly');
  const [dateKey, setDateKey] = useState(selectedDate);
  const [dayOfWeek, setDayOfWeek] = useState<number>(selObj.getDay());
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:30');
  const [notes, setNotes] = useState('');

  const monthKeys = useMemo(() => getMonthDateKeys(year, month), [year, month]);

  const eventsForDate = (dk: string) => {
    const dow = parseLocalDate(dk).getDay();
    return scheduleEvents
      .filter((e) => (e.recurrence === 'once' ? e.dateKey === dk : e.dayOfWeek === dow))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const openNewForm = () => {
    setEditing(null);
    setTitle('');
    setCategory('revision');
    setRecurrence('once');
    setDateKey(selectedDate);
    setDayOfWeek(parseLocalDate(selectedDate).getDay());
    setStartTime('16:00');
    setEndTime('17:30');
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (evt: ScheduleEvent) => {
    setEditing(evt);
    setTitle(evt.title);
    setCategory(evt.category);
    setRecurrence(evt.recurrence);
    setDateKey(evt.dateKey || selectedDate);
    setDayOfWeek(evt.dayOfWeek >= 0 ? evt.dayOfWeek : 1);
    setStartTime(evt.startTime);
    setEndTime(evt.endTime);
    setNotes(evt.notes);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      category,
      recurrence,
      dateKey: recurrence === 'once' ? dateKey : '',
      dayOfWeek: recurrence === 'weekly' ? dayOfWeek : -1,
      startTime,
      endTime,
      notes: notes.trim(),
    };
    if (editing) {
      await editScheduleEvent({ ...editing, ...payload });
    } else {
      await addScheduleEvent(payload);
    }
    setShowForm(false);
  };

  const selectedDayEvents = eventsForDate(selectedDate);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            Calendar & Routine Planner
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            School timings, coaching, exams, assignment deadlines, and flexible revision blocks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg">
            {([
              { id: 'monthly', label: 'Monthly' },
              { id: 'weekly', label: 'Weekly Timetable' },
              { id: 'daily', label: 'Daily Schedule' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  subTab === t.id
                    ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Schedule Event
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">
              {editing ? 'Edit / Reschedule Event' : 'Add Routine or Calendar Event'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:underline"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Physics Tuition / Unit Exam"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              >
                {Object.entries(SCHEDULE_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Schedule Type</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as ScheduleRecurrence)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              >
                <option value="once">Specific Date</option>
                <option value="weekly">Weekly Routine</option>
              </select>
            </div>

            {recurrence === 'once' ? (
              <div>
                <label className="block text-xs font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium mb-1">Day of Week</label>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                >
                  {WEEKDAY_NAMES_SHORT.map((d, i) => (
                    <option key={d} value={i}>
                      Every {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
              />
            </div>
          </div>

          <input
            type="text"
            maxLength={350}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes or location (optional)"
            className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold"
            >
              {editing ? 'Update Schedule' : 'Add to Calendar'}
            </button>
          </div>
        </form>
      )}

      {subTab === 'monthly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">
                {formatMonthYear(year, month)}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    month === 0 ? (setYear((y) => y - 1), setMonth(11)) : setMonth((m) => m - 1)
                  }
                  className="p-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    month === 11 ? (setYear((y) => y + 1), setMonth(0)) : setMonth((m) => m + 1)
                  }
                  className="p-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_NAMES_SHORT.map((w) => (
                <div key={w} className="text-center text-xs text-slate-400 font-medium py-1">
                  {w}
                </div>
              ))}
              {Array.from({ length: parseLocalDate(monthKeys[0]).getDay() }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {monthKeys.map((dk) => {
                const evts = eventsForDate(dk);
                const studySec = studySessions
                  .filter((s) => s.dateKey === dk)
                  .reduce((sum, s) => sum + s.durationSeconds, 0);
                const isSelected = dk === selectedDate;
                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => setSelectedDate(dk)}
                    className={`min-h-[72px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#0F172A] dark:border-[#FACC15] bg-[#FAF8F3] dark:bg-slate-800/80'
                        : 'border-[#EFECE4] dark:border-slate-800 hover:bg-[#FAF8F3]/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {Number(dk.slice(8))}
                      </span>
                      {studySec > 0 && (
                        <span className="font-mono text-[10px] text-amber-700 dark:text-[#FACC15] tabular-nums">
                          {formatDurationHM(studySec)}
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 mt-1">
                      {evts.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[10px] truncate font-medium px-1 rounded"
                          style={{
                            backgroundColor: `${SCHEDULE_CATEGORY_COLORS[ev.category]}1A`,
                            color: SCHEDULE_CATEGORY_COLORS[ev.category],
                          }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {evts.length > 2 && (
                        <div className="text-[10px] text-slate-400">+{evts.length - 2} more</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-display font-semibold text-base">Day Agenda</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatReadableDate(selectedDate)}
              </p>
            </div>
            {selectedDayEvents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                No scheduled events on this date.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
                {selectedDayEvents.map((ev) => (
                  <div key={ev.id} className="py-3 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-semibold truncate">{ev.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {ev.startTime}–{ev.endTime} · {SCHEDULE_CATEGORY_LABELS[ev.category]}
                      </div>
                      {ev.notes && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">{ev.notes}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label="Edit event"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteScheduleEvent(ev.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
            const items = scheduleEvents
              .filter((e) => e.recurrence === 'weekly' && e.dayOfWeek === dow)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            return (
              <div
                key={dow}
                className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-3 space-y-3"
              >
                <div className="font-display font-semibold text-sm border-b border-[#E6E0D4] dark:border-slate-800 pb-2">
                  {WEEKDAY_NAMES_SHORT[dow]}
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-400">Open</p>
                ) : (
                  <div className="space-y-2">
                    {items.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2.5 rounded-lg bg-[#FAF8F3] dark:bg-[#0B1120] border border-[#EFECE4] dark:border-slate-800 space-y-1"
                      >
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {ev.startTime}–{ev.endTime}
                        </div>
                        <div className="text-xs font-semibold">{ev.title}</div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-500">
                            {SCHEDULE_CATEGORY_LABELS[ev.category]}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(ev)}
                              className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteScheduleEvent(ev.id)}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'daily' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg">
              Daily Schedule · {formatReadableDate(selectedDate)}
            </h2>
          </div>
          {selectedDayEvents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              Nothing scheduled on this day yet. Click "Schedule Event" to plan school timings,
              tuition, revision blocks, or deadlines.
            </p>
          ) : (
            <div className="divide-y divide-[#E6E0D4] dark:divide-slate-800">
              {selectedDayEvents.map((ev) => (
                <div key={ev.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="font-mono text-sm font-semibold tabular-nums w-28 shrink-0">
                      {ev.startTime}–{ev.endTime}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{ev.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {SCHEDULE_CATEGORY_LABELS[ev.category]} ·{' '}
                        {ev.recurrence === 'weekly' ? 'Recurring Weekly' : 'One-time'}
                        {ev.notes ? ` · ${ev.notes}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="px-2.5 py-1 rounded border border-[#E6E0D4] dark:border-slate-700 text-xs"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteScheduleEvent(ev.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
