import { useEffect, useRef } from 'react'
import type { Workout } from '@/data/workouts'
import { useWorkoutStore } from '@/store/workoutStore'
import { isExerciseComplete } from '@/lib/sessions'

/** Long enough to see the final set turn green before the card closes. */
const AUTO_ADVANCE_DELAY_MS = 700

/**
 * Collapses a finished exercise and opens the next unfinished one. Fires only
 * on the transition into complete, so reopening a card by hand isn't undone.
 */
export const useAutoAdvanceExercises = (
  date: string,
  workout: Workout | undefined,
) => {
  const session = useWorkoutStore((s) => s.sessions[date])
  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)
  const setExerciseExpanded = useWorkoutStore((s) => s.setExerciseExpanded)

  // Exercises already complete as of the previous render, so we can diff.
  const seenComplete = useRef<Set<string> | null>(null)
  const trackedKey = useRef<string | undefined>(undefined)
  const timers = useRef<number[]>([])

  useEffect(() => {
    // Wait for storage: a baseline taken while sessions is empty would make
    // every logged exercise look newly complete once hydration lands.
    if (!hasHydrated || !workout || workout.kind !== 'gym') return

    const complete = new Set(
      workout.exercises
        .filter((ex) => isExerciseComplete(session, ex.id, ex.sets))
        .map((ex) => ex.id),
    )

    // First run for this workout/day: record the baseline, don't advance.
    const key = `${date}:${workout.id}`
    if (seenComplete.current === null || trackedKey.current !== key) {
      seenComplete.current = complete
      trackedKey.current = key
      return
    }

    const previous = seenComplete.current
    seenComplete.current = complete

    for (const [index, exercise] of workout.exercises.entries()) {
      if (!complete.has(exercise.id) || previous.has(exercise.id)) continue

      const timer = window.setTimeout(() => {
        // Re-check live state: a set may have been unticked during the pause.
        const current = useWorkoutStore.getState().sessions[date]
        if (!isExerciseComplete(current, exercise.id, exercise.sets)) return

        setExerciseExpanded(workout.id, exercise.id, false)

        const next = workout.exercises
          .slice(index + 1)
          .find(
            (candidate) =>
              !isExerciseComplete(current, candidate.id, candidate.sets),
          )
        if (next) setExerciseExpanded(workout.id, next.id, true)
      }, AUTO_ADVANCE_DELAY_MS)

      timers.current.push(timer)
    }
  }, [date, workout, session, hasHydrated, setExerciseExpanded])

  // Cancel anything still pending if the screen goes away mid-delay.
  useEffect(() => {
    const pending = timers.current
    return () => {
      for (const timer of pending) window.clearTimeout(timer)
    }
  }, [])
}
