import { ScreenHeader } from '@/components/ScreenHeader'
import { SetsBadge } from '@/components/SetsBadge'
import { Sparkline } from '@/components/Sparkline'
import {
  getWorkout,
  todayISO,
  todayWorkoutId,
  totalSets,
  weekSchedule,
} from '@/data/workouts'
import { formatLongDate, formatRelativeDate } from '@/lib/date'
import {
  useExerciseProgress,
  useRecentSessions,
  useTrainingStats,
  useWorkout,
} from '@/queries/workoutQueries'
import { useWorkoutStore } from '@/store/workoutStore'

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

export function Progress() {
  const { data: workout } = useWorkout(todayWorkoutId)
  const { data: stats } = useTrainingStats()
  const { data: progress } = useExerciseProgress()
  const { data: sessions } = useRecentSessions()

  const completedSets = useWorkoutStore(
    (s) =>
      Object.entries(s.loggedSets).filter(
        ([key, value]) =>
          key.startsWith(`${todayWorkoutId}:`) && value.completed,
      ).length,
  )
  const completedDays = useWorkoutStore((s) => s.completedDays)

  // Sessions done this week = training days (not rest) the user has ticked off.
  const sessionsThisWeek = weekSchedule.filter(
    (day) =>
      completedDays.includes(day.date) &&
      getWorkout(day.workoutId)?.kind !== 'rest',
  ).length

  const tracked = progress?.[0]
  const history = tracked?.history ?? []
  const latest = history.at(-1)?.weight ?? 0
  const previous = history.at(-2)?.weight ?? latest
  const delta = latest - previous

  return (
    <>
      <ScreenHeader
        eyebrow={formatLongDate(todayISO)}
        title={workout?.name ?? 'Progress'}
        subtitle={workout?.focus}
        badge={
          workout ? (
            <SetsBadge completed={completedSets} total={totalSets(workout)} />
          ) : undefined
        }
      />

      <div className="space-y-3 px-5 pb-6">
        <div className="flex gap-3">
          <StatTile
            label="THIS WEEK"
            value={`${sessionsThisWeek}/${stats?.weeklySessionTarget ?? 5}`}
            unit="sessions"
          />
          <StatTile
            label="STREAK"
            value={String(stats?.streakWeeks ?? 0)}
            unit="weeks"
          />
        </div>

        {tracked && (
          <section className="bg-card rounded-2xl p-4 shadow-sm">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-semibold">{tracked.exerciseName}</h2>
              <span className="text-muted-foreground text-xs">
                last {history.length} weeks
              </span>
            </div>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums">
                {latest} {tracked.unit}
              </span>
              <span className="text-primary text-sm font-medium tabular-nums">
                {delta > 0 ? '+' : ''}
                {delta} {tracked.unit}
              </span>
            </p>
            <div className="mt-3">
              <Sparkline
                values={history.map((point) => point.weight)}
                label={`${tracked.exerciseName} working weight over the last ${history.length} weeks, ending at ${latest} ${tracked.unit}`}
              />
            </div>
          </section>
        )}

        <section className="bg-card divide-border divide-y rounded-2xl shadow-sm">
          <h2 className="sr-only">Recent sessions</h2>
          {sessions?.map((session) => {
            const sessionWorkout = getWorkout(session.workoutId)
            if (!sessionWorkout) return null
            const detail =
              sessionWorkout.kind === 'run'
                ? `${sessionWorkout.durationMinutes} min · ${sessionWorkout.effort}`
                : `${sessionWorkout.exercises.length} exercises · ${totalSets(sessionWorkout)} sets`

            return (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {sessionWorkout.name}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {formatRelativeDate(session.date, todayISO)}
                  </p>
                </div>
                <p className="text-muted-foreground shrink-0 text-sm">
                  {detail}
                </p>
              </div>
            )
          })}
        </section>
      </div>
    </>
  )
}
