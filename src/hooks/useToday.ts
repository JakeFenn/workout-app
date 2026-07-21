import { useEffect, useState } from 'react'
import { getTodayISO } from '@/lib/date'

/**
 * Today's date, kept current while the app is open.
 *
 * Reading `getTodayISO()` directly during render is a trap: nothing re-renders
 * at midnight, so an app resumed the next morning still shows yesterday's
 * workout — and every set ticked would be written under yesterday's date.
 *
 * iOS restores a backgrounded WebView without remounting React, so resume is
 * the case that actually matters; the interval is a backstop for a device left
 * awake across midnight.
 */
const MIDNIGHT_POLL_MS = 60_000

export const useToday = (): string => {
  const [today, setToday] = useState(getTodayISO)

  useEffect(() => {
    // Strings compare by value, so React bails out unless the date really
    // changed — this is free on every tick but the one per day that matters.
    const sync = () => setToday(getTodayISO())

    const onVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', sync)
    const timer = window.setInterval(sync, MIDNIGHT_POLL_MS)

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', sync)
      window.clearInterval(timer)
    }
  }, [])

  return today
}
