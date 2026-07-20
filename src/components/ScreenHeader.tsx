import type { ReactNode } from 'react'

interface ScreenHeaderProps {
  eyebrow: string
  title: string
  subtitle?: string
  badge?: ReactNode
}

export function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  badge,
}: ScreenHeaderProps) {
  return (
    <header className="px-5 pt-4 pb-3">
      <p className="text-muted-foreground text-sm">{eyebrow}</p>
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
