import type { Session } from '@/store/workoutStore'
import { getTodayISO } from '@/lib/date'

/**
 * Flattened export shape: one row per logged set. Deliberately not the store's
 * internal keyed-map layout — rows survive a change of storage engine and drop
 * straight into a spreadsheet or a SQL table.
 */
interface ExportRow {
  date: string
  workoutId: string
  exerciseId: string
  setIndex: number
  weight: number
  reps: number
  completed: boolean
}

interface ExportFile {
  format: 'workout-app/v1'
  exportedAt: string
  sessions: {
    date: string
    workoutId: string
    startedAt: string
    finishedAt?: string
  }[]
  sets: ExportRow[]
}

export function buildExport(sessions: Record<string, Session>): ExportFile {
  const ordered = Object.values(sessions).sort((a, b) =>
    a.date.localeCompare(b.date),
  )

  return {
    format: 'workout-app/v1',
    exportedAt: new Date().toISOString(),
    sessions: ordered.map(({ date, workoutId, startedAt, finishedAt }) => ({
      date,
      workoutId,
      startedAt,
      finishedAt,
    })),
    sets: ordered.flatMap((session) =>
      Object.values(session.sets).map((set) => ({
        date: session.date,
        workoutId: session.workoutId,
        exerciseId: set.exerciseId,
        setIndex: set.setIndex,
        weight: set.weight,
        reps: set.reps,
        completed: set.completed,
      })),
    ),
  }
}

/**
 * Hands the export to the user. Tries the share sheet first because a plain
 * download link does nothing useful inside iOS WKWebView, then falls back to a
 * normal download on desktop browsers.
 */
export async function downloadExport(sessions: Record<string, Session>) {
  const json = JSON.stringify(buildExport(sessions), null, 2)
  // Local date, to match every other date in the app — `toISOString()` would
  // name the file with tomorrow's date for anyone east of Greenwich at night.
  const filename = `workout-export-${getTodayISO()}.json`
  const file = new File([json], filename, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Workout data' })
      return
    } catch (error) {
      // User dismissed the share sheet — not an error worth surfacing.
      if (error instanceof DOMException && error.name === 'AbortError') return
      // Anything else: fall through to the download path.
    }
  }

  // The anchor must be in the document for Firefox to honour a programmatic
  // click, and the blob URL has to outlive the click — revoking synchronously
  // can cancel the download before it starts.
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()

  setTimeout(() => {
    anchor.remove()
    URL.revokeObjectURL(url)
  }, 10_000)
}
