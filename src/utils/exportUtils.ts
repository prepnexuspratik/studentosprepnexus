import { jsPDF } from 'jspdf';
import {
  BookEntry,
  DailyRecord,
  Goal,
  Habit,
  JournalNote,
  MoodLog,
  ScheduleEvent,
  StudySession,
  Subject,
  SyllabusTopic,
  TaskItem,
  UserProfile,
} from '../types/studentOs';
import { formatDurationHM, formatMinutesHM } from './dateUtils';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsv(val: string | number | boolean): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStudySessionsCSV(sessions: StudySession[]): void {
  const headers = ['Date', 'Subject', 'Duration (min)', 'Type', 'Topics Covered', 'Notes'];
  const rows = sessions.map((s) => [
    s.dateKey,
    s.subjectName,
    Math.round(s.durationSeconds / 60),
    s.sessionType,
    s.topicsCovered,
    s.notes,
  ]);
  const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `student-os-study-sessions-${new Date().toISOString().slice(0, 10)}.csv`
  );
}

export function exportMonthlyReportCSV(
  monthLabel: string,
  dateKeys: string[],
  habits: Habit[],
  recordsByDate: Record<string, DailyRecord>,
  sessions: StudySession[],
  moods: MoodLog[]
): void {
  const headers = [
    'Date',
    'Study Minutes',
    'Habits Completed',
    'Total Scheduled Habits',
    'Sleep Hours',
    'Water Glasses',
    'Exercise Minutes',
    'Screen Time Minutes',
    'Latest Mood',
  ];
  const rows = dateKeys.map((dk) => {
    const rec = recordsByDate[dk];
    const studySec = sessions
      .filter((s) => s.dateKey === dk)
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    const dayMoods = moods.filter((m) => m.dateKey === dk);
    const latestMood = dayMoods.length > 0 ? dayMoods[dayMoods.length - 1].mood : '';
    const activeHabits = habits.filter((h) => !h.archived);
    return [
      dk,
      Math.round(studySec / 60),
      rec?.completedHabitIds.length || 0,
      activeHabits.length,
      rec?.sleepHours ?? '',
      rec?.waterGlasses ?? 0,
      rec?.physicalActivityMinutes ?? 0,
      rec?.screenTimeMinutes ?? 0,
      latestMood,
    ];
  });
  const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `student-os-monthly-${monthLabel.toLowerCase().replace(/\s+/g, '-')}.csv`
  );
}

export function exportFullReportPDF(params: {
  profile: UserProfile;
  monthLabel: string;
  habits: Habit[];
  recordsByDate: Record<string, DailyRecord>;
  sessions: StudySession[];
  tasks: TaskItem[];
  moods: MoodLog[];
  goals: Goal[];
  dateKeys: string[];
}): void {
  const { profile, monthLabel, habits, recordsByDate, sessions, tasks, moods, goals, dateKeys } =
    params;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;

  const addLine = (text: string, size = 10, bold = false, color: [number, number, number] = [15, 23, 42]) => {
    if (y > 780) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, 500);
    doc.text(lines, 48, y);
    y += lines.length * (size + 4) + 4;
  };

  addLine('STUDENT OS — Personal Growth Report', 18, true, [15, 23, 42]);
  addLine(`${profile.displayName} · ${profile.gradeLevel} · ${monthLabel}`, 11, false, [71, 85, 105]);
  y += 8;

  const monthSet = new Set(dateKeys);
  const monthSessions = sessions.filter((s) => monthSet.has(s.dateKey));
  const totalStudySec = monthSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const monthTasks = tasks.filter((t) => monthSet.has(t.dateKey));
  const doneTasks = monthTasks.filter((t) => t.status === 'completed').length;
  const activeHabits = habits.filter((h) => !h.archived);

  let habitDone = 0;
  let habitTotal = 0;
  let sleepSum = 0;
  let sleepDays = 0;
  dateKeys.forEach((dk) => {
    const rec = recordsByDate[dk];
    if (rec) {
      habitDone += rec.completedHabitIds.length;
      habitTotal += activeHabits.length;
      if (rec.sleepHours > 0) {
        sleepSum += rec.sleepHours;
        sleepDays++;
      }
    }
  });

  addLine('Monthly Summary', 13, true);
  addLine(`Total Study Time: ${formatDurationHM(totalStudySec)} across ${monthSessions.length} sessions`);
  addLine(`Daily Study Target: ${formatMinutesHM(profile.dailyStudyTargetMinutes)}`);
  addLine(
    `Habit Consistency: ${habitTotal > 0 ? Math.round((habitDone / habitTotal) * 100) : 0}% (${habitDone}/${habitTotal} logged marks)`
  );
  addLine(
    `Task Completion: ${monthTasks.length > 0 ? Math.round((doneTasks / monthTasks.length) * 100) : 0}% (${doneTasks}/${monthTasks.length} commitments)`
  );
  addLine(
    `Average Sleep: ${sleepDays > 0 ? (sleepSum / sleepDays).toFixed(1) : '—'} hrs/night`
  );
  y += 10;

  // Subject breakdown
  addLine('Study Hours by Subject', 13, true);
  const bySubject: Record<string, number> = {};
  monthSessions.forEach((s) => {
    bySubject[s.subjectName] = (bySubject[s.subjectName] || 0) + s.durationSeconds;
  });
  const subEntries = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
  if (subEntries.length === 0) {
    addLine('No study sessions logged in this month yet.', 10, false, [100, 116, 139]);
  } else {
    subEntries.forEach(([sub, sec]) => {
      addLine(`• ${sub}: ${formatDurationHM(sec)}`);
    });
  }
  y += 10;

  // Goals
  addLine('Active & Completed Goals', 13, true);
  if (goals.length === 0) {
    addLine('No goals recorded yet.', 10, false, [100, 116, 139]);
  } else {
    goals.slice(0, 12).forEach((g) => {
      const doneM = g.milestoneDone.filter(Boolean).length;
      addLine(
        `• [${g.completed ? 'Done' : 'Active'}] ${g.title} (${g.timeframe}${g.milestoneLabels.length ? ` · ${doneM}/${g.milestoneLabels.length} milestones` : ''})`
      );
    });
  }
  y += 10;

  // Recent Mood check-ins
  const monthMoods = moods.filter((m) => monthSet.has(m.dateKey)).slice(-12);
  addLine('Recent Mood Check-ins', 13, true);
  if (monthMoods.length === 0) {
    addLine('No mood entries logged this month.', 10, false, [100, 116, 139]);
  } else {
    monthMoods.forEach((m) => {
      addLine(`• ${m.dateKey} ${m.timeStr} — ${m.mood}${m.note ? `: ${m.note}` : ''}`);
    });
  }

  doc.save(`student-os-report-${monthLabel.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

export function exportFullBackupJSON(payload: {
  profile: UserProfile | null;
  habits: Habit[];
  subjects: Subject[];
  syllabusTopics: SyllabusTopic[];
  dailyRecords: DailyRecord[];
  studySessions: StudySession[];
  tasks: TaskItem[];
  moodLogs: MoodLog[];
  scheduleEvents: ScheduleEvent[];
  goals: Goal[];
  journalNotes: JournalNote[];
  books: BookEntry[];
}): void {
  const json = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'STUDENT OS',
      version: 1,
      ...payload,
    },
    null,
    2
  );
  triggerDownload(
    new Blob([json], { type: 'application/json' }),
    `student-os-backup-${new Date().toISOString().slice(0, 10)}.json`
  );
}
