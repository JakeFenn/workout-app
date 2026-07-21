import { Link, Navigate, useParams } from "react-router-dom";
import { CalendarDays, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { getWorkout, totalSets, type ScheduledDay } from "@/data/workouts";
import {
  addDays,
  formatDateRange,
  formatDayOfMonth,
  formatMonthDay,
  formatWeekdayAbbrev,
  isValidISODate,
  startOfWeekISO,
} from "@/lib/date";
import { completedSetCount, isSessionComplete } from "@/lib/sessions";
import { useToday } from "@/hooks/useToday";
import { useWeekSchedule } from "@/queries/workoutQueries";
import { useWorkoutStore } from "@/store/workoutStore";
import { cn } from "@/lib/utils";

function DayRow({ day, today }: { day: ScheduledDay; today: string }) {
  const workout = getWorkout(day.workoutId);
  const session = useWorkoutStore((s) => s.sessions[day.date]);
  const toggleSessionFinished = useWorkoutStore((s) => s.toggleSessionFinished);

  if (!workout) return null;

  const isRest = workout.kind === "rest";
  const isToday = day.date === today;
  const isPast = day.date < today;
  const complete = isSessionComplete(session);
  const logged = completedSetCount(session);
  // Past days report against the plan they were logged under, not today's.
  const plannedSets = session?.plannedSetCount ?? totalSets(workout);

  let status: string;
  if (isRest) {
    status = workout.focus;
  } else if (complete) {
    status = "Completed";
  } else if (workout.kind === "gym" && logged > 0) {
    // A session in progress: the count is more useful than either label.
    status = `${logged}/${plannedSets} sets`;
  } else if (isToday) {
    status = "Today";
  } else if (isPast) {
    status = "Missed";
  } else {
    status = "Upcoming";
  }

  return (
    <li className="bg-card flex items-center rounded-2xl shadow-sm">
      {/*
        The link covers the row but stops short of the checkbox — nesting a
        button inside a link would swallow the tap and is invalid markup.
      */}
      <Link
        to={`/day/${day.date}`}
        className="focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-3 pr-2 pl-4 focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="w-9 shrink-0 text-center">
          <span className="text-muted-foreground block text-[10px] font-medium tracking-wide">
            {formatWeekdayAbbrev(day.date)}
          </span>
          <span className="block text-lg leading-tight font-bold tabular-nums">
            {formatDayOfMonth(day.date)}
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{workout.name}</span>
          <span className="text-muted-foreground block truncate text-sm">
            {status}
          </span>
        </span>
      </Link>

      <button
        type="button"
        onClick={() => toggleSessionFinished(day.date, day.workoutId)}
        disabled={isRest}
        role="checkbox"
        aria-checked={complete}
        aria-label={`${workout.name} on ${formatWeekdayAbbrev(day.date)} complete`}
        className={cn(
          "focus-visible:ring-ring focus-visible:ring-offset-background mr-4 flex size-8 shrink-0 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          complete
            ? "bg-primary border-primary text-primary-foreground"
            : "border-control-border bg-background text-transparent",
          isRest ? "opacity-40" : "hover:border-primary",
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </button>
    </li>
  );
}

/** "This Week" / "Last Week" / "Next Week", else "Week of Jul 6". */
function weekLabel(weekStart: string, today: string): string {
  const current = startOfWeekISO(today);
  if (weekStart === current) return "This Week";
  if (weekStart === addDays(current, -7)) return "Last Week";
  if (weekStart === addDays(current, 7)) return "Next Week";
  return `Week of ${formatMonthDay(weekStart)}`;
}

export function Week() {
  const { weekStart: weekParam } = useParams();
  const today = useToday();

  // Normalised to the Monday so any date in a week resolves to the same view —
  // and so the query cache keys one entry per week, not per visited date.
  const weekStart = startOfWeekISO(
    weekParam && isValidISODate(weekParam) ? weekParam : today,
  );

  const { data: schedule, isPending } = useWeekSchedule(weekStart);
  const hasHydrated = useWorkoutStore((s) => s.hasHydrated);

  if (weekParam && !isValidISODate(weekParam)) {
    return <Navigate to="/week" replace />;
  }

  if (isPending || !schedule || schedule.length === 0 || !hasHydrated) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">Loading week…</p>
    );
  }

  const isCurrentWeek = weekStart === startOfWeekISO(today);

  return (
    <>
      <header className="px-5 pt-4 pb-3">
        <p className="text-muted-foreground text-sm">
          {formatDateRange(
            schedule[0].date,
            schedule[schedule.length - 1].date,
          )}
        </p>

        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[2rem] leading-tight font-bold tracking-tight">
            {weekLabel(weekStart, today)}
          </h1>

          <nav className="flex shrink-0 gap-1" aria-label="Change week">
            <Link
              to={`/week/${addDays(weekStart, -7)}`}
              aria-label="Previous week"
              className="border-control-border text-muted-foreground hover:text-foreground hover:border-primary focus-visible:ring-ring flex size-8 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
            {/*
              Rendered in both states so the control group keeps a constant
              width — conditionally mounting it would shift the arrows sideways
              every time you page onto or off the current week.
            */}
            {isCurrentWeek ? (
              <span
                aria-hidden="true"
                className="border-control-border/40 text-muted-foreground/40 flex size-8 items-center justify-center rounded-[9px] border"
              >
                <CalendarDays className="size-4" />
              </span>
            ) : (
              <Link
                to="/week"
                aria-label="Back to this week"
                className="border-control-border text-primary hover:border-primary focus-visible:ring-ring flex size-8 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <CalendarDays className="size-4" aria-hidden="true" />
              </Link>
            )}

            <Link
              to={`/week/${addDays(weekStart, 7)}`}
              aria-label="Next week"
              className="border-control-border text-muted-foreground hover:text-foreground hover:border-primary focus-visible:ring-ring flex size-8 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <ul className="space-y-2 px-5 pb-6">
        {schedule.map((day) => (
          <DayRow key={day.date} day={day} today={today} />
        ))}
      </ul>
    </>
  );
}
