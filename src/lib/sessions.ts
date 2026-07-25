import { lookupWorkout, totalSets, type WeeklyPlan, type Workout } from '@/data/workouts'
import { addDays, startOfWeekISO } from '@/lib/date'

export interface LoggedSet {
  exerciseId: string
  setIndex: number
  weight: number
  reps: number
  completed: boolean
}

export interface Session {
  date: string
  workoutId: string
  sets: Record<string, LoggedSet>
  startedAt: string
  finishedAt?: string
  plannedSetCount: number
  plannedExerciseCount: number
}

export const setKey = (exerciseId: string, setIndex: number) => {
  return `${exerciseId}:${setIndex}`
}

export const exerciseKey = (workoutId: string, exerciseId: string) => {
  return `${workoutId}:${exerciseId}`
}

export const completedSetCount = (session: Session | undefined): number => {
  if (!session) return 0
  return Object.values(session.sets).filter((s) => s.completed).length
}

export const completedSetCountForExercise = (
  session: Session | undefined,
  exerciseId: string,
): number => {
  if (!session) return 0
  return Object.values(session.sets).filter(
    (s) => s.exerciseId === exerciseId && s.completed,
  ).length
}

export const isCountComplete = (completed: number, total: number): boolean => {
  return total > 0 && completed >= total
}

export const isExerciseComplete = (
  session: Session | undefined,
  exerciseId: string,
  setCount: number,
): boolean => {
  if (!session || setCount <= 0) return false
  for (let i = 0; i < setCount; i++) {
    if (!session.sets[setKey(exerciseId, i)]?.completed) return false
  }
  return true
}

export const isSessionComplete = (session: Session | undefined): boolean => {
  return Boolean(session?.finishedAt)
}

export const completedSessions = (
  sessions: Record<string, Session>,
): Session[] => {
  return Object.values(sessions)
    .filter(isSessionComplete)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export const sessionsCompletedInWeek = (
  sessions: Record<string, Session>,
  weekStartISO: string,
  weeklyPlan: WeeklyPlan,
): number => {
  let count = 0
  for (let offset = 0; offset < 7; offset++) {
    const session = sessions[addDays(weekStartISO, offset)]
    if (
      session &&
      isSessionComplete(session) &&
      lookupWorkout(weeklyPlan, session.workoutId)?.kind !== 'rest'
    ) {
      count++
    }
  }
  return count
}

export const streakWeeks = (
  sessions: Record<string, Session>,
  target: number,
  todayISO: string,
  weeklyPlan: WeeklyPlan,
): number => {
  let weekStart = startOfWeekISO(todayISO)
  let streak = 0

  if (sessionsCompletedInWeek(sessions, weekStart, weeklyPlan) >= target) streak++
  weekStart = addDays(weekStart, -7)

  for (let i = 0; i < 520; i++) {
    if (sessionsCompletedInWeek(sessions, weekStart, weeklyPlan) < target) break
    streak++
    weekStart = addDays(weekStart, -7)
  }

  return streak
}

export interface ExerciseHistoryPoint {
  date: string
  weight: number
}

export interface ExerciseHistory {
  exerciseId: string
  exerciseName: string
  unit: 'kg'
  points: ExerciseHistoryPoint[]
}

export const exerciseHistory = (
  sessions: Record<string, Session>,
  exerciseId: string,
  exerciseName: string,
): ExerciseHistory => {
  const points: ExerciseHistoryPoint[] = []

  for (const session of Object.values(sessions)) {
    const weights = Object.values(session.sets)
      .filter((s) => s.exerciseId === exerciseId && s.completed)
      .map((s) => s.weight)
    if (weights.length > 0) {
      points.push({ date: session.date, weight: Math.max(...weights) })
    }
  }

  points.sort((a, b) => a.date.localeCompare(b.date))
  return { exerciseId, exerciseName, unit: 'kg', points }
}

export const chartableExercises = (
  sessions: Record<string, Session>,
  weeklyPlan: WeeklyPlan,
): ExerciseHistory[] => {
  const names = new Map<string, string>()
  const points = new Map<string, ExerciseHistoryPoint[]>()

  for (const session of Object.values(sessions)) {
    for (const exercise of lookupWorkout(weeklyPlan, session.workoutId)?.exercises ?? []) {
      names.set(exercise.id, exercise.name)
    }

    const heaviest = new Map<string, number>()
    for (const set of Object.values(session.sets)) {
      if (!set.completed) continue
      const best = heaviest.get(set.exerciseId)
      if (best === undefined || set.weight > best) {
        heaviest.set(set.exerciseId, set.weight)
      }
    }
    for (const [exerciseId, weight] of heaviest) {
      const list = points.get(exerciseId) ?? []
      list.push({ date: session.date, weight })
      points.set(exerciseId, list)
    }
  }

  return [...points]
    .filter(([, list]) => list.length >= 2)
    .map(([exerciseId, list]) => ({
      exerciseId,
      exerciseName: names.get(exerciseId) ?? exerciseId,
      unit: 'kg' as const,
      points: list.sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .sort((a, b) => b.points.length - a.points.length)
}

export type DayStatus =
  | { kind: 'rest'; label: string }
  | { kind: 'complete'; label: string }
  | { kind: 'inProgress'; label: string }
  | { kind: 'today'; label: string }
  | { kind: 'missed'; label: string }
  | { kind: 'upcoming'; label: string }

export const dayStatus = (
  session: Session | undefined,
  workout: Workout,
  date: string,
  today: string,
): DayStatus => {
  if (workout.kind === 'rest') return { kind: 'rest', label: workout.focus }
  if (isSessionComplete(session)) {
    return { kind: 'complete', label: 'Completed' }
  }

  const logged = completedSetCount(session)
  if (workout.kind === 'gym' && logged > 0) {
    const planned = session?.plannedSetCount ?? totalSets(workout)
    return { kind: 'inProgress', label: `${logged}/${planned} sets` }
  }

  if (date === today) return { kind: 'today', label: 'Today' }
  if (date < today) return { kind: 'missed', label: 'Missed' }
  return { kind: 'upcoming', label: 'Upcoming' }
}
