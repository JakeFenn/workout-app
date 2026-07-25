import { useMemo } from 'react'
import {
  getWeekSchedule,
  lookupWorkout,
  type ScheduledDay,
  type Workout,
} from '@/data/workouts'
import { getTodayISO } from '@/lib/date'
import { usePlanStore } from '@/store/planStore'

/**
 * Plan data now lives in a reactive local store (no real fetch involved), so
 * these are plain selector hooks rather than react-query — but they keep the
 * `{ data, isPending }` shape so screens built against that contract don't
 * need to change. `isPending` mirrors `planStore`'s hydration, which matters:
 * a mutation that fires before hydration completes can permanently corrupt
 * that day's session (see `newSession` in `workoutStore.ts`).
 */

export const useWorkout = (id: string | undefined): { data: Workout | undefined; isPending: boolean } => {
  const hasHydrated = usePlanStore((s) => s.hasHydrated)
  const workout = usePlanStore((s) => (id ? lookupWorkout(s.weeklyPlan, id) : undefined))
  return { data: workout, isPending: !hasHydrated }
}

export const useWeekSchedule = (
  today: string = getTodayISO(),
): { data: ScheduledDay[] | undefined; isPending: boolean } => {
  const hasHydrated = usePlanStore((s) => s.hasHydrated)
  // `weeklyPlan` itself is a stable reference (zustand only replaces it on a
  // real mutation), so this selector is safe. Deriving the schedule array
  // *inside* the selector isn't — `getWeekSchedule` allocates a new array on
  // every call, and a selector whose result changes reference every render
  // makes `useSyncExternalStore` re-render forever. Doing that derivation in
  // `useMemo` instead keeps it stable across renders where nothing changed.
  const weeklyPlan = usePlanStore((s) => s.weeklyPlan)
  const schedule = useMemo(
    () => getWeekSchedule(weeklyPlan, today),
    [weeklyPlan, today],
  )
  return { data: schedule, isPending: !hasHydrated }
}
