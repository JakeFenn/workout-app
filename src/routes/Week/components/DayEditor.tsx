import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { ScreenHeader } from '@/components/ScreenHeader'
import { isValidWeekday, weekdayName } from '@/routes/Week/week.utils'
import { usePlanStore } from '@/store/planStore'
import type { Exercise, WorkoutKind } from '@/data/workouts'
import { cn } from '@/lib/utils'

const newExercise = (): Exercise => ({
  id: crypto.randomUUID(),
  name: '',
  sets: 3,
  repRange: '8-12',
  targetReps: 10,
  targetWeight: 0,
  restSeconds: 60,
})

interface NumberFieldProps {
  label: string
  value: number
  onCommit: (value: number) => void
  min?: number
}

/** Draft held locally so the field can be emptied while typing — writing
 * straight to state turns a cleared field into 0, same pitfall `SetRow` avoids. */
const NumberField = ({ label, value, onCommit, min = 0 }: NumberFieldProps) => {
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => setDraft(null), [value])

  const commit = (raw: string) => {
    const parsed = Number(raw)
    if (raw.trim() === '' || Number.isNaN(parsed)) {
      setDraft(null)
      return
    }
    onCommit(Math.max(min, parsed))
    setDraft(null)
  }

  return (
    <label className="flex flex-col gap-1">
      <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, ''))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className="border-control-border focus-visible:ring-ring bg-background rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
      />
    </label>
  )
}

const textInputClass =
  'border-control-border focus-visible:ring-ring bg-background w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none'

