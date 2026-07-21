export const SPARKLINE_WIDTH = 300
export const SPARKLINE_HEIGHT = 80
const PADDING = 4

export interface SparklineGeometry {
  /** SVG path for the trend line. */
  line: string
  /** Same path closed along the baseline, for the gradient fill. */
  area: string
  lastX: number
  lastY: number
}

/** Null for fewer than two points — one point is not a line. */
export const buildSparkline = (values: number[]): SparklineGeometry | null => {
  if (values.length < 2) return null

  const min = Math.min(...values)
  const max = Math.max(...values)
  // A flat series would divide by zero — pin it to the vertical middle instead.
  const span = max - min

  const points = values.map((value, i) => {
    const x =
      PADDING + (i / (values.length - 1)) * (SPARKLINE_WIDTH - PADDING * 2)
    const y =
      span === 0
        ? SPARKLINE_HEIGHT / 2
        : PADDING +
          (1 - (value - min) / span) * (SPARKLINE_HEIGHT - PADDING * 2)
    return [x, y] as const
  })

  const line = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`)
    .join(' ')
  const [firstX] = points[0]
  const [lastX, lastY] = points[points.length - 1]

  return {
    line,
    area: `${line} L${lastX} ${SPARKLINE_HEIGHT} L${firstX} ${SPARKLINE_HEIGHT} Z`,
    lastX,
    lastY,
  }
}
