import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dumbbell, Moon, Timer } from 'lucide-react'
import { ScreenHeader } from '@/components/ScreenHeader'
import { weekdayName } from '@/routes/Week/week.utils'
import { totalSets } from '@/data/workouts'
import { usePlanStore } from '@/store/planStore'
import { cn } from '@/lib/utils'

type PendingKind = 'gym' | 'run'

const choiceButtonClass =
  'border-control-border hover:border-primary focus-visible:ring-ring flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none'

/**
 * Walks a user through their week one day at a time (Monday first), for
 * first-run onboarding and for "Rebuild your week" once a plan already
 * exists. Only asks for a kind, not a full exercise list — the same low-key
 * "Edit workout" link on the day screen covers filling in detail later, once
 * there's an actual reason to (maxed a lift, want to progress it). A day
 * that already has a workout offers "Keep this" so re-running the flow
 * doesn't force a re-pick of days the user is happy with.
 */
export const PlanSetup = () => {
  const navigate = useNavigate()
  const setDayWorkout = usePlanStore((s) => s.setDayWorkout)
  const clearDay = usePlanStore((s) => s.clearDay)

  const [weekday, setWeekday] = useState(1)
  const [pendingKind, setPendingKind] = useState<PendingKind | null>(null)
  const [name, setName] = useState('')

  // Re-entering this flow (e.g. "Rebuild your week") shouldn't force a
  // re-pick of days the user is happy with — only a real choice below
  // touches the store.
  const existing = usePlanStore((s) => s.weeklyPlan[weekday])

  const advance = () => {
    setPendingKind(null)
    setName('')
    if (weekday >= 7) {
      navigate('/week')
    } else {
      setWeekday((w) => w + 1)
    }
  }

  const chooseRest = () => {
    clearDay(weekday)
    advance()
  }

  const confirmKind = () => {
    if (!pendingKind) return
    setDayWorkout(
      weekday,
      pendingKind === 'gym'
        ? { name: name.trim() || 'Workout', kind: 'gym', focus: '', exercises: [] }
        : {
            name: name.trim() || 'Run',
            kind: 'run',
            focus: '',
            exercises: [],
            durationMinutes: 30,
            effort: '',
          },
    )
    advance()
  }

  return (
    <>
      <ScreenHeader
        eyebrow={`Day ${weekday} of 7`}
        title={weekdayName(weekday)}
        back={{ to: '/week', label: 'Finish later' }}
      />

      <div className="space-y-3 px-5 pb-6">
        {pendingKind === null ? (
          <>
            {existing && (
              <div className="bg-card rounded-2xl p-4 shadow-sm">
                <p className="text-muted-foreground text-[11px] font-medium tracking-wide">
                  CURRENTLY
                </p>
                <p className="mt-1 font-semibold">{existing.name}</p>
                <p className="text-muted-foreground text-sm">
                  {existing.kind === 'run'
                    ? `${existing.durationMinutes} min`
                    : `${totalSets(existing)} sets`}
                </p>
                <button
                  type="button"
                  onClick={advance}
                  className="bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background mt-3 flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Keep this
                </button>
              </div>
            )}

            <p className="text-muted-foreground text-sm">
              {existing
                ? `Or change ${weekdayName(weekday)}:`
                : `What happens on ${weekdayName(weekday)}?`}
            </p>

            <button
              type="button"
              onClick={() => setPendingKind('gym')}
              className={choiceButtonClass}
            >
              <Dumbbell className="text-primary size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">Workout</span>
                <span className="text-muted-foreground block text-sm">
                  Gym, strength, or resistance training
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPendingKind('run')}
              className={choiceButtonClass}
            >
              <Timer className="text-primary size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">Run</span>
                <span className="text-muted-foreground block text-sm">
                  Any cardio session
                </span>
              </span>
            </button>

            <button type="button" onClick={chooseRest} className={choiceButtonClass}>
              <Moon className="text-primary size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">Rest</span>
                <span className="text-muted-foreground block text-sm">
                  Nothing scheduled
                </span>
              </span>
            </button>
          </>
        ) : (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground text-[11px] font-medium tracking-wide">
                NAME (OPTIONAL)
              </span>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={pendingKind === 'gym' ? 'e.g. Push Day' : 'e.g. Easy Run'}
                className="border-control-border focus-visible:ring-ring bg-background w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
              />
            </label>
            <p className="text-muted-foreground text-xs">
              {pendingKind === 'gym'
                ? "You don't need to add exercises now — you can any time from this workout's page."
                : "You can fill in duration and effort any time from this workout's page."}
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingKind(null)}
                className={cn(choiceButtonClass, 'w-auto justify-center px-4')}
              >
                Back
              </button>
              <button
                type="button"
                onClick={confirmKind}
                className="bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background flex flex-1 items-center justify-center rounded-2xl px-4 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Continue
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
