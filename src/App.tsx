import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Flame,
  Grid3X3,
  HeartPulse,
  LayoutDashboard,
  Maximize2,
  Menu,
  Moon,
  NotebookPen,
  Settings,
  Sun,
  Target,
  WifiOff,
  X,
} from 'lucide-react';
import { AuthGateView, OnboardingWizard } from './components/AuthGateView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FocusModeOverlay } from './components/FocusModeOverlay';
import { StudentOsProvider, useStudentOs } from './context/StudentOsContext';
import { NavTab } from './types/studentOs';
import { formatDurationHMS } from './utils/dateUtils';
import { AnalyticsView } from './views/AnalyticsView';
import { CalendarRoutineView } from './views/CalendarRoutineView';
import { DashboardView } from './views/DashboardView';
import { GoalsAchievementsView } from './views/GoalsAchievementsView';
import { HabitsView } from './views/HabitsView';
import { LibraryNotesView } from './views/LibraryNotesView';
import { MonthlyTrackerView } from './views/MonthlyTrackerView';
import { MoodWellbeingView } from './views/MoodWellbeingView';
import { SettingsExportView } from './views/SettingsExportView';
import { StudyTrackerView } from './views/StudyTrackerView';
import { TasksView } from './views/TasksView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'monthly', label: 'Notebook 1–31', icon: Grid3X3 },
  { id: 'habits', label: 'Habits', icon: Flame },
  { id: 'study', label: 'Study', icon: BookOpen },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'mood', label: 'Mood & Health', icon: HeartPulse },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'library', label: 'Journal & Books', icon: NotebookPen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['dashboard', 'monthly', 'study', 'tasks'];

const WorkspaceShell: React.FC = () => {
  const {
    authReady,
    user,
    isLocalMode,
    profile,
    loadingData,
    isOnline,
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    selectedDate,
    setSelectedDate,
    todayKey,
    setFocusMode,
    timer,
    currentTimerSeconds,
    reminderBanner,
    dismissReminder,
  } = useStudentOs();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#090E1A] flex items-center justify-center">
        <div className="text-sm text-slate-500 dark:text-slate-400">Loading STUDENT OS...</div>
      </div>
    );
  }

  if (!user && !isLocalMode) {
    return <AuthGateView />;
  }

  if (loadingData && !profile) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#090E1A] flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-3">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-32 bg-white dark:bg-[#111827] border border-[#E6E0D4] dark:border-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!profile || !profile.onboarded) {
    return <OnboardingWizard />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'monthly':
        return <MonthlyTrackerView />;
      case 'habits':
        return <HabitsView />;
      case 'study':
        return <StudyTrackerView />;
      case 'tasks':
        return <TasksView />;
      case 'mood':
        return <MoodWellbeingView />;
      case 'calendar':
        return <CalendarRoutineView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'goals':
        return <GoalsAchievementsView />;
      case 'library':
        return <LibraryNotesView />;
      case 'settings':
        return <SettingsExportView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#090E1A] text-[#0F172A] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E6E0D4] dark:border-slate-800 bg-white dark:bg-[#0E1525] px-4 py-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <img
              src="/src/assets/images/student_os_emblem_1797333419030.jpg"
              alt="STUDENT OS emblem"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-[#E6E0D4] dark:border-slate-700"
            />
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
              STUDENT OS
            </span>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#FAF8F3] dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E6E0D4] dark:border-slate-800 space-y-2 px-2">
          {timer.status !== 'idle' && (
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className="w-full px-3 py-2 rounded-xl bg-[#0F172A] text-[#FACC15] dark:bg-slate-800 text-xs font-mono tabular-nums flex items-center justify-between"
            >
              <span>Active Timer</span>
              <span>{formatDurationHMS(currentTimerSeconds)}</span>
            </button>
          )}
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {profile?.displayName || 'Student'} ·{' '}
            {!user && isLocalMode ? 'Local Mode' : profile?.gradeLevel || ''}
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 bg-[#FAF8F3]/95 dark:bg-[#090E1A]/95 backdrop-blur border-b border-[#E6E0D4] dark:border-slate-800 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display font-bold text-sm whitespace-nowrap">
              STUDENT OS
            </span>
            <span className="hidden lg:inline text-sm font-display font-semibold truncate">
              {currentNav.label}
            </span>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
                <WifiOff className="w-3.5 h-3.5" />
                Offline sync queued
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Selected date"
              className="px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-800 bg-white dark:bg-[#111827] text-xs font-mono tabular-nums"
            />
            {selectedDate !== todayKey && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayKey)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] dark:border-slate-800 bg-white dark:bg-[#111827] text-xs font-medium whitespace-nowrap"
              >
                Today
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="p-2 rounded-lg border border-[#E6E0D4] dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#FACC15] dark:text-[#0F172A] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Focus Mode
            </button>
          </div>
        </header>

        {reminderBanner && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-white dark:bg-[#111827] border border-[#EAB308] flex items-center justify-between gap-3 text-xs">
            <span>{reminderBanner}</span>
            <button
              type="button"
              onClick={dismissReminder}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-medium shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {renderView()}
        </main>
      </div>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex items-end">
          <div className="w-full bg-white dark:bg-[#111827] rounded-t-2xl p-5 space-y-4 border-t border-[#E6E0D4] dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-base">All Sections</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-xs font-medium ${
                      active
                        ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#FACC15] dark:text-[#0F172A]'
                        : 'border-[#E6E0D4] dark:border-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Navigation (<= 15% mobile height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white dark:bg-[#0E1525] border-t border-[#E6E0D4] dark:border-slate-800 grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active
                  ? 'text-[#0F172A] dark:text-[#FACC15] font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      <FocusModeOverlay />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StudentOsProvider>
        <WorkspaceShell />
      </StudentOsProvider>
    </ErrorBoundary>
  );
}
