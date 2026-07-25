import { Link } from "react-router-dom";
import { Check, Pencil } from "lucide-react";
import { lookupWorkout, type ScheduledDay } from "@/data/workouts";
import { formatDayOfMonth, formatWeekdayAbbrev, isoWeekday } from "@/lib/date";
import { dayStatus, isSessionComplete } from "@/lib/sessions";
import { usePlanStore } from "@/store/planStore";
import { useWorkoutStore } from "@/store/workoutStore";
import { cn } from "@/lib/utils";

interface DayRowProps {
  day: ScheduledDay;
  today: string;
}

export const DayRow = ({ day, today }: DayRowProps) => {
  const workout = usePlanStore((s) => lookupWorkout(s.weeklyPlan, day.workoutId));
  const session = useWorkoutStore((s) => s.sessions[day.date]);
  const toggleSessionFinished = useWorkoutStore((s) => s.toggleSessionFinished);

  if (!workout) return null;

  const isRest = workout.kind === "rest";
  const needsSetup = workout.kind === "gym" && workout.exercises.length === 0;
  const complete = isSessionComplete(session);
  const status = dayStatus(session, workout, day.date, today);

  return (
    <li className="bg-card flex items-center rounded-2xl shadow-sm">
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
            {status.label}
          </span>
        </span>
      </Link>

      {needsSetup && (
        <Link
          to={`/week/edit/${isoWeekday(day.date)}`}
          aria-label={`Add exercises to ${workout.name}`}
          className="border-control-border text-muted-foreground hover:text-foreground hover:border-primary focus-visible:ring-ring mr-1 flex size-8 shrink-0 items-center justify-center rounded-[9px] border transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Link>
      )}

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
