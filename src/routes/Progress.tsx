import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { Sparkline } from '@/components/Sparkline'
import { getTodayWorkoutId, getWorkout, totalSets } from '@/data/workouts'
import { formatLongDate, formatRelativeDate, startOfWeekISO } from '@/lib/date'
import { downloadExport } from '@/lib/export'
import { useToday } from '@/hooks/useToday'
import {
  chartableExercises,
  completedSessions,
  completedSetCount,
  sessionsCompletedInWeek,
  streakWeeks,
} from '@/lib/sessions'
import { useTrainingStats, useWorkout } from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'
import { cn } from '@/lib/utils'

function StatTile({
  label,
  value,
  unit,
}: {
  label: string
  value: string
  unit: string
}) {
  return (
    <div className="bg-card flex-1 rounded-2xl p-4 shadow-sm">
      <p className="text-muted-foreground text-[11px] font-medium tracking-wide">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-sm">{unit}</p>
    </div>
  )
}

/** Points shown in the trend chart; more than this and the line turns to noise. */
const TREND_WINDOW = 8

export function Progress() {
  const today = useToday()
  const workoutId = getTodayWorkoutId(today)

  const { data: workout } = useWorkout(workoutId)
  const { data: stats } = useTrainingStats()

  const hasHydrated = useWorkoutStore((s) => s.hasHydrated)
  const sessions = useWorkoutStore((s) => s.sessions)

  const target = stats?.weeklySessionTarget ?? 5
  const completedSets = completedSetCount(sessions[today])

  // Each of these walks every session; without memoisation they'd re-run on
  // every render, including one per keystroke while a set is being edited.
  const { sessionsThisWeek, streak, charts, recent } = useMemo(
    () => ({
      sessionsThisWeek: sessionsCompletedInWeek(sessions, startOfWeekISO(today)),
      streak: streakWeeks(sessions, target, today),
      charts: chartableExercises(sessions),
      recent: completedSessions(sessions).slice(0, 4),
    }),
    [sessions, target, today],
  )

  // Null means "no explicit pick" — fall back to the most-logged lift, which
  // also keeps the selection valid if an exercise drops out of the list.
  const [picked, setPicked] = useState<string | null>(null)
  const selected =
    charts.find((c) => c.exerciseId === picked) ?? charts[0] ?? undefined
  const trend = selected && {
    ...selected,
    points: selected.points.slice(-TREND_WINDOW),
  }

  const latest = trend?.points.at(-1)?.weight ?? 0
  const previous = trend?.points.at(-2)?.weight ?? latest
  const delta = latest - previous

  if (!hasHydrated) {
    return (
      <p className="text-muted-foreground px-5 py-8 text-sm">
        Loading progress…
      </p>
    )
  }

  return (
    <>
      <ScreenHeader
        eyebrow={formatLongDate(today)}
        title={workout?.name ?? 'Progress'}
        subtitle={workout?.focus}
        badge={
          // Runs and rest days have no sets — a "0/0 sets" pill would be noise.
          workout?.kind === 'gym' ? (
            <SetsBadge completed={completedSets} total={totalSets(workout)} />
          ) : undefined
        }
      />

      <div className="space-y-3 px-5 pb-6">
        <div className="flex gap-3">
          <StatTile
            label="THIS WEEK"
            value={`${sessionsThisWeek}/${target}`}
            unit="sessions"
          />
          <StatTile label="STREAK" value={String(streak)} unit="weeks" />
        </div>

        <section className="bg-card rounded-2xl p-4 shadow-sm">
          {trend ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="min-w-0 flex-1 font-semibold">
                  {/*
                    A native select gets the iOS picker wheel and keyboard
                    support for nothing. With only one charted lift there is
                    nothing to choose between, so it renders as plain text.
                  */}
                  <label className="sr-only" htmlFor="trend-exercise">
                    Exercise to chart
                  </label>
                  {charts.length > 1 ? (
                    <select
                      id="trend-exercise"
                      value={trend.exerciseId}
                      onChange={(e) => setPicked(e.target.value)}
                      className="focus-visible:ring-ring -ml-1 max-w-full rounded-md bg-transparent px-1 py-0.5 font-semibold focus-visible:ring-2 focus-visible:outline-none"
                    >
                      {charts.map((chart) => (
                        <option key={chart.exerciseId} value={chart.exerciseId}>
                          {chart.exerciseName}
                        </option>
                      ))}
                    </select>
                  ) : (
                    trend.exerciseName
                  )}
                </h2>
                <span className="text-muted-foreground shrink-0 text-xs">
                  last {trend.points.length} sessions
                </span>
              </div>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">
                  {latest} {trend.unit}
                </span>
                <span
                  className={cn(
                    'text-sm font-medium tabular-nums',
                    // A deload week is a drop, and colouring it green read as
                    // progress. Only gains get the accent.
                    delta > 0 ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {delta > 0 ? '+' : ''}
                  {delta} {trend.unit}
                </span>
              </p>
              <div className="mt-3">
                <Sparkline
                  values={trend.points.map((point) => point.weight)}
                  label={`${trend.exerciseName} working weight over the last ${trend.points.length} sessions, ending at ${latest} ${trend.unit}`}
                />
              </div>
            </>
          ) : (
            <>
              <h2 className="font-semibold">No trend yet</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Log the same lift across two sessions and its working weight
                will chart here.
              </p>
            </>
          )}
        </section>

        <section className="bg-card divide-border divide-y rounded-2xl shadow-sm">
          <h2 className="sr-only">Recent sessions</h2>
          {recent.length === 0 ? (
            <p className="text-muted-foreground p-4 text-sm">
              No completed sessions yet. Tick off a workout and it'll show up
              here.
            </p>
          ) : (
            recent.map((session) => {
              const sessionWorkout = getWorkout(session.workoutId)
              if (!sessionWorkout) return null
              // Counts come from the session's own snapshot, so editing the
              // plan doesn't rewrite what past sessions claim to have been.
              const detail =
                sessionWorkout.kind === 'run'
                  ? `${sessionWorkout.durationMinutes} min · ${sessionWorkout.effort}`
                  : `${session.plannedExerciseCount} exercises · ${completedSetCount(session)} sets`

              return (
                <div
                  key={session.date}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {sessionWorkout.name}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {formatRelativeDate(session.date, today)}
                    </p>
                  </div>
                  <p className="text-muted-foreground shrink-0 text-sm">
                    {detail}
                  </p>
                </div>
              )
            })
          )}
        </section>

        {/*
          With no backend this file is the only copy of the user's training
          history, so an export is the sole protection against losing the device.
        */}
        <button
          type="button"
          onClick={() => downloadExport(sessions)}
          disabled={Object.keys(sessions).length === 0}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex w-full items-center justify-center gap-2 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40"
        >
          <Download className="size-4" aria-hidden="true" />
          Export my data
        </button>
      </div>
    </>
  )
}
