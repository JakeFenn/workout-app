import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { capacitorStorage } from '@/lib/persistedStorage'
import { dayWorkoutId, type Workout, type WeeklyPlan } from '@/data/workouts'

interface PlanState {
  weeklyPlan: WeeklyPlan
  hasHydrated: boolean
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
      onRehydrateStorage: () => (_state, error) => {
        usePlanStore.getState().setHydrated(error)
      },
    },
  ),
)
