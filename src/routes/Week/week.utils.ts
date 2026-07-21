import { addDays, formatMonthDay, startOfWeekISO } from "@/lib/date";

/** "This Week" / "Last Week" / "Next Week", else "Week of Jul 6". */
export const weekLabel = (weekStart: string, today: string): string => {
  const current = startOfWeekISO(today);
  if (weekStart === current) return "This Week";
  if (weekStart === addDays(current, -7)) return "Last Week";
  if (weekStart === addDays(current, 7)) return "Next Week";
  return `Week of ${formatMonthDay(weekStart)}`;
};
