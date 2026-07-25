import { useEffect, useState } from 'react'
import { getTodayISO } from '@/lib/date'

const MIDNIGHT_POLL_MS = 60_000

export const useToday = (): string => {
  const [today, setToday] = useState(getTodayISO)

  useEffect(() => {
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
