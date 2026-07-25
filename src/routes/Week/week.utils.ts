import { addDays, formatMonthDay, startOfWeekISO } from "@/lib/date";

/** "This Week" / "Last Week" / "Next Week", else "Week of Jul 6". */
export const weekLabel = (weekStart: string, today: string): string => {
  const current = startOfWeekISO(today);
  if (weekStart === current) return "This Week";
  if (weekStart === addDays(current, -7)) return "Last Week";
  if (weekStart === addDays(current, 7)) return "Next Week";
  return `Week of ${formatMonthDay(weekStart)}`;
};

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/** `weekday` is 1 = Monday … 7 = Sunday, matching `planStore`'s convention. */
export const weekdayName = (weekday: number): string => {
  return WEEKDAY_NAMES[weekday - 1] ?? "";
};

export const isValidWeekday = (weekday: number): boolean => {
  return Number.isInteger(weekday) && weekday >= 1 && weekday <= 7;
};
