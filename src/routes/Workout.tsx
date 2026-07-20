import { Moon, Timer } from 'lucide-react'
import { ExerciseCard } from '@/components/ExerciseCard'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { getTodayWorkoutId, totalSets } from '@/data/workouts'
import { formatLongDate } from '@/lib/date'
import { completedSetCount } from '@/lib/sessions'
import { useAutoAdvanceExercises } from '@/hooks/useAutoAdvanceExercises'
import { useToday } from '@/hooks/useToday'
import { useWorkout } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'

export function Workout() {
  const today = useToday()
  const workoutId = getTodayWorkoutId(today)

  const { data: workout, isPending } = useWorkout(workoutId)
  useAutoAdvanceExercises(today, workout)

  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)
  const completed = useWorkoutStore((s) => completedSetCount(s.sessions[today]))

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
        eyebrow={formatLongDate(today)}
        title={workout.name}
        subtitle={workout.focus}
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
              date={today}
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
