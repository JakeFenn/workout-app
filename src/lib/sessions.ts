import type { Session } from '@/store/workoutStore'
import { getWorkout } from '@/data/workouts'
import { addDays, startOfWeekISO } from '@/lib/date'

/** Sets actually ticked off, ignoring ones merely touched. */
export function completedSetCount(session: Session | undefined): number {
  if (!session) return 0
  return Object.values(session.sets).filter((s) => s.completed).length
}

export function completedSetCountForExercise(
  session: Session | undefined,
  exerciseId: string,
): number {
  if (!session) return 0
  return Object.values(session.sets).filter(
    (s) => s.exerciseId === exerciseId && s.completed,
  ).length
}

/**
 * Completion is stored, not re-derived: the store stamps `finishedAt` when the
 * last set is ticked and clears it when one is unticked. Reading it here rather
 * than recomputing against the current plan is what keeps a later edit to
 * `workouts.ts` from retroactively un-completing past sessions.
 */
export function isSessionComplete(session: Session | undefined): boolean {
  return Boolean(session?.finishedAt)
}

/** Completed sessions, newest first. */
export function completedSessions(
  sessions: Record<string, Session>,
): Session[] {
  return Object.values(sessions)
    .filter(isSessionComplete)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function sessionsCompletedInWeek(
  sessions: Record<string, Session>,
  weekStartISO: string,
): number {
  let count = 0
  for (let offset = 0; offset < 7; offset++) {
    const session = sessions[addDays(weekStartISO, offset)]
    if (
      session &&
      isSessionComplete(session) &&
      getWorkout(session.workoutId)?.kind !== 'rest'
    ) {
      count++
    }
  }
  return count
}

/**
 * Consecutive weeks hitting the session target, counting back from today.
 *
 * The current week is only counted if it has already hit the target — a week
 * still in progress neither adds to the streak nor breaks it, otherwise the
 * number would collapse to zero every Monday morning.
 */
export function streakWeeks(
  sessions: Record<string, Session>,
  target: number,
  todayISO: string,
): number {
  let weekStart = startOfWeekISO(todayISO)
  let streak = 0

  if (sessionsCompletedInWeek(sessions, weekStart) >= target) streak++
  weekStart = addDays(weekStart, -7)

  // Bounded so a corrupt store can't spin forever.
  for (let i = 0; i < 520; i++) {
    if (sessionsCompletedInWeek(sessions, weekStart) < target) break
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

/**
 * Working weight per session for one exercise, oldest first. Uses the heaviest
 * completed set of the day, which is the number you'd quote as "what I lifted".
 */
export function exerciseHistory(
  sessions: Record<string, Session>,
  exerciseId: string,
  exerciseName: string,
): ExerciseHistory {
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

/**
 * The lift with the most recorded sessions — the one the user has actually been
 * training, rather than a hardcoded favourite. Undefined until there are at
 * least two sessions to draw a line between.
 */
export function headlineExerciseHistory(
  sessions: Record<string, Session>,
): ExerciseHistory | undefined {
  const names = new Map<string, string>()
  for (const session of Object.values(sessions)) {
    const workout = getWorkout(session.workoutId)
    if (!workout) continue
    for (const exercise of workout.exercises) names.set(exercise.id, exercise.name)
  }

  let best: ExerciseHistory | undefined
  for (const [id, name] of names) {
    const history = exerciseHistory(sessions, id, name)
    if (history.points.length < 2) continue
    if (!best || history.points.length > best.points.length) best = history
  }
  return best
}
