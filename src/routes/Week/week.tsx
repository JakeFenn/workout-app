import { Link, Navigate, useParams } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { DayRow } from "@/routes/Week/components/DayRow";
import { weekLabel } from "@/routes/Week/week.utils";
import {
  addDays,
  formatDateRange,
  isValidISODate,
  startOfWeekISO,
} from "@/lib/date";
import { useToday } from "@/hooks/useToday";
import { useWeekSchedule } from "@/queries/workoutQueries";
import { usePlanStore } from "@/store/planStore";
import { useWorkoutStore } from "@/store/workoutStore";

export const Week = () => {
  const { weekStart: weekParam } = useParams();
  const today = useToday();

  // Normalised to the Monday so any date in a week resolves to the same view —
  // and so the query cache keys one entry per week, not per visited date.
  const weekStart = startOfWeekISO(
    weekParam && isValidISODate(weekParam) ? weekParam : today,
  );

  const { data: schedule, isPending } = useWeekSchedule(weekStart);
  const hasHydrated = useWorkoutStore((s) => s.hasHydrated);
  const planIsEmpty = usePlanStore((s) => Object.keys(s.weeklyPlan).length === 0);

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

      <div className="px-5 pb-6">
        {planIsEmpty && (
          <p className="text-muted-foreground mb-3 text-sm">
            Nothing planned yet.{" "}
            <Link
              to="/week/setup"
              className="text-primary font-medium underline-offset-2 hover:underline"
            >
              Set up your week
            </Link>{" "}
            to get started.
          </p>
        )}
        <ul className="space-y-2">
          {schedule.map((day) => (
            <DayRow key={day.date} day={day} today={today} />
          ))}
        </ul>

        {!planIsEmpty && (
          <Link
            to="/week/setup"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring mt-3 flex w-full items-center justify-center gap-2 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            Rebuild your week
          </Link>
        )}
      </div>
    </>
  );
}
