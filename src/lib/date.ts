/**
 * ISO date strings ("2026-07-20") are calendar dates, not instants. Parsing them
 * with `new Date(iso)` yields UTC midnight, which formats as the previous day in
 * negative-offset timezones — so build a local Date explicitly instead.
 */
export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Local calendar date as "YYYY-MM-DD". Deliberately not `toISOString()`, which
 * converts to UTC first and so reports tomorrow's date for anyone east of
 * Greenwich late in the evening.
 */
export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTodayISO(): string {
  return toISODate(new Date())
}

/** Date arithmetic on local midnight, so DST transitions don't shift the day. */
export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/** ISO weekday number: 1 = Monday … 7 = Sunday. */
export function isoWeekday(iso: string): number {
  return ((parseISODate(iso).getDay() + 6) % 7) + 1
}

/** The Monday of the week containing `iso`. */
export function startOfWeekISO(iso: string): string {
  return addDays(iso, -(isoWeekday(iso) - 1))
}

/** "Monday, July 20" */
export function formatLongDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/** "Mon, Jul 20" */
export function formatShortDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

/** "MON" */
export function formatWeekdayAbbrev(iso: string): string {
  return parseISODate(iso)
    .toLocaleDateString('en-US', { weekday: 'short' })
    .toUpperCase()
}

/** "20" */
export function formatDayOfMonth(iso: string): string {
  return String(parseISODate(iso).getDate())
}

/** "Jul 20 – Jul 26" */
export function formatDateRange(startISO: string, endISO: string): string {
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  const start = parseISODate(startISO).toLocaleDateString('en-US', options)
  const end = parseISODate(endISO).toLocaleDateString('en-US', options)
  return `${start} – ${end}`
}

/**
 * Relative label for recent sessions: "Today" / "Yesterday", else "Mon, Jul 20".
 */
export function formatRelativeDate(iso: string, today: string): string {
  const days = Math.round(
    (parseISODate(today).getTime() - parseISODate(iso).getTime()) / 86_400_000,
  )
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return formatShortDate(iso)
}
