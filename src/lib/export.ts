import type { Session } from '@/lib/sessions'
import { getTodayISO } from '@/lib/date'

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

export const buildExport = (sessions: Record<string, Session>): ExportFile => {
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

export const downloadExport = async (sessions: Record<string, Session>) => {
  const json = JSON.stringify(buildExport(sessions), null, 2)
  const filename = `workout-export-${getTodayISO()}.json`
  const file = new File([json], filename, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Workout data' })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }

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
