import { NavLink, useLocation } from 'react-router-dom'
import { BarChart3, CalendarDays, Dumbbell } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/', label: 'Workout', icon: Dumbbell, end: true },
  { to: '/week', label: 'Week', icon: CalendarDays, end: false },
  { to: '/progress', label: 'Progress', icon: BarChart3, end: false },
]

export const TabBar = () => {
  // `/day/:date` renders the workout screen, so keep that tab lit — NavLink's
  // own matching would leave no tab active there.
  const { pathname } = useLocation()
  const viewingADay = pathname.startsWith('/day/')

  return (
    <nav className="border-border bg-background/95 shrink-0 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="grid grid-cols-3">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                  isActive || (viewingADay && to === '/')
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
