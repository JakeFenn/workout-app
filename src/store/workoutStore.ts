import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { capacitorStorage } from '@/lib/persistedStorage'
import { lookupWorkout, totalSets } from '@/data/workouts'
import { usePlanStore } from '@/store/planStore'
import {
  completedSetCount,
  exerciseKey,
  isCountComplete,
  setKey,
  type LoggedSet,
  type Session,
} from '@/lib/sessions'

const newSession = (date: string, workoutId: string): Session => {
  const workout = lookupWorkout(usePlanStore.getState().weeklyPlan, workoutId)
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
  sessions: Record<string, Session>
  exerciseExpanded: Record<string, boolean>
  hasHydrated: boolean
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
      onRehydrateStorage: () => (_state, error) => {
        useWorkoutStore.getState().setHydrated(error)
      },
    },
  ),
)
