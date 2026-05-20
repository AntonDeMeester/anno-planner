import { PlannerProvider } from './state/PlannerProvider'
import { PlannerShell } from './shell/PlannerShell'

export default function App() {
  return (
    <PlannerProvider>
      <PlannerShell />
    </PlannerProvider>
  )
}
