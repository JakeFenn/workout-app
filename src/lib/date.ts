/**
 * ISO date strings ("2026-07-20") are calendar dates, not instants. Parsing them
 * with `new Date(iso)` yields UTC midnight, which formats as the previous day in
 * negative-offset timezones — so build a local Date explicitly instead.
 */
export const parseISODate = (iso: string): Date => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Local calendar date as "YYYY-MM-DD". Deliberately not `toISOString()`, which
 * converts to UTC first and so reports tomorrow's date for anyone east of
 * Greenwich late in the evening.
 */
export const toISODate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getTodayISO = (): string => {
  return toISODate(new Date())
}

/** Date arithmetic on local midnight, so DST transitions don't shift the day. */
export const addDays = (iso: string, days: number): string => {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/**
 * Whether a string is a real calendar date. The round-trip catches values that
 * parse but roll over, like "2026-02-30" — relevant because the date arrives
 * from the URL and is otherwise trusted.
 */
export const isValidISODate = (iso: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const parsed = parseISODate(iso)
  return !Number.isNaN(parsed.getTime()) && toISODate(parsed) === iso
}

/** ISO weekday number: 1 = Monday … 7 = Sunday. */
export const isoWeekday = (iso: string): number => {
  return ((parseISODate(iso).getDay() + 6) % 7) + 1
}

/** The Monday of the week containing `iso`. */
export const startOfWeekISO = (iso: string): string => {
  return addDays(iso, -(isoWeekday(iso) - 1))
}

/** "Monday, July 20" */
export const formatLongDate = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/** "Mon, Jul 20" */
export const formatShortDate = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

/** "MON" */
export const formatWeekdayAbbrev = (iso: string): string => {
  return parseISODate(iso)
    .toLocaleDateString('en-US', { weekday: 'short' })
    .toUpperCase()
}

/** "20" */
export const formatDayOfMonth = (iso: string): string => {
  return String(parseISODate(iso).getDate())
}

/** "Jul 20" */
export const formatMonthDay = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/** "Jul 20 – Jul 26" */
export const formatDateRange = (startISO: string, endISO: string): string => {
  return `${formatMonthDay(startISO)} – ${formatMonthDay(endISO)}`
}

/**
 * Relative label for recent sessions: "Today" / "Yesterday", else "Mon, Jul 20".
 */
export const formatRelativeDate = (iso: string, today: string): string => {
  const days = Math.round(
    (parseISODate(today).getTime() - parseISODate(iso).getTime()) / 86_400_000,
  )
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return formatShortDate(iso)
}
