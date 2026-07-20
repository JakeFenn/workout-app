import { Outlet } from 'react-router-dom'
import { TabBar } from '@/components/TabBar'

export function AppShell() {
  return (
    <div className="bg-background mx-auto flex h-[100dvh] w-full max-w-md flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}