export const DayEditor = () => {
  const { weekday: weekdayParam } = useParams()
  const weekday = Number(weekdayParam)
  const navigate = useNavigate()

  const hasHydrated = usePlanStore((s) => s.hasHydrated)
  const existing = usePlanStore((s) =>
    isValidWeekday(weekday) ? s.weeklyPlan[weekday] : undefined,
  )
  const setDayWorkout = usePlanStore((s) => s.setDayWorkout)
  const clearDay = usePlanStore((s) => s.clearDay)

  const [kind, setKind] = useState<WorkoutKind>('gym')
  const [name, setName] = useState('')
  const [focus, setFocus] = useState('')
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [effort, setEffort] = useState('')
  // Guards against the load effect wiping in-progress edits on an unrelated re-render.
  const [initializedFor, setInitializedFor] = useState<number | null>(null)

  useEffect(() => {
    if (!hasHydrated || !isValidWeekday(weekday) || initializedFor === weekday) return

    if (existing) {
      setKind(existing.kind)
      setName(existing.name)
      setFocus(existing.focus)
      setExercises(existing.exercises)
      setDurationMinutes(existing.durationMinutes ?? 30)
      setEffort(existing.effort ?? '')
    } else {
      setKind('gym')
      setName('')
      setFocus('')
      setExercises([])
      setDurationMinutes(30)
      setEffort('')
    }
    setInitializedFor(weekday)
  }, [hasHydrated, weekday, existing, initializedFor])

  if (!isValidWeekday(weekday)) {
    return <Navigate to="/week" replace />
  }

  if (!hasHydrated || initializedFor !== weekday) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">Loading…</p>
    )
  }

  const canSave =
    name.trim().length > 0 &&
    (kind === 'run' || exercises.some((ex) => ex.name.trim().length > 0))

  const updateExercise = (id: string, patch: Partial<Exercise>) => {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)),
    )
  }

  const removeExercise = (id: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== id))
  }

  const save = () => {
    if (!canSave) return
    setDayWorkout(
      weekday,
      kind === 'gym'
        ? {
            name: name.trim(),
            kind: 'gym',
            focus: focus.trim(),
            exercises: exercises.filter((ex) => ex.name.trim().length > 0),
          }
        : {
            name: name.trim(),
            kind: 'run',
            focus: focus.trim(),
            exercises: [],
            durationMinutes,
            effort: effort.trim(),
          },
    )
    navigate('/week')
  }

  const clear = () => {
    if (!window.confirm(`Clear ${weekdayName(weekday)}'s workout and set it to Rest?`)) {
      return
    }
    clearDay(weekday)
    navigate('/week')
  }

  return (
    <>
      <ScreenHeader
        eyebrow="Editing plan"
        title={weekdayName(weekday)}
        subtitle={existing ? 'Edit this day’s workout' : 'Add a workout to this day'}
        back={{ to: '/week', label: 'Week' }}
      />

      <div className="space-y-4 px-5 pb-24">
        <div className="flex gap-2">
          {(['gym', 'run'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              className={cn(
                'flex-1 rounded-xl border px-3 py-2 text-sm font-medium capitalize transition-colors',
                kind === option
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-control-border hover:border-primary',
              )}
            >
              {option}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
            NAME
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={kind === 'gym' ? 'e.g. Push Day' : 'e.g. Easy Run'}
            className={textInputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
            FOCUS
          </span>
          <input
            type="text"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            placeholder={kind === 'gym' ? 'e.g. Upper Body & Push Focus' : 'e.g. Recovery / Aerobic Base'}
            className={textInputClass}
          />
        </label>

        {kind === 'run' ? (
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="DURATION (MIN)"
              value={durationMinutes}
              onCommit={setDurationMinutes}
              min={1}
            />
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
                EFFORT
              </span>
              <input
                type="text"
                value={effort}
                onChange={(e) => setEffort(e.target.value)}
                placeholder="e.g. conversational"
                className={textInputClass}
              />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            {exercises.map((exercise, index) => (
              <section key={exercise.id} className="bg-card space-y-3 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={exercise.name}
                    onChange={(e) => updateExercise(exercise.id, { name: e.target.value })}
                    placeholder={`Exercise ${index + 1} name`}
                    className={cn(textInputClass, 'flex-1')}
                  />
                  <button
                    type="button"
                    onClick={() => removeExercise(exercise.id)}
                    aria-label={`Remove ${exercise.name || `exercise ${index + 1}`}`}
                    className="text-muted-foreground hover:text-destructive flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <NumberField
                    label="SETS"
                    value={exercise.sets}
                    onCommit={(v) => updateExercise(exercise.id, { sets: v })}
                    min={1}
                  />
                  <label className="flex flex-col gap-1">
                    <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
                      REP RANGE
                    </span>
                    <input
                      type="text"
                      value={exercise.repRange}
                      onChange={(e) => updateExercise(exercise.id, { repRange: e.target.value })}
                      placeholder="e.g. 10-12"
                      className={textInputClass}
                    />
                  </label>
                  <NumberField
                    label="TARGET REPS"
                    value={exercise.targetReps}
                    onCommit={(v) => updateExercise(exercise.id, { targetReps: v })}
                    min={0}
                  />
                  <NumberField
                    label="TARGET WEIGHT (KG)"
                    value={exercise.targetWeight}
                    onCommit={(v) => updateExercise(exercise.id, { targetWeight: v })}
                    min={0}
                  />
                  <NumberField
                    label="REST (SEC)"
                    value={exercise.restSeconds}
                    onCommit={(v) => updateExercise(exercise.id, { restSeconds: v })}
                    min={0}
                  />
                </div>
              </section>
            ))}

            <button
              type="button"
              onClick={() => setExercises((prev) => [...prev, newExercise()])}
              className="border-control-border text-muted-foreground hover:border-primary hover:text-foreground flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-medium transition-colors"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add exercise
            </button>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={save}
            disabled={!canSave}
            className="bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-40"
          >
            Save
          </button>
          {existing && (
            <button
              type="button"
              onClick={clear}
              className="text-destructive flex w-full items-center justify-center gap-2 py-2 text-sm font-medium"
            >
              Clear day (set to Rest)
            </button>
          )}
        </div>
      </div>
    </>
  )
}
