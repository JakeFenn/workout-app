import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { Preferences } from '@capacitor/preferences'
import { getWorkout, totalSets } from '@/data/workouts'

/**
 * One logged set. Entries exist as soon as the user touches a set (adjusting a
 * weight before lifting it is normal), so `completed` is what marks it done —
 * presence alone does not.
 */
export interface LoggedSet {
  exerciseId: string
  setIndex: number
  weight: number
  reps: number
  completed: boolean
}

/**
 * A training day. Sessions are keyed by date and never overwritten by later
 * ones, which is what makes real history possible.
 *
 * `sets` is a map keyed `exerciseId:setIndex` rather than an array purely for
 * update ergonomics — flattening to rows for export or a future SQL table is
 * a one-liner.
 *
 * `finishedAt` is the *only* record of completion. It is deliberately stored
 * rather than re-derived from the plan: editing `workouts.ts` later (adding an
 * exercise, changing set counts) must not retroactively un-complete sessions
 * that were finished under the old plan.
 *
 * `plannedSetCount` / `plannedExerciseCount` snapshot what the plan asked for
 * on the day, for the same reason — history has to stay readable against the
 * plan that produced it.
 */
export interface Session {
  date: string
  workoutId: string
  sets: Record<string, LoggedSet>
  startedAt: string
  finishedAt?: string
  plannedSetCount: number
  plannedExerciseCount: number
}

function newSession(date: string, workoutId: string): Session {
  const workout = getWorkout(workoutId)
  return {
    date,
    workoutId,
    sets: {},
    startedAt: new Date().toISOString(),
    plannedSetCount: workout ? totalSets(workout) : 0,
    plannedExerciseCount: workout?.exercises.length ?? 0,
  }
}

function countCompleted(session: Session): number {
  return Object.values(session.sets).filter((s) => s.completed).length
}

export function setKey(exerciseId: string, setIndex: number) {
  return `${exerciseId}:${setIndex}`
}

interface SetDefaults {
  weight: number
  reps: number
}

interface WorkoutState {
  /** Every training day ever logged, keyed by ISO date. */
  sessions: Record<string, Session>
  /**
   * Explicit expand/collapse choices, keyed `workoutId:exerciseId`. Only
   * exercises the user has actually toggled get an entry — anything absent
   * falls back to the positional default (first exercise open, rest closed).
   */
  exerciseExpanded: Record<string, boolean>
  /** False until persisted state has loaded; storage is async on iOS. */
  hasHydrated: boolean
  /**
   * Set when the stored state could not be read. Without this a failed load is
   * indistinguishable from a first run, and the next write would persist an
   * empty store over data that was merely unreadable.
   */
  hydrationError: string | null
  setHydrated: (error?: unknown) => void

  toggleSet: (
    date: string,
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    defaults: SetDefaults,
  ) => void
  adjustReps: (
    date: string,
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    delta: number,
    defaults: SetDefaults,
  ) => void
  setWeight: (
    date: string,
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    weight: number,
    defaults: SetDefaults,
  ) => void
  toggleSessionFinished: (date: string, workoutId: string) => void
  toggleExerciseExpanded: (
    workoutId: string,
    exerciseId: string,
    defaultExpanded: boolean,
  ) => void
  setExerciseExpanded: (
    workoutId: string,
    exerciseId: string,
    expanded: boolean,
  ) => void
  clearSession: (date: string) => void
}

/**
 * On iOS this is UserDefaults, which the OS includes in device backups and
 * does not evict under storage pressure — unlike WKWebView's localStorage,
 * which it treats as discardable cache. On the web it falls back to
 * localStorage automatically.
 */
const WRITE_DEBOUNCE_MS = 400

/**
 * Every mutation persists the whole store, so an undebounced write would
 * re-serialize the entire training history on each rep tap and each keystroke
 * in a weight field. Coalescing into one trailing write keeps a long history
 * from making the UI stutter mid-workout.
 *
 * The pending write is flushed when the page is hidden or unloaded, so
 * backgrounding the app never costs the last few seconds of logging.
 */
let pendingWrite: { key: string; value: string } | null = null
let writeTimer: number | undefined

async function flushWrite() {
  if (writeTimer !== undefined) {
    clearTimeout(writeTimer)
    writeTimer = undefined
  }
  const write = pendingWrite
  pendingWrite = null
  if (write) await Preferences.set(write)
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushWrite()
  })
  window.addEventListener('pagehide', () => void flushWrite())
}

const capacitorStorage: StateStorage = {
  getItem: async (name) => (await Preferences.get({ key: name })).value,
  setItem: (name, value) => {
    pendingWrite = { key: name, value }
    if (writeTimer !== undefined) clearTimeout(writeTimer)
    writeTimer = window.setTimeout(() => void flushWrite(), WRITE_DEBOUNCE_MS)
  },
  removeItem: async (name) => {
    pendingWrite = null
    await Preferences.remove({ key: name })
  },
}

