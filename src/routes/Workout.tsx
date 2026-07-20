import { Timer } from 'lucide-react'
import { ExerciseCard } from '@/components/ExerciseCard'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { todayISO, todayWorkoutId, totalSets } from '@/data/workouts'
import { formatLongDate } from '@/lib/date'
import { useWorkout } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'

export function Workout() {
  const { data: workout, isPending } = useWorkout(todayWorkoutId)
  const completed = useWorkoutStore((s) =>
    Object.entries(s.loggedSets).filter(
      ([key, value]) => key.startsWith(`${todayWorkoutId}:`) && value.completed,
    ).length,
  )

  if (isPending || !workout) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">
        Loading workout…
      </p>
    )
  }

  return (
    <>
      <ScreenHeader
        eyebrow={formatLongDate(todayISO)}
        title={workout.name}
        subtitle={workout.focus}
        badge={
          workout.kind === 'gym' ? (
            <SetsBadge completed={completed} total={totalSets(workout)} />
          ) : undefined
        }
      />

      <div className="space-y-3 px-5 pb-6">
        {workout.kind === 'run' ? (
          <section className="bg-card rounded-2xl p-5 shadow-sm">
            <Timer className="text-primary size-6" />
            <p className="mt-3 text-2xl font-bold">
              {workout.durationMinutes} min
            </p>
            <p className="text-muted-foreground text-sm">{workout.effort}</p>
          </section>
        ) : (
          workout.exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              workoutId={workout.id}
              exercise={exercise}
            />
          ))
        )}
      </div>
    </>
  )
}
