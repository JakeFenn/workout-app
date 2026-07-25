import { addDays, formatMonthDay, startOfWeekISO } from "@/lib/date";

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

export const weekdayName = (weekday: number): string => {
  return WEEKDAY_NAMES[weekday - 1] ?? "";
};

export const isValidWeekday = (weekday: number): boolean => {
  return Number.isInteger(weekday) && weekday >= 1 && weekday <= 7;
};
