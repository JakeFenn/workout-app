import { Check, Minus, Plus } from 'lucide-react'
import type { Exercise } from '@/data/workouts'
import { useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

interface SetRowProps {
  workoutId: string
  exercise: Exercise
  setIndex: number
}

export function SetRow({ workoutId, exercise, setIndex }: SetRowProps) {
  const defaults = {
    weight: exercise.targetWeight,
    reps: exercise.targetReps,
  }

  // Subscribe to this set's slice only, so toggling one row doesn't re-render the rest.
  const logged = useWorkoutStore(
    (s) => s.loggedSets[`${workoutId}:${exercise.id}:${setIndex}`],
  )
  const toggleSet = useWorkoutStore((s) => s.toggleSet)
  const adjustReps = useWorkoutStore((s) => s.adjustReps)
  const setWeight = useWorkoutStore((s) => s.setWeight)

  const { weight, reps, completed } = logged ?? { ...defaults, completed: false }

  return (
    <div
      className={cn(
        'grid grid-cols-[2rem_1fr_auto_auto] items-center gap-2 rounded-xl px-2.5 py-2 transition-colors',
        completed ? 'bg-accent' : 'bg-muted/60',
      )}
    >
      <span className="text-muted-foreground text-center text-sm tabular-nums">
        {setIndex + 1}
      </span>

      <label className="flex justify-center">
        <span className="sr-only">
          {exercise.name} set {setIndex + 1} weight in kilograms
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={weight}
          onChange={(e) => {
            const next = Number(e.target.value.replace(/[^0-9.]/g, ''))
            if (!Number.isNaN(next)) {
              setWeight(workoutId, exercise.id, setIndex, next, defaults)
            }
          }}
          className="focus-visible:ring-ring w-14 rounded-md bg-transparent text-center text-base font-semibold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
        />
      </label>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => adjustReps(workoutId, exercise.id, setIndex, -1, defaults)}
          className="bg-background/80 text-muted-foreground hover:text-foreground flex size-6 items-center justify-center rounded-[7px] transition-colors"
          aria-label={`Decrease reps for set ${setIndex + 1}`}
        >
          <Minus className="size-3.5" />
        </button>
        <span className="w-6 text-center text-base font-semibold tabular-nums">
          {reps}
        </span>
        <button
          type="button"
          onClick={() => adjustReps(workoutId, exercise.id, setIndex, 1, defaults)}
          className="bg-background/80 text-muted-foreground hover:text-foreground flex size-6 items-center justify-center rounded-[7px] transition-colors"
          aria-label={`Increase reps for set ${setIndex + 1}`}
        >
          <Plus className="size-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => toggleSet(workoutId, exercise.id, setIndex, defaults)}
        role="checkbox"
        aria-checked={completed}
        aria-label={`Set ${setIndex + 1} of ${exercise.name} complete`}
        className={cn(
          'focus-visible:ring-ring focus-visible:ring-offset-background flex size-8 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          completed
            ? 'bg-primary border-primary text-primary-foreground'
            : 'border-control-border bg-background hover:border-primary text-transparent',
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </button>
    </div>
  )
}
