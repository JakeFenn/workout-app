import { Check } from 'lucide-react'
import {
  getWorkout,
  todayISO,
  totalSets,
  type ScheduledDay,
} from '@/data/workouts'
import { formatDateRange, formatDayOfMonth, formatWeekdayAbbrev } from '@/lib/date'
import { useWeekSchedule } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

function DayRow({ day }: { day: ScheduledDay }) {
  const workout = getWorkout(day.workoutId)
  const completed = useWorkoutStore((s) => s.completedDays.includes(day.date))
  const toggleDay = useWorkoutStore((s) => s.toggleDay)
  const loggedForWorkout = useWorkoutStore((s) =>
    workout
      ? Object.entries(s.loggedSets).filter(
          ([key, value]) => key.startsWith(`${workout.id}:`) && value.completed,
        ).length
      : 0,
  )

  if (!workout) return null

  const isRest = workout.kind === 'rest'
  const isToday = day.date === todayISO
  const isPast = day.date < todayISO

  // In-progress gym days show live set counts; everything else gets a status word.
  let status: string
  if (isRest) {
    status = workout.focus
  } else if (completed) {
    status = 'Completed'
  } else if (isToday && workout.kind === 'gym' && loggedForWorkout > 0) {
    status = `${loggedForWorkout}/${totalSets(workout)} sets`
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
        onClick={() => toggleDay(day.date)}
        disabled={isRest}
        role="checkbox"
        aria-checked={completed}
        aria-label={`${workout.name} on ${formatWeekdayAbbrev(day.date)} complete`}
        className={cn(
          'focus-visible:ring-ring focus-visible:ring-offset-background flex size-8 shrink-0 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          completed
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
  const { data: schedule, isPending } = useWeekSchedule()

  if (isPending || !schedule || schedule.length === 0) {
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
          <DayRow key={day.date} day={day} />
        ))}
      </ul>
    </>
  )
}
