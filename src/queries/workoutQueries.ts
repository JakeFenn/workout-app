import { useQuery } from '@tanstack/react-query'
import {
  exerciseProgress,
  getWorkout,
  recentSessions,
  streakWeeks,
  weekSchedule,
  weeklySessionTarget,
  workouts,
  type ExerciseProgress,
  type SessionSummary,
  type ScheduledDay,
  type Workout,
} from '@/data/workouts'

/**
 * V1 has no API. Each fetcher resolves the static data as a promise so that
 * swapping in a real endpoint later is a one-line change inside the fetcher —
 * every call site and cache key stays as-is.
 */
function resolve<T>(data: T): Promise<T> {
  return Promise.resolve(data)
}

export const workoutKeys = {
  all: ['workouts'] as const,
  detail: (id: string) => ['workouts', id] as const,
  week: ['week'] as const,
  progress: ['progress'] as const,
  recentSessions: ['recent-sessions'] as const,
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

export function useWeekSchedule() {
  return useQuery<ScheduledDay[]>({
    queryKey: workoutKeys.week,
    queryFn: () => resolve(weekSchedule),
  })
}

export function useExerciseProgress() {
  return useQuery<ExerciseProgress[]>({
    queryKey: workoutKeys.progress,
    queryFn: () => resolve(exerciseProgress),
  })
}

export function useRecentSessions() {
  return useQuery<SessionSummary[]>({
    queryKey: workoutKeys.recentSessions,
    queryFn: () => resolve(recentSessions),
  })
}

export interface TrainingStats {
  weeklySessionTarget: number
  streakWeeks: number
}

export function useTrainingStats() {
  return useQuery<TrainingStats>({
    queryKey: workoutKeys.stats,
    queryFn: () => resolve({ weeklySessionTarget, streakWeeks }),
  })
}
