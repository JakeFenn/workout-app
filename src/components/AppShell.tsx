import { Outlet } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { TabBar } from '@/components/TabBar'
import { usePlanStore } from '@/store/planStore'
import { useWorkoutStore } from '@/store/workoutStore'

export const AppShell = () => {
  // A failed plan read is at least as serious as a failed session read — it
  // risks silently wiping a user-built plan — so both stores are checked.
  const sessionHydrationError = useWorkoutStore((s) => s.hydrationError)
  const planHydrationError = usePlanStore((s) => s.hydrationError)
  const hydrationError = sessionHydrationError ?? planHydrationError

  return (
    <div className="bg-background mx-auto flex h-[100dvh] w-full max-w-md flex-col">
      {/*
        A failed read looks exactly like a first run — empty. Saying so matters,
        because logging on top of it persists the empty store over history that
        may only have been unreadable.
      */}
      {hydrationError && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 border-b px-5 py-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Saved data couldn't be loaded, so this may look empty. Avoid logging
            until it's resolved — new entries could overwrite it.
          </span>
        </div>
      )}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}
