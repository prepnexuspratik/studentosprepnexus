import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, Check, Clock, Minus, Plus, Trash2, X } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { TaskItem, TaskPriority, TaskStatus } from '../types/studentOs';
import { addDays } from '../utils/dateUtils';

export const TasksView: React.FC = () => {
  const {
    tasks,
    subjects,
    selectedDate,
    dailyRecords,
    addTask,
    editTask,
    deleteTask,
    updateDailyWellbeing,
  } = useStudentOs();

  const [viewFilter, setViewFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [deadline, setDeadline] = useState('20:00');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [subjectTag, setSubjectTag] = useState('');
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({});

  // Daily reflection state
  const rec = dailyRecords[selectedDate];
  const [accomplished, setAccomplished] = useState('');
  const [improve, setImprove] = useState('');
  const [distracted, setDistracted] = useState('');
  const [learned, setLearned] = useState('');
  const [tomorrowPriority, setTomorrowPriority] = useState('');
  const [reflectionSavedMsg, setReflectionSavedMsg] = useState('');

  useEffect(() => {
    setAccomplished(rec?.reflectionAccomplished || '');
    setImprove(rec?.reflectionImprove || '');
    setDistracted(rec?.reflectionDistracted || '');
    setLearned(rec?.reflectionLearned || '');
    setTomorrowPriority(rec?.reflectionTomorrowPriority || '');
    setReflectionSavedMsg('');
  }, [selectedDate, rec]);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dateKey === selectedDate)
        .sort((a, b) => {
          const order: Record<TaskPriority, number> = { High: 0, Medium: 1, Low: 2 };
          return order[a.priority] - order[b.priority];
        }),
    [tasks, selectedDate]
  );

  const pendingTasks = useMemo(
    () => dayTasks.filter((t) => t.status !== 'completed'),
    [dayTasks]
  );
  const completedTasks = useMemo(
    () => dayTasks.filter((t) => t.status === 'completed'),
    [dayTasks]
  );

  const visibleTasks =
    viewFilter === 'pending'
      ? pendingTasks
      : viewFilter === 'completed'
        ? completedTasks
        : dayTasks;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addTask({
      dateKey: selectedDate,
      title: title.trim(),
      priority,
      deadline,
      estimatedMinutes,
      status: 'pending',
      unfinishedReason: '',
      subjectTag,
    });
    setTitle('');
  };

  const setStatus = (task: TaskItem, status: TaskStatus) => {
    void editTask({ ...task, status });
  };

  const saveReason = (task: TaskItem) => {
    const reason = reasonDrafts[task.id] ?? task.unfinishedReason;
    void editTask({ ...task, unfinishedReason: reason });
  };

  const handleReschedule = (task: TaskItem) => {
    const targetDate = rescheduleDates[task.id] || addDays(selectedDate, 1);
    void editTask({
      ...task,
      dateKey: targetDate,
      status: 'pending',
    });
  };

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDailyWellbeing(selectedDate, {
      reflectionAccomplished: accomplished,
      reflectionImprove: improve,
      reflectionDistracted: distracted,
      reflectionLearned: learned,
      reflectionTomorrowPriority: tomorrowPriority,
    });
    setReflectionSavedMsg('Reflection saved');
    setTimeout(() => setReflectionSavedMsg(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            Daily Commitments & Reflection
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {completedTasks.length} completed · {pendingTasks.length} pending for {selectedDate}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg self-start">
          {([
            { id: 'pending', label: `Pending (${pendingTasks.length})` },
            { id: 'completed', label: `Completed (${completedTasks.length})` },
            { id: 'all', label: `All (${dayTasks.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewFilter === tab.id
                  ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Commitment Form */}
      <form
        onSubmit={handleAddTask}
        className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium mb-1">Commitment / Task</label>
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Complete Physics chapter 3 numericals"
            className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Deadline</label>
          <input
            type="time"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium mb-1">Min</label>
          <input
            type="number"
            min={5}
            max={480}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            className="w-full px-2.5 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
          />
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <select
            value={subjectTag}
            onChange={(e) => setSubjectTag(e.target.value)}
            className="w-full px-2 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs"
            aria-label="Subject tag"
          >
            <option value="">General</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold shrink-0"
            aria-label="Add commitment"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tasks List */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl divide-y divide-[#E6E0D4] dark:divide-slate-800">
          {visibleTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No commitments in this view.
            </div>
          ) : (
            visibleTasks.map((task) => {
              const isUnfinished =
                task.status === 'not_completed' || task.status === 'partial';
              const reasonVal = reasonDrafts[task.id] ?? task.unfinishedReason;
              const reschedVal = rescheduleDates[task.id] || addDays(selectedDate, 1);

              return (
                <div key={task.id} className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div
                        className={`text-sm font-semibold ${
                          task.status === 'completed' ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                        <span
                          className={
                            task.priority === 'High'
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : task.priority === 'Medium'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : ''
                          }
                        >
                          {task.priority} priority
                        </span>
                        {task.subjectTag && <span>· {task.subjectTag}</span>}
                        {task.deadline && (
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            · <Clock className="w-3 h-3" /> {task.deadline}
                          </span>
                        )}
                        <span className="font-mono tabular-nums">· {task.estimatedMinutes}m</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setStatus(task, task.status === 'completed' ? 'pending' : 'completed')
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                          task.status === 'completed'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-[#E6E0D4] dark:border-slate-700'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Done
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStatus(task, task.status === 'partial' ? 'pending' : 'partial')
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                          task.status === 'partial'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'border-[#E6E0D4] dark:border-slate-700'
                        }`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                        Partial
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStatus(
                            task,
                            task.status === 'not_completed' ? 'pending' : 'not_completed'
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                          task.status === 'not_completed'
                            ? 'bg-slate-700 text-white border-slate-700'
                            : 'border-[#E6E0D4] dark:border-slate-700'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        Unfinished
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {(isUnfinished || task.unfinishedReason) && (
                    <div className="pt-2 border-t border-[#EFECE4] dark:border-slate-800 space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          maxLength={400}
                          value={reasonVal}
                          onChange={(e) =>
                            setReasonDrafts((p) => ({ ...p, [task.id]: e.target.value }))
                          }
                          placeholder="Reason why it remained unfinished (no judgment, just clarity)..."
                          className="flex-1 px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => saveReason(task)}
                          className="px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Save Reason
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Reschedule to:</span>
                        <input
                          type="date"
                          value={reschedVal}
                          onChange={(e) =>
                            setRescheduleDates((p) => ({ ...p, [task.id]: e.target.value }))
                          }
                          className="px-2 py-1 rounded border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleReschedule(task)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] font-medium"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          Move Task
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Daily Reflection */}
        <form
          onSubmit={handleSaveReflection}
          className="lg:col-span-5 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg">Daily Reflection</h2>
            {reflectionSavedMsg && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {reflectionSavedMsg}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              What did I accomplish today?
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={accomplished}
              onChange={(e) => setAccomplished(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">What could I improve?</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={improve}
              onChange={(e) => setImprove(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">What distracted me?</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={distracted}
              onChange={(e) => setDistracted(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">What did I learn?</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              What is my priority tomorrow?
            </label>
            <input
              type="text"
              maxLength={500}
              value={tomorrowPriority}
              onChange={(e) => setTomorrowPriority(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold hover:opacity-90"
          >
            Save Reflection for {selectedDate}
          </button>
        </form>
      </div>
    </div>
  );
};
