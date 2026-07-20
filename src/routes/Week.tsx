import { Check } from 'lucide-react'
import { getWorkout, totalSets, type ScheduledDay } from '@/data/workouts'
import {
  formatDateRange,
  formatDayOfMonth,
  formatWeekdayAbbrev,
} from '@/lib/date'
import { completedSetCount, isSessionComplete } from '@/lib/sessions'
import { useToday } from '@/hooks/useToday'
import { useWeekSchedule } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

function DayRow({ day, today }: { day: ScheduledDay; today: string }) {
  const workout = getWorkout(day.workoutId)
  const session = useWorkoutStore((s) => s.sessions[day.date])
  const toggleSessionFinished = useWorkoutStore((s) => s.toggleSessionFinished)

  if (!workout) return null

  const isRest = workout.kind === 'rest'
  const isPast = day.date < today
  const complete = isSessionComplete(session)
  const logged = completedSetCount(session)
  // Past days report against the plan they were logged under, not today's.
  const plannedSets = session?.plannedSetCount ?? totalSets(workout)

  let status: string
  if (isRest) {
    status = workout.focus
  } else if (complete) {
    status = 'Completed'
  } else if (workout.kind === 'gym' && logged > 0) {
    status = `${logged}/${plannedSets} sets`
  } else if (isPast) {
    status = 'Missed'
  } else {
    status = 'Upcoming'
  }

  return (
    <li className="bg-card flex items-center gap-3 rounded-2xl px-4 py-3 shadow-sm">
      <div className="w-9 shrink-0 text-center">
        <p className="text-muted-foreground text-[10px] font-medium tracking-wide">
          {formatWeekdayAbbrev(day.date)}
        </p>
        <p className="text-lg leading-tight font-bold tabular-nums">
          {formatDayOfMonth(day.date)}
        </p>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{workout.name}</p>
        <p className="text-muted-foreground truncate text-sm">{status}</p>
      </div>

      <button
        type="button"
        onClick={() => toggleSessionFinished(day.date, day.workoutId)}
        disabled={isRest}
        role="checkbox"
        aria-checked={complete}
        aria-label={`${workout.name} on ${formatWeekdayAbbrev(day.date)} complete`}
        className={cn(
          'focus-visible:ring-ring focus-visible:ring-offset-background flex size-8 shrink-0 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          complete
            ? 'bg-primary border-primary text-primary-foreground'
            : 'border-control-border bg-background text-transparent',
          isRest ? 'opacity-40' : 'hover:border-primary',
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </button>
    </li>
  )
}

export function Week() {
  const today = useToday()
  const { data: schedule, isPending } = useWeekSchedule(today)
  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)

  if (isPending || !schedule || schedule.length === 0 || !hasHydrated) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">Loading week…</p>
    )
  }

  return (
    <>
      <header className="px-5 pt-4 pb-3">
        <p className="text-muted-foreground text-sm">
          {formatDateRange(schedule[0].date, schedule[schedule.length - 1].date)}
        </p>
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">
          This Week
        </h1>
      </header>

      <ul className="space-y-2 px-5 pb-6">
        {schedule.map((day) => (
          <DayRow key={day.date} day={day} today={today} />
        ))}
      </ul>
    </>
  )
}
