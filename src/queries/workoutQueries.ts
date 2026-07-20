import { useQuery } from '@tanstack/react-query'
import {
  getWeekSchedule,
  getWorkout,
  weeklySessionTarget,
  workouts,
  type ScheduledDay,
  type Workout,
} from '@/data/workouts'
import { getTodayISO } from '@/lib/date'

/**
 * React Query owns the static plan content only — exercises, the weekly
 * schedule, targets. Logged sessions are user state and live in the Zustand
 * store; derivations over them are in `lib/sessions.ts`.
 *
 * There is no API in V1, so each fetcher resolves static data as a promise.
 * Swapping in a real endpoint later is a change inside the fetcher alone —
 * query keys and call sites stay identical.
 */
function resolve<T>(data: T): Promise<T> {
  return Promise.resolve(data)
}

/**
 * Date-dependent queries carry the day in their key, so crossing midnight with
 * the app open produces a cache miss and refetches rather than serving
 * yesterday's week.
 */
export const workoutKeys = {
  all: ['workouts'] as const,
  detail: (id: string) => ['workouts', id] as const,
  week: (today: string) => ['week', today] as const,
  stats: ['stats'] as const,
}

export function useWorkouts() {
  return useQuery<Workout[]>({
    queryKey: workoutKeys.all,
    queryFn: () => resolve(workouts),
  })
}

export function useWorkout(id: string | undefined) {
  return useQuery<Workout | undefined>({
    queryKey: workoutKeys.detail(id ?? ''),
    queryFn: () => resolve(id ? getWorkout(id) : undefined),
    enabled: Boolean(id),
  })
}

export function useWeekSchedule(today: string = getTodayISO()) {
  return useQuery<ScheduledDay[]>({
    queryKey: workoutKeys.week(today),
    queryFn: () => resolve(getWeekSchedule(today)),
  })
}

export interface TrainingStats {
  weeklySessionTarget: number
}

export function useTrainingStats() {
  return useQuery<TrainingStats>({
    queryKey: workoutKeys.stats,
    queryFn: () => resolve({ weeklySessionTarget }),
  })
}
