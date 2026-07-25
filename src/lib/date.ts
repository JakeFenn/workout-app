export const parseISODate = (iso: string): Date => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const toISODate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getTodayISO = (): string => {
  return toISODate(new Date())
}

export const addDays = (iso: string, days: number): string => {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export const isValidISODate = (iso: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const parsed = parseISODate(iso)
  return !Number.isNaN(parsed.getTime()) && toISODate(parsed) === iso
}

export const isoWeekday = (iso: string): number => {
  return ((parseISODate(iso).getDay() + 6) % 7) + 1
}

export const startOfWeekISO = (iso: string): string => {
  return addDays(iso, -(isoWeekday(iso) - 1))
}

export const formatLongDate = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

export const formatShortDate = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export const formatWeekdayAbbrev = (iso: string): string => {
  return parseISODate(iso)
    .toLocaleDateString('en-US', { weekday: 'short' })
    .toUpperCase()
}

export const formatDayOfMonth = (iso: string): string => {
  return String(parseISODate(iso).getDate())
}

export const formatMonthDay = (iso: string): string => {
  return parseISODate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export const formatDateRange = (startISO: string, endISO: string): string => {
  return `${formatMonthDay(startISO)} – ${formatMonthDay(endISO)}`
}

export const formatRelativeDate = (iso: string, today: string): string => {
  const days = Math.round(
    (parseISODate(today).getTime() - parseISODate(iso).getTime()) / 86_400_000,
  )
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return formatShortDate(iso)
}
