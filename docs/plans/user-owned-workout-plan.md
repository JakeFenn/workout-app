# User-owned, editable workout plan (empty by default)

## Context

The app currently ships one hardcoded plan: `src/data/workouts.ts` exports a static `workouts` array and a static `weeklyPlan` (weekday → workout id) map, baked in at build time. There is no concept of "the user's plan" — only logged session data (sets/reps/weight actually performed) is user-owned, in `src/store/workoutStore.ts`.

Goal: a new user opens the app to an empty plan (no days configured) and builds it day-first — they see the 7 weekdays, pick one, and add a workout directly to that day. There is no separate reusable "workout library" you assign to multiple days; each weekday owns its own workout definition. Unassigned weekdays behave as ordinary Rest days. This is a clean-slate change: the hardcoded demo workouts (Gym A/B, Easy Run, etc.) are removed from the app (recoverable from git history), not preserved as a template or migrated for this device's existing local test data — confirmed with the user.

This plan document itself will also be copied into the repo (`docs/plans/user-owned-workout-plan.md`) once finalized, so it's available later as a reference for building a fuller (e.g. backend-backed) version of this feature.

## Data model changes

**New `src/lib/persistedStorage.ts`** — extract the existing Capacitor-preferences `StateStorage` adapter out of `workoutStore.ts` so both stores can share it safely. Use a `Map<name, value>` for pending writes (not a single `{key,value}` slot), with one shared debounce timer, so a plan-store write scheduled just before a session-store write's timer fires can't silently clobber it. `flushWrites` iterates and clears the map on `visibilitychange`/`pagehide`, same as today.

**New `src/store/planStore.ts`** — a second persisted Zustand store (`name: 'workout-plan'`), same `hasHydrated`/`hydrationError`/`setHydrated` shape as `workoutStore.ts`, holding just:
- `weeklyPlan: Partial<Record<number, Workout>>` — weekday 1(Mon)–7(Sun) → the full `Workout` object for that day, starts `{}` (absence = unassigned = rest). Each stored `Workout` carries `id: `day-${weekday}`` — a stable, weekday-derived id assigned by the store itself, never chosen by the caller.

Actions:
- `setDayWorkout(weekday: number, input: Omit<Workout, 'id'>)` — creates or overwrites that weekday's workout, stamping `id: dayWorkoutId(weekday)`
- `clearDay(weekday: number)` — removes the weekday's entry entirely (back to Rest)

No separate id-indexed workout library, no cross-day assignment, no delete-cascade concerns — a workout only ever exists inside its one weekday slot.

**`src/data/workouts.ts` trimmed** to types (`WorkoutKind`, `Exercise`, `Workout`, `ScheduledDay`) plus pure helpers:
- `REST_WORKOUT: Workout` constant (id `'rest'`, kind `'rest'`, `exercises: []`)
- `totalSets(workout)` — unchanged
- `dayWorkoutId(weekday: number): string` → `` `day-${weekday}` ``, and `weekdayFromWorkoutId(id: string): number | null` (the inverse, parsing back out)
- `lookupWorkout(weeklyPlan, id)` — `id === 'rest'` → `REST_WORKOUT`; else parse the weekday out of `id` and return `weeklyPlan[weekday]`
- `getWeekSchedule(weeklyPlan, todayIso)` — per day, `workoutId: weeklyPlan[weekday] ? dayWorkoutId(weekday) : 'rest'`
- `getTodayWorkoutId(weeklyPlan, todayIso)` — same rule for just today
- Keep `weeklySessionTarget = 5` as a plain constant (not user-editable, out of scope)

Remove the hardcoded `workouts` array and static `weeklyPlan` map.

**`src/store/workoutStore.ts`** — import `capacitorStorage` from the new shared module instead of defining its own copy. `newSession()` resolves the workout via `lookupWorkout(usePlanStore.getState().weeklyPlan, workoutId)` instead of the old static `getWorkout`.

