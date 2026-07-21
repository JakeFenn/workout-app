/**
 * V1 workout content: hardcoded and typed. No backend.
 * Everything here is static structure — runtime progress lives in the Zustand store.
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

export const workouts: Workout[] = [
  {
    id: 'gym-a',
    name: 'Gym A',
    kind: 'gym',
    focus: 'Lower Body & Push Focus',
    exercises: [
      {
        id: 'goblet-squat',
        name: 'Goblet Squat (dumbbell)',
        sets: 4,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 20,
        restSeconds: 90,
      },
      {
        id: 'db-rdl',
        name: 'Dumbbell Romanian Deadlift',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 24,
        restSeconds: 90,
      },
      {
        id: 'seated-db-shoulder-press',
        name: 'Seated Dumbbell Shoulder Press',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 14,
        restSeconds: 90,
      },
      {
        id: 'db-bicep-curl',
        name: 'Dumbbell Bicep Curl',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 12,
        restSeconds: 60,
      },
      {
        id: 'machine-chest-press',
        name: 'Machine Chest Press',
        sets: 4,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 35,
        restSeconds: 90,
      },
      {
        id: 'lat-pulldown',
        name: 'Lat Pulldown',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 40,
        restSeconds: 90,
      },
      {
        id: 'triceps-pushdown',
        name: 'Triceps Pushdown (cable)',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 25,
        restSeconds: 60,
      },
      {
        id: 'plank',
        name: 'Plank',
        sets: 3,
        repRange: '30-45 sec',
        targetReps: 45,
        targetWeight: 0,
        restSeconds: 45,
      },
    ],
  },
  {
    id: 'gym-b',
    name: 'Gym B',
    kind: 'gym',
    focus: 'Lower Body & Pull Focus',
    exercises: [
      {
        id: 'leg-press',
        name: 'Leg Press',
        sets: 4,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 80,
        restSeconds: 90,
      },
      {
        id: 'seated-cable-row',
        name: 'Seated Cable Row',
        sets: 4,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 40,
        restSeconds: 90,
      },
      {
        id: 'face-pull',
        name: 'Face Pulls',
        sets: 3,
        repRange: '12-15',
        targetReps: 15,
        targetWeight: 20,
        restSeconds: 60,
      },
      {
        id: 'incline-db-press',
        name: 'Incline Dumbbell Press',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 16,
        restSeconds: 90,
      },
      {
        id: 'db-walking-lunge',
        name: 'Dumbbell Walking Lunges',
        sets: 3,
        repRange: '10/leg',
        targetReps: 10,
        targetWeight: 12,
        restSeconds: 90,
      },
      {
        id: 'hammer-curl',
        name: 'Hammer Curl (dumbbell)',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 12,
        restSeconds: 60,
      },
      {
        id: 'overhead-triceps-ext',
        name: 'Overhead Triceps Extension (dumbbell)',
        sets: 3,
        repRange: '10-12',
        targetReps: 12,
        targetWeight: 14,
        restSeconds: 60,
      },
      {
        id: 'dead-bug',
        name: 'Dead Bug',
        sets: 3,
        repRange: '10/side',
        targetReps: 10,
        targetWeight: 0,
        restSeconds: 45,
      },
    ],
  },
  {
    id: 'easy-run',
    name: 'Easy Run',
    kind: 'run',
    focus: 'Recovery / Aerobic Base',
    exercises: [],
    durationMinutes: 25,
    effort: 'conversational',
  },
  {
    id: 'long-run',
    name: 'Long Slow Run',
    kind: 'run',
    focus: 'Endurance & Aerobic Capacity',
    exercises: [],
    durationMinutes: 40,
    effort: 'easy pace',
  },
  {
    id: 'rest',
    name: 'Rest',
    kind: 'rest',
    focus: 'Recovery day',
    exercises: [],
  },
]

/**
 * The plan repeats weekly, so it's stored by ISO weekday (1 = Monday … 7 =
 * Sunday) rather than as fixed dates. Real calendar dates get layered on at
 * read time by `getWeekSchedule`.
 */
export const weeklyPlan: Record<number, string> = {
  1: 'gym-a',
  2: 'easy-run',
  3: 'gym-b',
  4: 'easy-run',
  5: 'long-run',
  6: 'rest',
  7: 'rest',
}

/** The Monday-first week containing `todayIso`, with real dates. */
export const getWeekSchedule = (todayIso: string): ScheduledDay[] => {
  const monday = startOfWeekISO(todayIso)
  return Array.from({ length: 7 }, (_, offset) => {
    const date = addDays(monday, offset)
    return { date, workoutId: weeklyPlan[isoWeekday(date)] }
  })
}

/** Whatever the plan calls for on `todayIso` — may well be a rest day. */
export const getTodayWorkoutId = (todayIso: string): string => {
  return weeklyPlan[isoWeekday(todayIso)]
}

/** Weekly session target used by the "This week" stat tile. */
export const weeklySessionTarget = 5

// Indexed once at module load. `getWorkout` is called per day inside the streak
// walk, which can span hundreds of weeks — a linear scan there multiplies out.
const workoutsById: Record<string, Workout> = Object.fromEntries(
  workouts.map((workout) => [workout.id, workout]),
)

export const getWorkout = (id: string): Workout | undefined => {
  return workoutsById[id]
}

/** Total sets across a workout — the denominator in the "26/26 sets" badge. */
export const totalSets = (workout: Workout): number => {
  return workout.exercises.reduce((sum, ex) => sum + ex.sets, 0)
}
