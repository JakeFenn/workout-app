/**
 * V1 workout content: hardcoded and typed. No backend.
 * Everything here is static structure — runtime progress lives in the Zustand store.
 */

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

export interface ProgressPoint {
  /** ISO date of the session */
  date: string
  weight: number
}

export interface ExerciseProgress {
  exerciseId: string
  exerciseName: string
  unit: 'kg'
  history: ProgressPoint[]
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

/** The current training week, Monday-first. */
export const weekSchedule: ScheduledDay[] = [
  { date: '2026-07-20', workoutId: 'gym-a' },
  { date: '2026-07-21', workoutId: 'easy-run' },
  { date: '2026-07-22', workoutId: 'gym-b' },
  { date: '2026-07-23', workoutId: 'easy-run' },
  { date: '2026-07-24', workoutId: 'long-run' },
  { date: '2026-07-25', workoutId: 'rest' },
  { date: '2026-07-26', workoutId: 'rest' },
]

/**
 * V1 has no clock-driven scheduling — the app renders a fixed "today" so the
 * hardcoded week and history always line up. Swap for a real date later.
 */
export const todayISO = '2026-07-20'

/** Which workout the app opens to on the Workout tab. */
export const todayWorkoutId = 'gym-a'

/** Weekly session target used by the "This week" stat tile. */
export const weeklySessionTarget = 5

/** Consecutive weeks hitting the target. */
export const streakWeeks = 6

export const exerciseProgress: ExerciseProgress[] = [
  {
    exerciseId: 'goblet-squat',
    exerciseName: 'Goblet Squat',
    unit: 'kg',
    history: [
      { date: '2026-06-01', weight: 12 },
      { date: '2026-06-08', weight: 12 },
      { date: '2026-06-15', weight: 14 },
      { date: '2026-06-22', weight: 16 },
      { date: '2026-06-29', weight: 16 },
      { date: '2026-07-06', weight: 18 },
      { date: '2026-07-13', weight: 20 },
      { date: '2026-07-20', weight: 20 },
    ],
  },
]

export interface SessionSummary {
  id: string
  workoutId: string
  date: string
}

/** Most recent completed sessions, newest first. */
export const recentSessions: SessionSummary[] = [
  { id: 's-1', workoutId: 'long-run', date: '2026-07-17' },
  { id: 's-2', workoutId: 'easy-run', date: '2026-07-16' },
  { id: 's-3', workoutId: 'gym-b', date: '2026-07-15' },
  { id: 's-4', workoutId: 'gym-a', date: '2026-07-13' },
]

export function getWorkout(id: string): Workout | undefined {
  return workouts.find((w) => w.id === id)
}

/** Total sets across a workout — the denominator in the "26/26 sets" badge. */
export function totalSets(workout: Workout): number {
  return workout.exercises.reduce((sum, ex) => sum + ex.sets, 0)
}
