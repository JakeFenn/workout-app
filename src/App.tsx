import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Workout } from '@/routes/Workout/workout'
import { Week } from '@/routes/Week/week'
import { Progress } from '@/routes/Progress/progress'

const App = () => {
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
