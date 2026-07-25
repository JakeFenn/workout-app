import { useMemo } from 'react'
import {
  getWeekSchedule,
  lookupWorkout,
  type ScheduledDay,
  type Workout,
} from '@/data/workouts'
import { getTodayISO } from '@/lib/date'
import { usePlanStore } from '@/store/planStore'

export const useWorkout = (id: string | undefined): { data: Workout | undefined; isPending: boolean } => {
  const hasHydrated = usePlanStore((s) => s.hasHydrated)
  const workout = usePlanStore((s) => (id ? lookupWorkout(s.weeklyPlan, id) : undefined))
  return { data: workout, isPending: !hasHydrated }
}

export const useWeekSchedule = (
  today: string = getTodayISO(),
): { data: ScheduledDay[] | undefined; isPending: boolean } => {
  const hasHydrated = usePlanStore((s) => s.hasHydrated)
  const weeklyPlan = usePlanStore((s) => s.weeklyPlan)
  const schedule = useMemo(
    () => getWeekSchedule(weeklyPlan, today),
    [weeklyPlan, today],
  )
  return { data: schedule, isPending: !hasHydrated }
}