/** Creates the session on first interaction, then applies `update` to one set. */
function withSet(
  state: WorkoutState,
  date: string,
  workoutId: string,
  exerciseId: string,
  setIndex: number,
  defaults: SetDefaults,
  update: (set: LoggedSet) => LoggedSet,
): Pick<WorkoutState, 'sessions'> {
  const session: Session = state.sessions[date] ?? newSession(date, workoutId)

  const key = setKey(exerciseId, setIndex)
  const current: LoggedSet = session.sets[key] ?? {
    exerciseId,
    setIndex,
    weight: defaults.weight,
    reps: defaults.reps,
    completed: false,
  }

  return {
    sessions: {
      ...state.sessions,
      [date]: {
        ...session,
        sets: { ...session.sets, [key]: update(current) },
      },
    },
  }
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set) => ({
      sessions: {},
      exerciseExpanded: {},
      hasHydrated: false,
      hydrationError: null,
      setHydrated: (error) =>
        set({
          hasHydrated: true,
          hydrationError: error
            ? error instanceof Error
              ? error.message
              : String(error)
            : null,
        }),

      /**
       * Ticking the final set marks the whole session finished, and unticking
       * one un-marks it. `finishedAt` is the single source of truth for
       * completion, so the Week tab's checkbox and the set list can never
       * disagree — and a day marked finished by hand while only partly logged
       * stays finished, because it was never complete-by-sets to begin with.
       */
      toggleSet: (date, workoutId, exerciseId, setIndex, defaults) =>
        set((state) => {
          const before = state.sessions[date]
          const total = (before ?? newSession(date, workoutId)).plannedSetCount
          const wasCompleteBySets =
            total > 0 && before !== undefined && countCompleted(before) >= total

          const next = withSet(
            state,
            date,
            workoutId,
            exerciseId,
            setIndex,
            defaults,
            (s) => ({ ...s, completed: !s.completed }),
          )

          const session = next.sessions[date]
          const isCompleteBySets =
            total > 0 && countCompleted(session) >= total

          let finishedAt = session.finishedAt
          if (isCompleteBySets && !finishedAt) {
            finishedAt = new Date().toISOString()
          } else if (wasCompleteBySets && !isCompleteBySets) {
            finishedAt = undefined
          }

          return {
            sessions: {
              ...next.sessions,
              [date]: { ...session, finishedAt },
            },
          }
        }),

      adjustReps: (date, workoutId, exerciseId, setIndex, delta, defaults) =>
        set((state) =>
          withSet(
            state,
            date,
            workoutId,
            exerciseId,
            setIndex,
            defaults,
            (s) => ({ ...s, reps: Math.max(0, s.reps + delta) }),
          ),
        ),

      setWeight: (date, workoutId, exerciseId, setIndex, weight, defaults) =>
        set((state) =>
          withSet(
            state,
            date,
            workoutId,
            exerciseId,
            setIndex,
            defaults,
            (s) => ({ ...s, weight: Math.max(0, weight) }),
          ),
        ),

      toggleSessionFinished: (date, workoutId) =>
        set((state) => {
          const session: Session =
            state.sessions[date] ?? newSession(date, workoutId)
          return {
            sessions: {
              ...state.sessions,
              [date]: {
                ...session,
                finishedAt: session.finishedAt
                  ? undefined
                  : new Date().toISOString(),
              },
            },
          }
        }),

      toggleExerciseExpanded: (workoutId, exerciseId, defaultExpanded) =>
        set((state) => {
          const key = `${workoutId}:${exerciseId}`
          const current = state.exerciseExpanded[key] ?? defaultExpanded
          return {
            exerciseExpanded: { ...state.exerciseExpanded, [key]: !current },
          }
        }),

      setExerciseExpanded: (workoutId, exerciseId, expanded) =>
        set((state) => ({
          exerciseExpanded: {
            ...state.exerciseExpanded,
            [`${workoutId}:${exerciseId}`]: expanded,
          },
        })),

      clearSession: (date) =>
        set((state) => {
          const { [date]: _removed, ...rest } = state.sessions
          return { sessions: rest }
        }),
    }),
    {
      name: 'workout-session',
      storage: createJSONStorage(() => capacitorStorage),
      partialize: (state) => ({
        sessions: state.sessions,
        exerciseExpanded: state.exerciseExpanded,
      }),
      // Fires whether or not stored state existed, so a first-run user is not
      // stuck behind the hydration gate. The error argument is forwarded rather
      // than dropped — see `hydrationError`.
      onRehydrateStorage: () => (_state, error) => {
        useWorkoutStore.getState().setHydrated(error)
      },
    },
  ),
)
