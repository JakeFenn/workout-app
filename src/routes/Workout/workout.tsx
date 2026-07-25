import { Link, Navigate, useParams } from 'react-router-dom'
import { Check, ClipboardList, Dumbbell, Moon, Pencil, Plus, Timer } from 'lucide-react'
import { ExerciseCard } from '@/routes/Workout/components/ExerciseCard'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { getTodayWorkoutId, totalSets } from '@/data/workouts'
import { formatLongDate, isoWeekday, isValidISODate, startOfWeekISO } from '@/lib/date'
import { completedSetCount, isSessionComplete } from '@/lib/sessions'
import { useAutoAdvanceExercises } from '@/hooks/useAutoAdvanceExercises'
import { useToday } from '@/hooks/useToday'
import { useWorkout } from '@/queries/workoutQueries'
import { usePlanStore } from '@/store/planStore'
import { useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

/**
 * Serves both the Workout tab (today) and `/day/:date` from the Week tab —
 * the screens are identical apart from a back link, so this stays one
 * component rather than two that drift apart.
 */
export const Workout = () => {
  const { date: dateParam } = useParams()
  const today = useToday()

  const date = dateParam ?? today
  const isToday = date === today
  const weeklyPlan = usePlanStore((s) => s.weeklyPlan)
  const workoutId = getTodayWorkoutId(weeklyPlan, date)
  const planIsEmpty = Object.keys(weeklyPlan).length === 0

  const { data: workout, isPending } = useWorkout(workoutId)
  useAutoAdvanceExercises(date, workout)

  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)
  const completed = useWorkoutStore((s) => completedSetCount(s.sessions[date]))
  const sessionComplete = useWorkoutStore((s) =>
    isSessionComplete(s.sessions[date]),
  )
  const toggleSessionFinished = useWorkoutStore((s) => s.toggleSessionFinished)
  const editLink = `/week/edit/${isoWeekday(date)}`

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
        {planIsEmpty ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <ClipboardList className="text-primary size-6" />
            <p className="mt-3 text-lg font-bold">Build your first workout</p>
            <p className="text-muted-foreground mt-1 text-sm">
              You haven't set anything up yet. We'll walk you through your
              week, day by day — just workout, run, or rest to start.
            </p>
            <Link
              to="/week/setup"
              className="bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Set up your week
            </Link>
          </section>
        ) : workout.kind === 'rest' ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Moon className="text-primary size-6" />
            <p className="mt-3 text-lg font-bold">Nothing scheduled</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Rest, or something light — a walk, mobility work, an easy bike.
              This is when the week's adaptations actually happen.
            </p>
            <Link
              to={editLink}
              className="border-control-border hover:border-primary focus-visible:ring-ring focus-visible:ring-offset-background mt-4 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add a workout
            </Link>
          </section>
        ) : workout.kind === 'run' ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Timer className="text-primary size-6" />
            <p className="mt-3 text-2xl font-bold">
              {workout.durationMinutes} min
            </p>
            <p className="text-muted-foreground text-sm">{workout.effort}</p>

            {/*
              A run has no sets to tick, so without this it could only be
              completed from the Week tab. The accessible name stays constant
              while the visible label changes, so it announces as a toggle
              rather than a button that renamed itself.
            */}
            <button
              type="button"
              onClick={() => toggleSessionFinished(date, workout.id)}
              aria-pressed={sessionComplete}
              aria-label={`${workout.name} complete`}
              className={cn(
                'focus-visible:ring-ring focus-visible:ring-offset-background mt-5 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                sessionComplete
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-control-border hover:border-primary',
              )}
            >
              <Check className="size-4" strokeWidth={3} aria-hidden="true" />
              {sessionComplete ? 'Completed' : 'Mark complete'}
            </button>
            <Link
              to={editLink}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring mt-2 flex w-full items-center justify-center gap-2 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit workout
            </Link>
          </section>
        ) : workout.exercises.length === 0 ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Dumbbell className="text-primary size-6" />
            <p className="mt-3 text-lg font-bold">No exercises yet</p>
            <p className="text-muted-foreground mt-1 text-sm">
              You marked this as a workout day but haven't added exercises.
            </p>
            <Link
              to={editLink}
              className="border-control-border hover:border-primary focus-visible:ring-ring focus-visible:ring-offset-background mt-4 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add exercises
            </Link>
          </section>
        ) : (
          <>
            {workout.exercises.map((exercise, index) => (
              <ExerciseCard
                key={exercise.id}
                date={date}
                workoutId={workout.id}
                exercise={exercise}
                index={index}
              />
            ))}
            <Link
              to={editLink}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex w-full items-center justify-center gap-2 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit workout
            </Link>
          </>
        )}
      </div>
    </>
  )
}
