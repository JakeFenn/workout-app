import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { Preferences } from '@capacitor/preferences'
import { getWorkout, totalSets } from '@/data/workouts'
import {
  completedSetCount,
  exerciseKey,
  isCountComplete,
  setKey,
  type LoggedSet,
  type Session,
} from '@/lib/sessions'

const newSession = (date: string, workoutId: string): Session => {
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

interface SetDefaults {
  weight: number
  reps: number
}

interface WorkoutState {
  /** Every training day ever logged, keyed by ISO date. */
  sessions: Record<string, Session>
  /** Only exercises the user has toggled; absent means the positional default. */
  exerciseExpanded: Record<string, boolean>
  /** False until persisted state has loaded; storage is async on iOS. */
  hasHydrated: boolean
  /** Set when stored state couldn't be read, so it isn't mistaken for empty. */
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
}

const WRITE_DEBOUNCE_MS = 400

// Each mutation persists the whole store, so writes are coalesced and flushed
// on hide/unload rather than re-serialising the history on every tap.
let pendingWrite: { key: string; value: string } | null = null
let writeTimer: number | undefined

const flushWrite = async () => {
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

// UserDefaults on iOS (backed up, not evicted under pressure, unlike WKWebView
// localStorage); falls back to localStorage on web.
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
const withSet = (
  state: WorkoutState,
  date: string,
  workoutId: string,
  exerciseId: string,
  setIndex: number,
  defaults: SetDefaults,
  update: (set: LoggedSet) => LoggedSet,
): Pick<WorkoutState, 'sessions'> => {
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

      // Ticking the final set finishes the session; unticking one un-finishes
      // it. A day marked finished by hand stays finished — it was never
      // complete-by-sets, so the un-finish branch can't fire.
      toggleSet: (date, workoutId, exerciseId, setIndex, defaults) =>
        set((state) => {
          const before = state.sessions[date]
          const total = (before ?? newSession(date, workoutId)).plannedSetCount
          const wasCompleteBySets = isCountComplete(
            completedSetCount(before),
            total,
          )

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
          const isCompleteBySets = isCountComplete(
            completedSetCount(session),
            total,
          )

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
          const key = exerciseKey(workoutId, exerciseId)
          const current = state.exerciseExpanded[key] ?? defaultExpanded
          return {
            exerciseExpanded: { ...state.exerciseExpanded, [key]: !current },
          }
        }),

      setExerciseExpanded: (workoutId, exerciseId, expanded) =>
        set((state) => ({
          exerciseExpanded: {
            ...state.exerciseExpanded,
            [exerciseKey(workoutId, exerciseId)]: expanded,
          },
        })),
    }),
    {
      name: 'workout-session',
      storage: createJSONStorage(() => capacitorStorage),
      partialize: (state) => ({
        sessions: state.sessions,
        exerciseExpanded: state.exerciseExpanded,
      }),
      // Fires with or without stored state, so a first run isn't gated forever.
      onRehydrateStorage: () => (_state, error) => {
        useWorkoutStore.getState().setHydrated(error)
      },
    },
  ),
)
