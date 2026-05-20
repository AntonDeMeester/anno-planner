import { createContext } from "react";

import type { PlannerActionApi, PlannerState, PlannerUiState } from "./plannerReducer";
import type { PlannerSession } from "../domain/model";

export type PlannerContextValue = {
  state: PlannerState;
  actions: PlannerActionApi;
};

/**
 * Legacy combined context kept for tests and gradual migration. App runtime uses
 * split contexts so session, UI, and action consumers subscribe independently.
 */
export const PlannerContext = createContext<PlannerContextValue | null>(null);

export const PlannerSessionContext = createContext<PlannerSession | null>(null);
export const PlannerUiContext = createContext<PlannerUiState | null>(null);
export const PlannerActionsContext = createContext<PlannerActionApi | null>(null);
