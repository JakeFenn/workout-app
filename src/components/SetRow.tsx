import { useEffect, useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import type { Exercise } from '@/data/workouts'
import { setKey, useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

interface SetRowProps {
  date: string
  workoutId: string
  exercise: Exercise
  setIndex: number
}

export function SetRow({ date, workoutId, exercise, setIndex }: SetRowProps) {
  const defaults = {
    weight: exercise.targetWeight,
    reps: exercise.targetReps,
  }

  // Subscribe to this set's slice only, so toggling one row doesn't re-render the rest.
  const logged = useWorkoutStore(
    (s) => s.sessions[date]?.sets[setKey(exercise.id, setIndex)],
  )
  const toggleSet = useWorkoutStore((s) => s.toggleSet)
  const adjustReps = useWorkoutStore((s) => s.adjustReps)
  const setWeight = useWorkoutStore((s) => s.setWeight)

  const { weight, reps, completed } = logged ?? { ...defaults, completed: false }

  /**
   * The field is held locally while being edited so it can be emptied. Feeding
   * the store directly turned a cleared field into `Number('') === 0`, which
   * snapped the input to "0" mid-edit and could log a phantom 0kg set into the
   * weight history.
   */
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => setDraft(null), [weight])

  const commitWeight = (raw: string) => {
    const parsed = Number(raw)
    if (raw.trim() === '' || Number.isNaN(parsed)) {
      setDraft(null) // Revert to the stored value.
      return
    }
    setWeight(date, workoutId, exercise.id, setIndex, parsed, defaults)
    setDraft(null)
  }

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
          value={draft ?? String(weight)}
          onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, ''))}
          onBlur={(e) => commitWeight(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className="focus-visible:ring-ring w-14 rounded-md bg-transparent text-center text-base font-semibold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
        />
      </label>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            adjustReps(date, workoutId, exercise.id, setIndex, -1, defaults)
          }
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
          onClick={() =>
            adjustReps(date, workoutId, exercise.id, setIndex, 1, defaults)
          }
          className="bg-background/80 text-muted-foreground hover:text-foreground flex size-6 items-center justify-center rounded-[7px] transition-colors"
          aria-label={`Increase reps for set ${setIndex + 1}`}
        >
          <Plus className="size-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() =>
          toggleSet(date, workoutId, exercise.id, setIndex, defaults)
        }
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
