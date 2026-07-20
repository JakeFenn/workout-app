import { cn } from '@/lib/utils'

interface SetsBadgeProps {
  completed: number
  total: number
}

export function SetsBadge({ completed, total }: SetsBadgeProps) {
  const done = total > 0 && completed === total
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-3 py-1 text-xs font-medium tabular-nums',
        done
          ? 'bg-accent text-accent-foreground'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {completed}/{total} sets
    </span>
  )
}
