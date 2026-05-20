import { useContext } from "react";

import { plannerSessionSchema, type PlannerSession } from "../domain/model";
import { parseSession } from "../lib/sessionIO";
import type { PlannerContextValue } from "./plannerContext";
import { PlannerContext } from "./plannerContext";
import type { PlannerFilter } from "./plannerReducer";

function usePlannerContext(): PlannerContextValue {
  const context = useContext(PlannerContext);
  if (!context) {
    throw new Error("Planner context is unavailable outside PlannerProvider.");
  }
  return context;
}

export function usePlannerState() {
  return usePlannerContext().state;
}

export function usePlannerActions() {
  return usePlannerContext().actions;
}

export function usePlannerFacade() {
  const { state, actions } = usePlannerContext();
  return {
    session: state.session,
    mapViewRegion: state.ui.mapViewRegion,
    mapLocked: state.ui.mapLocked,
    hoveredRouteId: state.ui.hoveredRouteId,
    selectedIslandId: state.ui.selectedIslandId,
    editingIslandId: state.ui.editingIslandId,
    selectedRegion: state.ui.selectedRegion as PlannerSession["islands"][number]["region"] | PlannerFilter,
    selectedTier: state.ui.selectedTier,
    lastRouteError: state.ui.lastRouteError,
    ...actions,
  };
}

export function importSessionFromJson(json: string): PlannerSession {
  return parseSession(json);
}

export function isValidSession(input: unknown): input is PlannerSession {
  return plannerSessionSchema.safeParse(input).success;
}
