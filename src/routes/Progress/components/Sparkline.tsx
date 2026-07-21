import { useId } from 'react'
import {
  buildSparkline,
  SPARKLINE_HEIGHT,
  SPARKLINE_WIDTH,
} from '@/routes/Progress/components/Sparkline.utils'

interface SparklineProps {
  values: number[]
  /** Accessible description, since the SVG itself carries no text. */
  label: string
}

/**
 * Minimal area sparkline. The SVG stretches to fill its container
 * (preserveAspectRatio="none") which would distort a circular end-cap, so the
 * dot is an HTML element positioned by percentage instead.
 */
export const Sparkline = ({ values, label }: SparklineProps) => {
  const gradientId = useId()

  const geometry = buildSparkline(values)
  if (!geometry) return null

  const { line, area, lastX, lastY } = geometry

  return (
    <div className="relative h-20 w-full">
      <svg
        viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`}
        className="h-full w-full"
        role="img"
        aria-label={label}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--color-chart-1)"
              stopOpacity="0.22"
            />
            <stop
              offset="100%"
              stopColor="var(--color-chart-1)"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke="var(--color-chart-1)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        aria-hidden="true"
        className="bg-chart-1 absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: `${(lastX / SPARKLINE_WIDTH) * 100}%`,
          top: `${(lastY / SPARKLINE_HEIGHT) * 100}%`,
        }}
      />
    </div>
  )
}
