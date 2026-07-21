import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Workout } from '@/routes/Workout'
import { Week } from '@/routes/Week'
import { Progress } from '@/routes/Progress'

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Workout />} />
        <Route path="day/:date" element={<Workout />} />
        <Route path="week" element={<Week />} />
        <Route path="week/:weekStart" element={<Week />} />
        <Route path="progress" element={<Progress />} />
      </Route>
    </Routes>
  )
}

export default App
