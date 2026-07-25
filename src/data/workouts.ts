/**
 * Workout plan types and pure helpers. The plan itself (which workout, if
 * any, is assigned to each weekday) is user-owned data living in
 * `store/planStore.ts` — nothing here is static content anymore.
 */

import { addDays, isoWeekday, startOfWeekISO } from '@/lib/date'

export type WorkoutKind = 'gym' | 'run' | 'rest'

export interface Exercise {
  id: string
  name: string
  sets: number
  /** Display string, e.g. "10-12" */
  repRange: string
  /** Default reps logged per set, used to seed the stepper */
  targetReps: number
  /** Default working weight in kg */
  targetWeight: number
  restSeconds: number
}

export interface Workout {
  id: string
  name: string
  kind: WorkoutKind
  /** Sub-heading under the title, e.g. "Lower Body & Push Focus" */
  focus: string
  exercises: Exercise[]
  /** Populated for cardio sessions instead of exercises */
  durationMinutes?: number
  /** e.g. "conversational", "easy pace" */
  effort?: string
}

export interface ScheduledDay {
  /** ISO date, YYYY-MM-DD */
  date: string
  workoutId: string
}

/** Rendered whenever a weekday has no workout assigned. Not user-editable. */
export const REST_WORKOUT: Workout = {
  id: 'rest',
  name: 'Rest',
  kind: 'rest',
  focus: 'Recovery day',
  exercises: [],
}

/** A day's workout id is derived from its weekday slot, never chosen by hand. */
export const dayWorkoutId = (weekday: number): string => `day-${weekday}`

/** Inverse of `dayWorkoutId`; `null` for ids that aren't a day slot (e.g. `'rest'`). */
export const weekdayFromWorkoutId = (id: string): number | null => {
  const match = /^day-([1-7])$/.exec(id)
  return match ? Number(match[1]) : null
}

export type WeeklyPlan = Partial<Record<number, Workout>>

/** Resolves a workout id against the current plan; `'rest'` always resolves. */
export const lookupWorkout = (
  weeklyPlan: WeeklyPlan,
  id: string,
): Workout | undefined => {
  if (id === REST_WORKOUT.id) return REST_WORKOUT
  const weekday = weekdayFromWorkoutId(id)
  return weekday === null ? undefined : weeklyPlan[weekday]
}

/** The Monday-first week containing `todayIso`, with real dates. */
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

/** Whatever the plan calls for on `todayIso` — may well be a rest day. */
export const getTodayWorkoutId = (
  weeklyPlan: WeeklyPlan,
  todayIso: string,
): string => {
  const weekday = isoWeekday(todayIso)
  return weeklyPlan[weekday] ? dayWorkoutId(weekday) : REST_WORKOUT.id
}

/** Weekly session target used by the "This week" stat tile. */
export const weeklySessionTarget = 5

/** Total sets across a workout — the denominator in the "26/26 sets" badge. */
export const totalSets = (workout: Workout): number => {
  return workout.exercises.reduce((sum, ex) => sum + ex.sets, 0)
}
