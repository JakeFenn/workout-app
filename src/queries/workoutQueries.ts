import { useQuery } from '@tanstack/react-query'
import {
  getWeekSchedule,
  getWorkout,
  weeklySessionTarget,
  type ScheduledDay,
  type Workout,
} from '@/data/workouts'
import { getTodayISO } from '@/lib/date'

/**
 * Wraps the static plan content only; logged sessions live in the Zustand
 * store. No API in V1, so each fetcher resolves static data as a promise —
 * swapping in a real endpoint is a change inside the fetcher alone.
 */
const resolve = <T>(data: T): Promise<T> => {
  return Promise.resolve(data)
}

/** Date-dependent keys carry the day, so crossing midnight misses the cache. */
export const workoutKeys = {
  detail: (id: string) => ['workouts', id] as const,
  week: (today: string) => ['week', today] as const,
  stats: ['stats'] as const,
}

export const useWorkout = (id: string | undefined) => {
  return useQuery<Workout | undefined>({
    queryKey: workoutKeys.detail(id ?? ''),
    queryFn: () => resolve(id ? getWorkout(id) : undefined),
    enabled: Boolean(id),
  })
}

export const useWeekSchedule = (today: string = getTodayISO()) => {
  return useQuery<ScheduledDay[]>({
    queryKey: workoutKeys.week(today),
    queryFn: () => resolve(getWeekSchedule(today)),
  })
}

export interface TrainingStats {
  weeklySessionTarget: number
}

export const useTrainingStats = () => {
  return useQuery<TrainingStats>({
    queryKey: workoutKeys.stats,
    queryFn: () => resolve({ weeklySessionTarget }),
  })
}
