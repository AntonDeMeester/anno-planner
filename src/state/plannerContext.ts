import { createContext } from 'react'

import type { PlannerActionApi, PlannerState } from './plannerReducer'

export type PlannerContextValue = {
  state: PlannerState
  actions: PlannerActionApi
}

export const PlannerContext = createContext<PlannerContextValue | null>(null)