**`src/queries/workoutQueries.ts`** — the "static data behind react-query" abstraction no longer fits mutable state. Replace `useWorkout`/`useWeekSchedule` with plain hooks built on `usePlanStore` selectors, keeping the same `{ data, isPending }` shape (`isPending: !hasHydrated`) so `Week`/`Workout`/`Progress` don't need their loading-gate code touched. **Delete `useTrainingStats` and `workoutKeys` entirely** — `weeklySessionTarget` is a static constant, so `progress.tsx` just imports it directly (it already has a `?? weeklySessionTarget` fallback). Drop the react-query import from this file; leave `main.tsx`'s `QueryClientProvider` in place (harmless, unused, not in scope to remove).

**`src/lib/sessions.ts`** — `sessionsCompletedInWeek`, `chartableExercises`, and `streakWeeks` (which calls `sessionsCompletedInWeek` in a loop, so it must thread the param too) gain a `weeklyPlan: Partial<Record<number, Workout>>` parameter and use `lookupWorkout` instead of importing the old static `getWorkout`.

## Fixing non-reactive plan reads

Several places currently call plan-lookup functions directly in a render body, fine when data was static but now needs to be a store subscription so edits reflect live:

- **`src/routes/Workout/workout.tsx`** — `getTodayWorkoutId(date)` → `usePlanStore(s => s.weeklyPlan)` selector feeding the (now-parameterized) helper.
- **`src/routes/Progress/progress.tsx`** — same fix for `getTodayWorkoutId`, plus the recent-sessions loop's `getWorkout(session.workoutId)` → live `lookupWorkout(weeklyPlan, ...)` (existing `if (!sessionWorkout) return null` guard already covers the undefined case). Also add `weeklyPlan` to the stats `useMemo`'s dependency array alongside `[sessions, target, today]` — currently missing it would mean charts/streak go stale after a plan edit.
- **`src/routes/Week/components/DayRow.tsx`** — `getWorkout(day.workoutId)` → `usePlanStore` selector via `lookupWorkout`.

## Hydration correctness (real bug, not a nicety)

`newSession()` snapshots `plannedSetCount`/`plannedExerciseCount` once, at first interaction. If a user's first tap lands before `planStore` finishes its async Capacitor-preferences read, the lookup returns `undefined`, `plannedSetCount` gets baked in as `0`, and that session can never register as complete-by-sets again — permanent, silent corruption for that day. `workout.tsx` and `week.tsx` already gate rendering on `isPending || !hasHydrated`; make sure the reworked `useWorkout`/`useWeekSchedule` `isPending` genuinely reflects `planStore.hasHydrated` (not hardcoded `false` just because the store is "synchronous"), so both stores are hydrated before any set-mutating action can run.

**`src/components/AppShell.tsx`** — the hydration-error banner currently only checks `workoutStore`'s `hydrationError`. Surface `planStore`'s too — a failed plan read risks silently wiping a user-built plan, at least as serious as a failed session read.

## New screens (day-first flow)

**`src/routes/Plan/plan.tsx`** (new 4th tab, route `/plan`):
- Just the 7 weekdays (Mon–Sun), each a tappable row showing its current state: "Rest" if unassigned, or the workout's name + a short summary (kind, exercise count / duration) if assigned.
- Tapping a row navigates to `/plan/day/:weekday`.
- Empty state when `Object.keys(weeklyPlan).length === 0`: a short "Nothing planned yet — tap a day to add a workout" hint above the weekday list (the list itself still renders, since picking a day *is* the entry point — no separate empty-state screen needed here).

