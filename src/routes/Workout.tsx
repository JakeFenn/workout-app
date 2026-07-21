import { Navigate, useParams } from 'react-router-dom'
import { Moon, Timer } from 'lucide-react'
import { ExerciseCard } from '@/components/ExerciseCard'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { getTodayWorkoutId, totalSets } from '@/data/workouts'
import { formatLongDate, isValidISODate, startOfWeekISO } from '@/lib/date'
import { completedSetCount } from '@/lib/sessions'
import { useAutoAdvanceExercises } from '@/hooks/useAutoAdvanceExercises'
import { useToday } from '@/hooks/useToday'
import { useWorkout } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'

/**
 * Serves both the Workout tab (today) and `/day/:date` from the Week tab —
 * the screens are identical apart from a back link, so this stays one
 * component rather than two that drift apart.
 */
export function Workout() {
  const { date: dateParam } = useParams()
  const today = useToday()

  const date = dateParam ?? today
  const isToday = date === today
  const workoutId = getTodayWorkoutId(date)

  const { data: workout, isPending } = useWorkout(workoutId)
  useAutoAdvanceExercises(date, workout)

  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)
  const completed = useWorkoutStore((s) => completedSetCount(s.sessions[date]))

  // The date comes from the URL, so a hand-typed or stale link could be junk.
  if (dateParam && !isValidISODate(dateParam)) {
    return <Navigate to="/" replace />
  }

  // Storage is async on iOS; rendering before it resolves would flash an empty
  // workout over sets the user already logged.
  if (isPending || !workout || !hasHydrated) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">
        Loading workout…
      </p>
    )
  }

  return (
    <>
      <ScreenHeader
        eyebrow={formatLongDate(date)}
        title={workout.name}
        subtitle={workout.focus}
        // Back to the week this day belongs to, not whichever week is current.
        back={
          isToday
            ? undefined
            : { to: `/week/${startOfWeekISO(date)}`, label: 'Week' }
        }
        badge={
          workout.kind === 'gym' ? (
            <SetsBadge completed={completed} total={totalSets(workout)} />
          ) : undefined
        }
      />

      <div className="space-y-3 px-5 pb-6">
        {workout.kind === 'rest' ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Moon className="text-primary size-6" />
            <p className="mt-3 text-lg font-bold">Nothing scheduled</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Rest, or something light — a walk, mobility work, an easy bike.
              This is when the week's adaptations actually happen.
            </p>
          </section>
        ) : workout.kind === 'run' ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Timer className="text-primary size-6" />
            <p className="mt-3 text-2xl font-bold">
              {workout.durationMinutes} min
            </p>
            <p className="text-muted-foreground text-sm">{workout.effort}</p>
          </section>
        ) : (
          workout.exercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              date={date}
              workoutId={workout.id}
              exercise={exercise}
              index={index}
            />
          ))
        )}
      </div>
    </>
  )
}
