import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Identifies one logged set: workout → exercise → set index. */
function setKey(workoutId: string, exerciseId: string, setIndex: number) {
  return `${workoutId}:${exerciseId}:${setIndex}`
}

export interface LoggedSet {
  weight: number
  reps: number
  completed: boolean
}

interface WorkoutState {
  /** Sparse map — a set only gets an entry once the user touches it. */
  loggedSets: Record<string, LoggedSet>
  /** Days marked done on the Week tab, as ISO dates. */
  completedDays: string[]

  getSet: (
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    defaults: { weight: number; reps: number },
  ) => LoggedSet
  toggleSet: (
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    defaults: { weight: number; reps: number },
  ) => void
  adjustReps: (
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    delta: number,
    defaults: { weight: number; reps: number },
  ) => void
  setWeight: (
    workoutId: string,
    exerciseId: string,
    setIndex: number,
    weight: number,
    defaults: { weight: number; reps: number },
  ) => void
  completedSetCount: (workoutId: string) => number
  toggleDay: (date: string) => void
  isDayCompleted: (date: string) => boolean
  resetWorkout: (workoutId: string) => void
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      loggedSets: {},
      completedDays: [],

      getSet: (workoutId, exerciseId, setIndex, defaults) =>
        get().loggedSets[setKey(workoutId, exerciseId, setIndex)] ?? {
          weight: defaults.weight,
          reps: defaults.reps,
          completed: false,
        },

      toggleSet: (workoutId, exerciseId, setIndex, defaults) =>
        set((state) => {
          const key = setKey(workoutId, exerciseId, setIndex)
          const current = state.loggedSets[key] ?? {
            weight: defaults.weight,
            reps: defaults.reps,
            completed: false,
          }
          return {
            loggedSets: {
              ...state.loggedSets,
              [key]: { ...current, completed: !current.completed },
            },
          }
        }),

      adjustReps: (workoutId, exerciseId, setIndex, delta, defaults) =>
        set((state) => {
          const key = setKey(workoutId, exerciseId, setIndex)
          const current = state.loggedSets[key] ?? {
            weight: defaults.weight,
            reps: defaults.reps,
            completed: false,
          }
          return {
            loggedSets: {
              ...state.loggedSets,
              [key]: { ...current, reps: Math.max(0, current.reps + delta) },
            },
          }
        }),

      setWeight: (workoutId, exerciseId, setIndex, weight, defaults) =>
        set((state) => {
          const key = setKey(workoutId, exerciseId, setIndex)
          const current = state.loggedSets[key] ?? {
            weight: defaults.weight,
            reps: defaults.reps,
            completed: false,
          }
          return {
            loggedSets: {
              ...state.loggedSets,
              [key]: { ...current, weight: Math.max(0, weight) },
            },
          }
        }),

      completedSetCount: (workoutId) =>
        Object.entries(get().loggedSets).filter(
          ([key, value]) => key.startsWith(`${workoutId}:`) && value.completed,
        ).length,

      toggleDay: (date) =>
        set((state) => ({
          completedDays: state.completedDays.includes(date)
            ? state.completedDays.filter((d) => d !== date)
            : [...state.completedDays, date],
        })),

      isDayCompleted: (date) => get().completedDays.includes(date),

      resetWorkout: (workoutId) =>
        set((state) => ({
          loggedSets: Object.fromEntries(
            Object.entries(state.loggedSets).filter(
              ([key]) => !key.startsWith(`${workoutId}:`),
            ),
          ),
        })),
    }),
    {
      name: 'workout-session',
      partialize: (state) => ({
        loggedSets: state.loggedSets,
        completedDays: state.completedDays,
      }),
    },
  ),
)
