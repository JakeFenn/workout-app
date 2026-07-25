import { isCountComplete } from '@/lib/sessions'
import { cn } from '@/lib/utils'

interface SetsBadgeProps {
  completed: number
  total: number
  compact?: boolean
}

export const SetsBadge = ({ completed, total, compact }: SetsBadgeProps) => {
  return (
    <span
      className={cn(
        'shrink-0 rounded-full py-1 text-xs font-medium tabular-nums',
        compact ? 'px-2.5' : 'px-3',
        isCountComplete(completed, total)
          ? 'bg-accent text-accent-foreground'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {completed}/{total}
      {compact ? '' : ' sets'}
    </span>
  )
}
