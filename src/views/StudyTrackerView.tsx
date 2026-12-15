import React, { useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, Clock, Play, Plus, Search, Trash2 } from 'lucide-react';
import { StudyTimerCard } from '../components/StudyTimerCard';
import { useStudentOs } from '../context/StudentOsContext';
import { Subject, TopicStatus } from '../types/studentOs';
import { formatDurationHM, formatMinutesHM, getWeekDateKeys } from '../utils/dateUtils';

export const StudyTrackerView: React.FC = () => {
  const {
    subjects,
    syllabusTopics,
    studySessions,
    selectedDate,
    startTimer,
    addSubject,
    deleteSubject,
    addSyllabusTopic,
    editSyllabusTopic,
    deleteSyllabusTopic,
    logStudySession,
    deleteStudySession,
  } = useStudentOs();

  const [activeSubTab, setActiveSubTab] = useState<'subjects' | 'syllabus' | 'history'>('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | 'revision' | 'difficult' | 'homework' | 'exam'>('all');

  // New subject form
  const [showSubForm, setShowSubForm] = useState(false);
  const [subName, setSubName] = useState('');
  const [subColor, setSubColor] = useState('#2563EB');
  const [subDailyMin, setSubDailyMin] = useState(45);

  // Manual study session form
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessSubjectId, setSessSubjectId] = useState(subjects[0]?.id || '');
  const [sessDate, setSessDate] = useState(selectedDate);
  const [sessMinutes, setSessMinutes] = useState(45);
  const [sessTopics, setSessTopics] = useState('');
  const [sessNotes, setSessNotes] = useState('');

  // New topic form
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [topSubjectId, setTopSubjectId] = useState(subjects[0]?.id || '');
  const [topChapter, setTopChapter] = useState('');
  const [topName, setTopName] = useState('');
  const [topNotes, setTopNotes] = useState('');

  const weekKeys = useMemo(() => new Set(getWeekDateKeys(selectedDate)), [selectedDate]);

  const subjectStats = useMemo(() => {
    return subjects.map((s) => {
      const todaySec = studySessions
        .filter((ses) => ses.subjectId === s.id && ses.dateKey === selectedDate)
        .reduce((sum, ses) => sum + ses.durationSeconds, 0);
      const weekSec = studySessions
        .filter((ses) => ses.subjectId === s.id && weekKeys.has(ses.dateKey))
        .reduce((sum, ses) => sum + ses.durationSeconds, 0);
      const subTopics = syllabusTopics.filter((t) => t.subjectId === s.id);
      const completedTopics = subTopics.filter((t) => t.status === 'completed').length;
      const syllabusPct =
        subTopics.length > 0 ? Math.round((completedTopics / subTopics.length) * 100) : 0;
      return {
        subject: s,
        todayMin: Math.round(todaySec / 60),
        weekMin: Math.round(weekSec / 60),
        topicCount: subTopics.length,
        completedTopics,
        syllabusPct,
      };
    });
  }, [subjects, studySessions, selectedDate, weekKeys, syllabusTopics]);

  const filteredTopics = useMemo(() => {
    return syllabusTopics.filter((t) => {
      if (selectedSubjectId !== 'all' && t.subjectId !== selectedSubjectId) return false;
      if (topicFilter === 'revision') return t.needsRevision;
      if (topicFilter === 'difficult') return t.isDifficult;
      if (topicFilter === 'homework') return !t.homeworkDone;
      if (topicFilter === 'exam') return !t.examPrepared;
      return true;
    });
  }, [syllabusTopics, selectedSubjectId, topicFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return studySessions.filter((s) => {
      if (selectedSubjectId !== 'all' && s.subjectId !== selectedSubjectId) return false;
      if (!q) return true;
      return (
        s.subjectName.toLowerCase().includes(q) ||
        s.topicsCovered.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        s.dateKey.includes(q)
      );
    });
  }, [studySessions, selectedSubjectId, historySearch]);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    await addSubject({
      name: subName.trim(),
      color: subColor,
      dailyTargetMinutes: subDailyMin,
      weeklyTargetMinutes: subDailyMin * 6,
    });
    setSubName('');
    setShowSubForm(false);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const sub = subjects.find((s) => s.id === (sessSubjectId || subjects[0]?.id));
    if (!sub || sessMinutes <= 0) return;
    await logStudySession({
      dateKey: sessDate,
      subjectId: sub.id,
      subjectName: sub.name,
      durationSeconds: sessMinutes * 60,
      topicsCovered: sessTopics.trim() || `${sub.name} study block`,
      notes: sessNotes.trim(),
      sessionType: 'manual',
    });
    setSessTopics('');
    setSessNotes('');
    setShowSessionForm(false);
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const subId = topSubjectId || subjects[0]?.id;
    if (!subId || !topChapter.trim() || !topName.trim()) return;
    await addSyllabusTopic({
      subjectId: subId,
      chapterName: topChapter.trim(),
      topicName: topName.trim(),
      status: 'not_started',
      needsRevision: false,
      isDifficult: false,
      homeworkDone: false,
      examPrepared: false,
      notes: topNotes.trim(),
    });
    setTopName('');
    setTopNotes('');
    setShowTopicForm(false);
  };

  const getSubjectName = (id: string) =>
    subjects.find((s) => s.id === id)?.name || 'Subject';

  return (
    <div className="space-y-6">
      {/* Header + Sub-navigation */}
      <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">Academic Study Tracker</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Subject timers, syllabus chapters, revision flags, and full session history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg">
            {([
              { id: 'subjects', label: 'Subjects & Timer' },
              { id: 'syllabus', label: 'Syllabus & Revision' },
              { id: 'history', label: 'Study History' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeSubTab === tab.id
                    ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSessionForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Session
          </button>
        </div>
      </div>

      {/* Manual Study Session Form */}
      {showSessionForm && (
        <form
          onSubmit={handleCreateSession}
          className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Record Study Session</h2>
            <button
              type="button"
              onClick={() => setShowSessionForm(false)}
              className="text-xs text-slate-500 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Subject</label>
              <select
                value={sessSubjectId || subjects[0]?.id || ''}
                onChange={(e) => setSessSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                value={sessDate}
                onChange={(e) => setSessDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={720}
                value={sessMinutes}
                onChange={(e) => setSessMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Chapter / Topic Covered</label>
              <input
                type="text"
                maxLength={250}
                value={sessTopics}
                onChange={(e) => setSessTopics(e.target.value)}
                placeholder="e.g. Organic Nomenclature"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes on what was learned</label>
            <textarea
              rows={2}
              maxLength={1400}
              value={sessNotes}
              onChange={(e) => setSessNotes(e.target.value)}
              placeholder="Key takeaways, formulas, or questions to revisit..."
              className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-sm font-semibold"
            >
              Save Study Session
            </button>
          </div>
        </form>
      )}

      {activeSubTab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <StudyTimerCard />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg">Subjects & Targets</h2>
              <button
                type="button"
                onClick={() => setShowSubForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-white dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Subject
              </button>
            </div>

            {showSubForm && (
              <form
                onSubmit={handleCreateSubject}
                className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Daily Target (min)</label>
                  <input
                    type="number"
                    min={15}
                    max={360}
                    value={subDailyMin}
                    onChange={(e) => setSubDailyMin(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={subColor}
                    onChange={(e) => setSubColor(e.target.value)}
                    className="w-9 h-9 rounded border border-[#E6E0D4] dark:border-slate-700 cursor-pointer"
                    aria-label="Subject color"
                  />
                  <button
                    type="submit"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {subjectStats.map(({ subject, todayMin, weekMin, topicCount, syllabusPct }) => {
                const dailyPct =
                  subject.dailyTargetMinutes > 0
                    ? Math.min(100, Math.round((todayMin / subject.dailyTargetMinutes) * 100))
                    : 0;
                const weeklyPct =
                  subject.weeklyTargetMinutes > 0
                    ? Math.min(100, Math.round((weekMin / subject.weeklyTargetMinutes) * 100))
                    : 0;

                return (
                  <div
                    key={subject.id}
                    className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: subject.color }}
                        />
                        <h3 className="font-display font-semibold text-sm truncate">
                          {subject.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startTimer(subject.id, '')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FAF8F3] dark:bg-slate-800 border border-[#E6E0D4] dark:border-slate-700 text-xs font-medium hover:bg-[#FACC15] hover:text-[#0F172A] transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Study
                        </button>
                        {subjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => void deleteSubject(subject.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            aria-label={`Remove ${subject.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        <span>Today: {formatMinutesHM(todayMin)}</span>
                        <span>Target {formatMinutesHM(subject.dailyTargetMinutes)} ({dailyPct}%)</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${dailyPct}%`, backgroundColor: subject.color }}
                        />
                      </div>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 font-mono tabular-nums pt-1">
                        <span>Week: {formatMinutesHM(weekMin)} / {formatMinutesHM(subject.weeklyTargetMinutes)}</span>
                        <span>{weeklyPct}%</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                        Syllabus: {topicCount > 0 ? `${syllabusPct}% (${topicCount} topics)` : 'No topics added'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'syllabus' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs font-medium"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-[#F2EDE2] dark:bg-slate-800 rounded-lg overflow-x-auto">
                {([
                  { id: 'all', label: 'All Topics' },
                  { id: 'revision', label: 'Needs Revision' },
                  { id: 'difficult', label: 'Difficult Topics' },
                  { id: 'homework', label: 'Pending Homework' },
                  { id: 'exam', label: 'Exam Prep Left' },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTopicFilter(f.id)}
                    className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap shrink-0 ${
                      topicFilter === f.id
                        ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#FACC15] font-medium'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowTopicForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Chapter / Topic
            </button>
          </div>

          {showTopicForm && (
            <form
              onSubmit={handleCreateTopic}
              className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Subject</label>
                  <select
                    value={topSubjectId || subjects[0]?.id || ''}
                    onChange={(e) => setTopSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Chapter Name</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={topChapter}
                    onChange={(e) => setTopChapter(e.target.value)}
                    placeholder="e.g. Chapter 4: Thermodynamics"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Topic Name</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={topName}
                    onChange={(e) => setTopName(e.target.value)}
                    placeholder="e.g. First Law & Enthalpy"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
                  />
                </div>
              </div>
              <input
                type="text"
                maxLength={800}
                value={topNotes}
                onChange={(e) => setTopNotes(e.target.value)}
                placeholder="Notes / key formulas (optional)"
                className="w-full px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTopicForm(false)}
                  className="px-4 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold"
                >
                  Save Topic
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl divide-y divide-[#E6E0D4] dark:divide-slate-800">
            {filteredTopics.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No syllabus topics match this view. Add chapters and topics to track syllabus
                progress, homework, exam prep, and difficult topics.
              </div>
            ) : (
              filteredTopics.map((topic) => (
                <div
                  key={topic.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {getSubjectName(topic.subjectId)} · {topic.chapterName}
                    </div>
                    <div className="text-sm font-semibold">{topic.topicName}</div>
                    {topic.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">{topic.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={topic.status}
                      onChange={(e) =>
                        void editSyllabusTopic({
                          ...topic,
                          status: e.target.value as TopicStatus,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs font-medium"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        void editSyllabusTopic({ ...topic, needsRevision: !topic.needsRevision })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        topic.needsRevision
                          ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                          : 'border-[#E6E0D4] dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      Revise
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void editSyllabusTopic({ ...topic, isDifficult: !topic.isDifficult })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        topic.isDifficult
                          ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                          : 'border-[#E6E0D4] dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      Difficult
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void editSyllabusTopic({ ...topic, homeworkDone: !topic.homeworkDone })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        topic.homeworkDone
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                          : 'border-[#E6E0D4] dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      HW Done
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void editSyllabusTopic({ ...topic, examPrepared: !topic.examPrepared })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        topic.examPrepared
                          ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A]'
                          : 'border-[#E6E0D4] dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      Exam Ready
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteSyllabusTopic(topic.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      aria-label="Delete topic"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'history' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search study history by subject, topic, date, or notes..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-sm"
              />
            </div>

            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E6E0D4] dark:border-slate-700 bg-[#FAF8F3] dark:bg-[#0B1120] text-xs font-medium"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No study sessions match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6E0D4] dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3 font-medium">Date</th>
                    <th className="py-2.5 pr-3 font-medium">Subject</th>
                    <th className="py-2.5 pr-3 font-medium">Topics & Notes</th>
                    <th className="py-2.5 pr-3 font-medium text-right">Duration</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-slate-800">
                  {filteredHistory.map((ses) => (
                    <tr key={ses.id} className="hover:bg-[#FAF8F3]/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 pr-3 font-mono tabular-nums whitespace-nowrap">
                        {ses.dateKey}
                      </td>
                      <td className="py-3 pr-3 font-medium whitespace-nowrap">
                        {ses.subjectName}
                      </td>
                      <td className="py-3 pr-3 max-w-md">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {ses.topicsCovered || 'Focused study'}
                        </div>
                        {ses.notes && (
                          <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                            {ses.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        {formatDurationHM(ses.durationSeconds)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void deleteStudySession(ses.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Delete session"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
