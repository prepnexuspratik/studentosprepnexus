import React, { useMemo, useState } from 'react';
import { Award, Check, Plus, Trash2 } from 'lucide-react';
import { useStudentOs } from '../context/StudentOsContext';
import { Goal, GoalTimeframe } from '../types/studentOs';

const TIMEFRAMES: GoalTimeframe[] = [
  'Daily',
  'Weekly',
  'Monthly',
  'Academic',
  'Personal',
  'Reading',
  'Skill',
];

export const GoalsAchievementsView: React.FC = () => {
  const {
    goals,
    studySessions,
    dailyRecords,
    books,
    syllabusTopics,
    addGoal,
    editGoal,
    deleteGoal,
  } = useStudentOs();

  const [filter, setFilter] = useState<'All' | GoalTimeframe>('All');
  const [title, setTitle] = useState('');
  const [timeframe, setTimeframe] = useState<GoalTimeframe>('Weekly');
  const [targetDate, setTargetDate] = useState('');
  const [milestonesText, setMilestonesText] = useState('');

  // Healthy, sustainable achievement milestones (never rewards unhealthy overworking!)
  const badges = useMemo(() => {
    const distinctStudyDays = new Set(studySessions.map((s) => s.dateKey)).size;
    const healthySleepDays = Object.values(dailyRecords).filter(
      (r) => r.sleepHours >= 7 && r.sleepHours <= 9.5
    ).length;
    const reflectionDays = Object.values(dailyRecords).filter(
      (r) => r.reflectionAccomplished.trim().length > 0 || r.reflectionLearned.trim().length > 0
    ).length;
    const completedTopics = syllabusTopics.filter((t) => t.status === 'completed').length;
    const completedBooks = books.filter((b) => b.status === 'completed').length;
    const completedGoals = goals.filter((g) => g.completed).length;

    return [
      {
        title: 'Steady Learner',
        desc: 'Studied with focus across 5+ distinct days',
        unlocked: distinctStudyDays >= 5,
        progress: `${Math.min(5, distinctStudyDays)}/5 days`,
      },
      {
        title: 'Balanced Rest',
        desc: 'Logged 7–9.5 hours of sleep on 5+ nights',
        unlocked: healthySleepDays >= 5,
        progress: `${Math.min(5, healthySleepDays)}/5 nights`,
      },
      {
        title: 'Self-Reflector',
        desc: 'Completed 3+ thoughtful daily reflections',
        unlocked: reflectionDays >= 3,
        progress: `${Math.min(3, reflectionDays)}/3 days`,
      },
      {
        title: 'Concept Master',
        desc: 'Marked 5+ syllabus topics as completed',
        unlocked: completedTopics >= 5,
        progress: `${Math.min(5, completedTopics)}/5 topics`,
      },
      {
        title: 'Book Finisher',
        desc: 'Completed reading a full book in your tracker',
        unlocked: completedBooks >= 1,
        progress: `${Math.min(1, completedBooks)}/1 book`,
      },
      {
        title: 'Milestone Keeper',
        desc: 'Achieved 1+ personal or academic goal',
        unlocked: completedGoals >= 1,
        progress: `${Math.min(1, completedGoals)}/1 goal`,
      },
    ];
  }, [studySessions, dailyRecords, syllabusTopics, books, goals]);

  const filteredGoals = useMemo(
    () => (filter === 'All' ? goals : goals.filter((g) => g.timeframe === filter)),
    [goals, filter]
  );

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const labels = milestonesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 15);
    await addGoal({
      title: title.trim(),
      timeframe,
      targetDate,
      completed: false,
      milestoneLabels: labels,
      milestoneDone: labels.map(() => false),
    });
    setTitle('');
    setMilestonesText('');
  };

  const toggleMilestone = (goal: Goal, idx: number) => {
    const nextDone = goal.milestoneDone.map((v, i) => (i === idx ? !v : v));
    const allDone = nextDone.length > 0 && nextDone.every(Boolean);
    void editGoal({
      ...goal,
      milestoneDone: nextDone,
      completed: allDone ? true : goal.completed,
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5">
        <h1 className="font-display text-xl sm:text-2xl font-bold">Goals & Achievements</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Set structured milestones across academics, reading, and skills — celebrating steady, healthy progress.
        </p>
      </div>

      {/* Healthy Achievement Badges */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Personal Milestones</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((b) => (
            <div
              key={b.title}
              className={`p-4 rounded-xl border transition-colors ${
                b.unlocked
                  ? 'border-[#EAB308] bg-[#FEFCE8]/60 dark:bg-amber-950/20 dark:border-[#FACC15]/50'
                  : 'border-[#E6E0D4] dark:border-slate-800 bg-[#FAF8F3]/60 dark:bg-[#0B1120]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display font-semibold text-sm">
                  <Award
                    className={`w-4 h-4 ${
                      b.unlocked ? 'text-[#CA8A04] dark:text-[#FACC15]' : 'text-slate-400'
                    }`}
                  />
                  <span>{b.title}</span>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {b.progress}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Add Goal + Goals List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateGoal}
          className="lg:col-span-5 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h2 className="font-display font-semibold text-base">Create a New Goal</h2>
          <div>
            <label className="block text-xs font-medium mb-1">Goal Title</label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish Trigonometry & Mock Tests"
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category / Horizon</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as GoalTimeframe)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              >
                {TIMEFRAMES.map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Milestones (one per line, optional)
            </label>
            <textarea
              rows={3}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder={'Read chapter notes\nSolve 20 exercises\nReview mistakes'}
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Goal
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...TIMEFRAMES] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setFilter(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                  filter === tf
                    ? 'bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A]'
                    : 'bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {filteredGoals.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No goals in this category yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGoals.map((goal) => {
                const doneCount = goal.milestoneDone.filter(Boolean).length;
                const totalM = goal.milestoneLabels.length;
                const pct = totalM > 0 ? Math.round((doneCount / totalM) * 100) : goal.completed ? 100 : 0;

                return (
                  <div
                    key={goal.id}
                    className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {goal.timeframe}
                          {goal.targetDate ? ` · Target ${goal.targetDate}` : ''}
                        </div>
                        <h3
                          className={`font-display font-semibold text-base ${
                            goal.completed ? 'line-through text-slate-400' : ''
                          }`}
                        >
                          {goal.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void editGoal({ ...goal, completed: !goal.completed })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                            goal.completed
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'border-[#E6E0D4] dark:border-slate-700'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {goal.completed ? 'Achieved' : 'Mark Done'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteGoal(goal.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>Progress</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#EAB308] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {totalM > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {goal.milestoneLabels.map((lbl, idx) => {
                          const done = Boolean(goal.milestoneDone[idx]);
                          return (
                            <button
                              key={`${goal.id}-m-${idx}`}
                              type="button"
                              onClick={() => toggleMilestone(goal, idx)}
                              className="w-full flex items-center gap-2.5 text-left text-xs py-1 hover:opacity-80"
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                                  done
                                    ? 'bg-emerald-600 text-white'
                                    : 'border border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {done && <Check className="w-3 h-3" />}
                              </span>
                              <span className={done ? 'line-through text-slate-400' : ''}>
                                {lbl}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
