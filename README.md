# STUDENT OS — Your Personal Growth Dashboard

**Study Smart. Build Habits. Understand Yourself. Improve Daily.**

STUDENT OS is an open-source, privacy-first student productivity and personal growth dashboard built with React, TypeScript, Tailwind CSS, and optional Firebase Auth + Cloud Firestore sync. Anyone can start immediately in local browser mode and set custom habits from the very beginning, or sign in with Google for cross-device cloud sync.

## Features

- **Daily Dashboard**: Live digital clock, daily study target progress, study & Pomodoro timer, quick habit checklist, mood check-in, water tracker, and exam countdown.
- **Notebook-Style Monthly Tracker (1–31)**: Physical notebook-inspired habit matrix with aligned Study-Hour and Mood graphs, plus Monthly, Weekly, and Daily views.
- **Customizable Habit Tracker**: Start from scratch or pick starter templates, create custom habits and categories, set daily/weekly/selected-day frequencies, and log Completed, Partial, or Missed without judgment.
- **Academic Study Tracker**: Subject-wise timer, chapter & topic syllabus tracking, revision and difficult-topic flags, homework & exam readiness, and searchable study history.
- **Commitments & Daily Reflection**: Prioritized tasks, unfinished task reasons, rescheduling, and a 5-prompt evening reflection.
- **Mood & Wellbeing**: Multi-daily mood check-ins, monthly mood calendar, trend charts, sleep duration/quality, exercise, breaks, and screen-time awareness.
- **Calendar & Routine Planner**: Monthly calendar, weekly timetable, and daily schedule for school, tuition, exams, assignments, and revision.
- **Analytics, Goals & Library**: Interactive SVG charts, multi-horizon goals with milestones, personal journal, study notes, book reading tracker, and PDF / CSV / JSON backup & restore.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. You can use **Local Mode** immediately without configuring Firebase, or add your own `firebase-applet-config.json` for Google Sign-In and Cloud Firestore sync.

## Scripts

- `npm run dev` — Start development server on port 3000
- `npm run build` — Build production bundle
- `npm run lint` — Typecheck with `tsc --noEmit`

## License

MIT License — see [LICENSE](./LICENSE).
