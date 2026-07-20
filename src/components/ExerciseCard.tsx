import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Exercise } from '@/data/workouts'
import { SetRow } from '@/components/SetRow'
import { useWorkoutStore } from '@/store/workoutStore'
import { completedSetCountForExercise } from '@/lib/sessions'
import { cn } from '@/lib/utils'

interface ExerciseCardProps {
  date: string
  workoutId: string
  exercise: Exercise
  index: number
}

export function ExerciseCard({
  date,
  workoutId,
  exercise,
  index,
}: ExerciseCardProps) {
  const panelId = useId()

  // Untouched cards follow the positional default: first one open, rest closed.
  const defaultExpanded = index === 0
  const override = useWorkoutStore(
    (s) => s.exerciseExpanded[`${workoutId}:${exercise.id}`],
  )
  const expanded = override ?? defaultExpanded
  const toggleExpanded = useWorkoutStore((s) => s.toggleExerciseExpanded)
  const completedSets = useWorkoutStore((s) =>
    completedSetCountForExercise(s.sessions[date], exercise.id),
  )

  // `>=` not `===`: if the plan's set count shrinks after a session was logged,
  // the stored count can exceed it, and the card should still read as done.
  const allDone = completedSets >= exercise.sets

  return (
    <section className="bg-card rounded-2xl shadow-sm">
      <h2>
        <button
          type="button"
          onClick={() =>
            toggleExpanded(workoutId, exercise.id, defaultExpanded)
          }
          aria-expanded={expanded}
          aria-controls={panelId}
          className="focus-visible:ring-ring flex w-full items-center gap-3 rounded-2xl p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold">
              {exercise.name}
            </span>
            <span className="text-muted-foreground mt-0.5 block text-sm">
              {exercise.sets} sets · {exercise.repRange} reps ·{' '}
              {exercise.restSeconds} sec rest
            </span>
          </span>

          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums',
              allDone
                ? 'bg-accent text-accent-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {completedSets}/{exercise.sets}
          </span>

          <ChevronDown
            aria-hidden="true"
            className={cn(
              'text-muted-foreground size-4 shrink-0 transition-transform duration-200',
              expanded ? 'rotate-180' : 'rotate-0',
            )}
          />
        </button>
      </h2>

      {/*
        Animating to a content-sized height needs a measurement pass unless the
        row is a grid track: 0fr -> 1fr interpolates to the natural height on
        its own. The panel stays mounted so it can transition, so `inert` takes
        it out of the tab order and the accessibility tree while collapsed.
      */}
      <div
        id={panelId}
        inert={!expanded}
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4">
            <div className="text-muted-foreground grid grid-cols-[2rem_1fr_auto_auto] gap-2 px-2.5 text-[11px] font-medium tracking-wide">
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
                  date={date}
                  workoutId={workoutId}
                  exercise={exercise}
                  setIndex={i}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
