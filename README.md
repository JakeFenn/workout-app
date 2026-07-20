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
| Async state over static content | React Query | `src/queries/workoutQueries.ts` |
| Logged sessions + UI state | Zustand, persisted | `src/store/workoutStore.ts` |
| Derivations over sessions (streak, history) | Pure functions | `src/lib/sessions.ts` |

There is no API in V1. Every fetcher in `workoutQueries.ts` returns
`Promise.resolve(staticData)`, so swapping in a real endpoint later is a change
inside the fetcher only — query keys and call sites stay identical. React Query
owns the *plan* only; logged sessions are user state and live in Zustand.

### How training data is stored

Sessions are keyed by date and never overwritten:

```ts
sessions: Record<string /* YYYY-MM-DD */, {
  date: string
  workoutId: string
  sets: Record<`${exerciseId}:${setIndex}`, LoggedSet>
  startedAt: string
  finishedAt?: string
}>
```

A set gets an entry as soon as it's touched — adjusting a weight before lifting
it is normal — so `completed` is what marks it done, not mere presence.

Everything on the Progress tab is derived from these records by
`src/lib/sessions.ts`: the weekly count, the streak, the working-weight trend,
recent sessions. Nothing there is hardcoded.

Persistence goes through `@capacitor/preferences`, which is **UserDefaults on
iOS** — included in device backups and not evicted under storage pressure,
unlike WKWebView's `localStorage`, which iOS treats as discardable cache. On the
web it falls back to `localStorage` automatically. Because that storage is
async, the store exposes `hasHydrated` and screens gate on it rather than
flashing an empty workout over logged sets.

Completion is stored on the session (`finishedAt`), never re-derived from the
plan — so editing `workouts.ts` later cannot retroactively un-complete a
session, and `plannedSetCount` / `plannedExerciseCount` keep past days readable
against the plan that produced them.

### Backup

There's no backend, so the device holds the only copy. "Export my data" at the
bottom of the Progress tab writes a JSON file of every session and set, using
the iOS share sheet where available and a download link otherwise. The export is
flattened to rows rather than the store's internal map, so it survives a change
of storage engine and opens in a spreadsheet.

### Layout

```
src/
  data/workouts.ts          # hardcoded, typed workout definitions
  store/workoutStore.ts     # Zustand: date-keyed sessions + UI state
  queries/workoutQueries.ts # React Query hooks wrapping the static plan
  hooks/
    useAutoAdvanceExercises.ts  # collapse a finished exercise, open the next
  lib/
    date.ts                 # local-calendar date helpers
    sessions.ts             # derive streak/history/counts from sessions
    export.ts               # JSON backup of all logged data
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

The plan is stored as a recurring weekly template (`weeklyPlan`, keyed by ISO
weekday) with real calendar dates layered on at read time, so the app always
shows the current week. Date handling is local-calendar throughout —
`toISODate` deliberately avoids `toISOString()`, which converts to UTC and
would roll the day over early for anyone east of Greenwich.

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
