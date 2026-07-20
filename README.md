# Workout App

Personal 5-day lean-athletic training app. V1 ships hardcoded workout data — no
backend, database, or auth. Same codebase runs as a web app (Vercel) and an iOS
app (Capacitor).

## Stack

React + Vite · TypeScript · Tailwind CSS v4 · shadcn/ui · lucide-react ·
React Router · Zustand · React Query · Capacitor

## Getting started

```bash
npm install
npm run dev
```

## Architecture

State is split three ways, deliberately:

| Concern | Owner | Location |
| --- | --- | --- |
| Workout content (exercises, sets, reps, schedule) | Static typed data | `src/data/workouts.ts` |
| Async/server state | React Query | `src/queries/workoutQueries.ts` |
| Runtime session state (logged sets, completed days) | Zustand, persisted | `src/store/workoutStore.ts` |

There is no API in V1. Every fetcher in `workoutQueries.ts` returns
`Promise.resolve(staticData)`, so swapping in a real endpoint later is a change
inside the fetcher only — query keys and call sites stay identical.

Zustand persists to `localStorage` under the key `workout-session`, so logged
sets survive reloads and app restarts.

### Layout

```
src/
  data/workouts.ts          # hardcoded, typed workout definitions
  store/workoutStore.ts     # Zustand: logged sets, completed days
  queries/workoutQueries.ts # React Query hooks wrapping the static data
  lib/date.ts               # ISO-date parsing/formatting helpers
  components/
    ui/                     # shadcn components (copied in, not a dependency)
    AppShell.tsx            # mobile frame + tab bar
    TabBar.tsx
    ExerciseCard.tsx
    SetRow.tsx              # weight input, reps stepper, completion toggle
    Sparkline.tsx
    ScreenHeader.tsx
    SetsBadge.tsx
  routes/
    Workout.tsx             # today's session
    Week.tsx                # Mon–Sun schedule
    Progress.tsx            # stats, working-weight trend, recent sessions
```

### The training plan

`src/data/workouts.ts` encodes the 5-day plan: Gym A (Mon, lower body + push),
Easy Run (Tue), Gym B (Wed, lower body + pull), Easy Run (Thu), Long Slow Run
(Fri), rest on the weekend. Both gym days are 8 exercises / 26 sets.

Starting weights in the data file are seed defaults only — edit a set's weight
in the app and it persists.

`todayISO` in that file pins the app's notion of "today" so the hardcoded week
and history stay consistent. Replace it with a real date when the app goes live.

## Deployment

### Web (Vercel)

Push to GitHub and connect the repo — Vercel auto-detects Vite, no build config
needed. `vercel.json` adds the SPA rewrite so deep links like `/week` and
`/progress` resolve to `index.html` instead of 404ing.

### iOS (Capacitor)

The iOS platform has not been generated yet — `npx cap add ios` needs macOS with
Xcode and CocoaPods. On a Mac:

```bash
npm run build
npx cap add ios     # first time only
npx cap sync ios
npx cap open ios    # build/submit from Xcode
```

Set your own bundle identifier in `capacitor.config.ts` (currently the
placeholder `com.example.workout`) before submitting.

Capacitor bundles the local `dist/` build into the app; it does not load the
live Vercel URL at runtime.

## Non-goals (V1)

No backend, database, or auth. No user-generated workouts. No native iOS widget
— if added later it's a separate WidgetKit extension in the same Xcode project,
not a rewrite.
