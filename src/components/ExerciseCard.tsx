import type { Exercise } from '@/data/workouts'
import { SetRow } from '@/components/SetRow'

interface ExerciseCardProps {
  workoutId: string
  exercise: Exercise
}

export function ExerciseCard({ workoutId, exercise }: ExerciseCardProps) {
  return (
    <section className="bg-card rounded-2xl p-4 shadow-sm">
      <h2 className="text-base font-semibold">{exercise.name}</h2>
      <p className="text-muted-foreground mt-0.5 text-sm">
        {exercise.sets} sets · {exercise.repRange} reps · {exercise.restSeconds}{' '}
        sec rest
      </p>

      <div className="text-muted-foreground mt-3 grid grid-cols-[2rem_1fr_auto_auto] gap-2 px-2.5 text-[11px] font-medium tracking-wide">
        <span className="text-center">SET</span>
        <span className="text-center">WEIGHT</span>
        <span className="w-[5.25rem] text-center">REPS</span>
        {/* Spacer matching the check button column */}
        <span className="w-8" />
      </div>

      <div className="mt-1.5 space-y-1.5">
        {Array.from({ length: exercise.sets }, (_, i) => (
          <SetRow
            key={i}
            workoutId={workoutId}
            exercise={exercise}
            setIndex={i}
          />
        ))}
      </div>
    </section>
  )
}
