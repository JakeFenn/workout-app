import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { capacitorStorage } from '@/lib/persistedStorage'
import { dayWorkoutId, type Workout, type WeeklyPlan } from '@/data/workouts'

interface PlanState {
  /** Weekday (1 = Monday … 7 = Sunday) -> that day's workout. Absent = rest. */
  weeklyPlan: WeeklyPlan
  /** False until persisted state has loaded; storage is async on iOS. */
  hasHydrated: boolean
  /** Set when stored state couldn't be read, so it isn't mistaken for empty. */
  hydrationError: string | null
  setHydrated: (error?: unknown) => void

  setDayWorkout: (weekday: number, input: Omit<Workout, 'id'>) => void
  clearDay: (weekday: number) => void
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set) => ({
      weeklyPlan: {},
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

      setDayWorkout: (weekday, input) =>
        set((state) => ({
          weeklyPlan: {
            ...state.weeklyPlan,
            [weekday]: { ...input, id: dayWorkoutId(weekday) },
          },
        })),

      clearDay: (weekday) =>
        set((state) => {
          const { [weekday]: _removed, ...rest } = state.weeklyPlan
          return { weeklyPlan: rest }
        }),
    }),
    {
      name: 'workout-plan',
      storage: createJSONStorage(() => capacitorStorage),
      partialize: (state) => ({ weeklyPlan: state.weeklyPlan }),
      // Fires with or without stored state, so a first run isn't gated forever.
      onRehydrateStorage: () => (_state, error) => {
        usePlanStore.getState().setHydrated(error)
      },
    },
  ),
)
