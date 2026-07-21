import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

interface ScreenHeaderProps {
  eyebrow: string
  title: string
  subtitle?: string
  badge?: ReactNode
  /** Optional back affordance; shares the eyebrow line rather than adding one. */
  back?: { to: string; label: string }
}

export const ScreenHeader = ({
  eyebrow,
  title,
  subtitle,
  badge,
  back,
}: ScreenHeaderProps) => {
  return (
    <header className="px-5 pt-4 pb-3">
      {back ? (
        // Back control and date sit on the same baseline, so a detail view is
        // the same height as the tab it was opened from.
        <div className="flex items-baseline justify-between gap-3">
          <Link
            to={back.to}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring -ml-1 inline-flex shrink-0 items-center gap-0.5 rounded-md text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {back.label}
          </Link>
          <p className="text-muted-foreground truncate text-sm">{eyebrow}</p>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{eyebrow}</p>
      )}

      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">
          {title}
        </h1>
        {badge}
      </div>
      {subtitle && (
        <p className="text-muted-foreground mt-0.5 text-sm">{subtitle}</p>
      )}
    </header>
  )
}
