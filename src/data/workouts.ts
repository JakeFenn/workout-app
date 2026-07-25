import { addDays, isoWeekday, startOfWeekISO } from '@/lib/date'

export type WorkoutKind = 'gym' | 'run' | 'rest'

export interface Exercise {
  id: string
  name: string
  sets: number
  repRange: string
  targetReps: number
  targetWeight: number
  restSeconds: number
}

export interface Workout {
  id: string
  name: string
  kind: WorkoutKind
  focus: string
  exercises: Exercise[]
  durationMinutes?: number
  effort?: string
}

export interface ScheduledDay {
  date: string
  workoutId: string
}

export const REST_WORKOUT: Workout = {
  id: 'rest',
  name: 'Rest',
  kind: 'rest',
  focus: 'Recovery day',
  exercises: [],
}

export const dayWorkoutId = (weekday: number): string => `day-${weekday}`

export const weekdayFromWorkoutId = (id: string): number | null => {
  const match = /^day-([1-7])$/.exec(id)
  return match ? Number(match[1]) : null
}

export type WeeklyPlan = Partial<Record<number, Workout>>

export const lookupWorkout = (
  weeklyPlan: WeeklyPlan,
  id: string,
): Workout | undefined => {
  if (id === REST_WORKOUT.id) return REST_WORKOUT
  const weekday = weekdayFromWorkoutId(id)
  return weekday === null ? undefined : weeklyPlan[weekday]
}

export const getWeekSchedule = (
  weeklyPlan: WeeklyPlan,
  todayIso: string,
): ScheduledDay[] => {
  const monday = startOfWeekISO(todayIso)
  return Array.from({ length: 7 }, (_, offset) => {
    const date = addDays(monday, offset)
    const weekday = isoWeekday(date)
    return {
      date,
      workoutId: weeklyPlan[weekday] ? dayWorkoutId(weekday) : REST_WORKOUT.id,
    }
  })
}

export const getTodayWorkoutId = (
  weeklyPlan: WeeklyPlan,
  todayIso: string,
): string => {
  const weekday = isoWeekday(todayIso)
  return weeklyPlan[weekday] ? dayWorkoutId(weekday) : REST_WORKOUT.id
}

export const weeklySessionTarget = 5

export const totalSets = (workout: Workout): number => {
  return workout.exercises.reduce((sum, ex) => sum + ex.sets, 0)
}
