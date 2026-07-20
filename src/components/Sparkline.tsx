import { useId } from 'react'

interface SparklineProps {
  values: number[]
  /** Accessible description, since the SVG itself carries no text. */
  label: string
}

const WIDTH = 300
const HEIGHT = 80
const PADDING = 4

/**
 * Minimal area sparkline. The SVG stretches to fill its container
 * (preserveAspectRatio="none") which would distort a circular end-cap, so the
 * dot is an HTML element positioned by percentage instead.
 */
export function Sparkline({ values, label }: SparklineProps) {
  const gradientId = useId()

  if (values.length < 2) return null

  const min = Math.min(...values)
  const max = Math.max(...values)
  // A flat series would divide by zero — pin it to the vertical middle instead.
  const span = max - min

  const points = values.map((value, i) => {
    const x = PADDING + (i / (values.length - 1)) * (WIDTH - PADDING * 2)
    const y =
      span === 0
        ? HEIGHT / 2
        : PADDING + (1 - (value - min) / span) * (HEIGHT - PADDING * 2)
    return [x, y] as const
  })

  const line = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`)
    .join(' ')
  const area = `${line} L${points[points.length - 1][0]} ${HEIGHT} L${points[0][0]} ${HEIGHT} Z`
  const [lastX, lastY] = points[points.length - 1]

  return (
    <div className="relative h-20 w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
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
          left: `${(lastX / WIDTH) * 100}%`,
          top: `${(lastY / HEIGHT) * 100}%`,
        }}
      />
    </div>
  )
}