**`src/routes/Plan/components/DayEditor.tsx`** (route `/plan/day/:weekday`, replaces the earlier library-editor design):
- If the weekday is unassigned: prompt to add a workout — kind picker (`gym` | `run`), then the relevant fields.
- If assigned: same form, pre-filled, for editing in place, plus a "Clear day (set to Rest)" action (`clearDay`).
- Gym → name, focus, repeating exercise-row list (name/sets/repRange/targetReps/targetWeight/restSeconds), "+ Add exercise" (new `Exercise.id` via `crypto.randomUUID()` at add-time — no draft/real id reconciliation needed), remove-row filters by `id` never index, minimum 1 exercise to save.
- Run → name, focus, durationMinutes, effort.
- Numeric inputs use the same local-draft/commit-on-blur pattern already established in `SetRow.tsx` (`useState<string|null>` draft, parse on blur) — binding straight to `Number(...)` reproduces the exact "clearing the field becomes 0" bug that pattern exists to avoid.
- Keep both gym-only and run-only fields in local component state while editing (don't drop one on a kind toggle), but construct the saved payload conditionally by kind so a switched-kind workout doesn't persist stale cross-kind fields.
- Save → `setDayWorkout(weekday, payload)`, navigate to `/plan`.

**`src/App.tsx`** — add `/plan` and `/plan/day/:weekday` routes.
**`src/components/TabBar.tsx`** — add a 4th tab (icon distinct from `Dumbbell`/`CalendarDays`/`BarChart3` already in use, e.g. `ListChecks`), `grid-cols-3` → `grid-cols-4`.

## Empty-state UX

**`src/routes/Workout/workout.tsx`** — add an onboarding check, independent of `isToday` (a brand-new user could land on `/day/:date` too): `Object.keys(usePlanStore(s => s.weeklyPlan)).length === 0`. Because `lookupWorkout` always resolves to `REST_WORKOUT` when nothing's assigned, the existing `!workout` loading guard won't naturally catch "nothing configured at all" — this needs its own explicit check, shown *instead of* the generic Rest card: "Build your first workout" + CTA linking to `/plan`.

**`src/routes/Week/week.tsx`** — optional small banner when `weeklyPlan` is empty, pointing at `/plan`, for discoverability from the tab where every day would otherwise just read "Rest" with no explanation.

## Noted for later: progressive overload

Not in scope for this change, but flagged so the design doesn't box it out: a future requirement is the ability to "progress" a workout — permanently bump an exercise's `targetWeight`/`targetReps` over time (an edit mode), rather than only re-entering them fresh each session. The `DayEditor` built here already edits exactly those fields (`targetWeight`, `targetReps`, etc.) on a day's exercises, so it's the natural home for that later — no architectural rework anticipated, just a future enhancement to the same screen (e.g. a quick "+2.5kg to all working sets" action, or surfacing last session's logged weight as a suggested new target).

## Explicitly deferred (not bugs, not addressed by this change)

- Auto-advance (`useAutoAdvanceExercises.ts`) can mis-fire an auto-collapse if a day's workout is edited while that exact day's session is open elsewhere — low probability, matches existing per-day-key auto-advance design.
- Orphaned `LoggedSet`/`exerciseExpanded` entries after an exercise is removed or a day is cleared — consistent with the codebase's existing "sessions are point-in-time snapshots, not live-derived from the plan" philosophy (already documented in `progress.tsx`), not a regression.
- Stale `session.plannedSetCount` on the Week-tab in-progress label after a same-day plan edit — same existing snapshot philosophy.
- Reassigning or clearing a weekday changes how a **past already-logged day** renders (`dayStatus` checks `workout.kind === 'rest'` before `session.finishedAt`) — pre-existing architecture (day-keyed sessions + weekday-templated plan), now user-reachable instead of only reachable via a code deploy.
- No migration of this device's existing local session history against the old hardcoded ids — confirmed clean-slate with the user.
- No cross-day reuse/duplication (e.g. "copy Monday's workout to Thursday") — explicitly out of scope per the day-first, no-shared-library design.

## Verification

- `npm run build` (runs `tsc -b` then `vite build`) to confirm the type changes across `data/workouts.ts`, `sessions.ts`, `workoutQueries.ts`, and every call site compile.
- `npm run dev`, then in-browser (clear local storage / Capacitor Preferences first to simulate a genuinely new user):
  1. Confirm Workout tab shows the "Build your first workout" empty state, Week tab shows all-Rest (+ banner if implemented), Plan tab shows its 7-day list with the "nothing planned yet" hint.
  2. Tap a weekday, create a gym workout with 2+ exercises, save, confirm it now appears on that weekday in Week and (if it's today) on the Workout tab, and that sets can be logged and completion toggles correctly.
  3. Tap a different weekday, create a run workout, confirm the run-specific UI (duration/effort + mark-complete button) renders correctly on that day.
  4. Edit a day's workout (add/remove an exercise), confirm the app doesn't crash and reflects the change live.
  5. Clear a day back to Rest, confirm it falls back cleanly with no dangling reference.
  6. Kill/reload the page mid-way to confirm both stores rehydrate correctly (plan + logged sets both survive a refresh).
- Copy the finalized version of this plan document into `docs/plans/user-owned-workout-plan.md` in the repo.
