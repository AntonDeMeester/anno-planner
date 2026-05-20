import { useContext } from "react";

import { plannerSessionSchema, type PlannerSession } from "../domain/model";
import { parseSession } from "../lib/sessionIO";
import { PlannerActionsContext, PlannerContext, PlannerSessionContext, PlannerUiContext } from "./plannerContext";
import type { PlannerActionApi, PlannerFilter, PlannerState, PlannerUiState } from "./plannerReducer";

function useLegacyPlannerContext() {
  return useContext(PlannerContext);
}

export function usePlannerSession(): PlannerSession {
  const session = useContext(PlannerSessionContext);
  const legacy = useLegacyPlannerContext();
  const resolved = session ?? legacy?.state.session;
  if (!resolved) {
    throw new Error("Planner session context is unavailable outside PlannerProvider.");
  }
  return resolved;
}

export function usePlannerUi(): PlannerUiState {
  const ui = useContext(PlannerUiContext);
  const legacy = useLegacyPlannerContext();
  const resolved = ui ?? legacy?.state.ui;
  if (!resolved) {
    throw new Error("Planner UI context is unavailable outside PlannerProvider.");
  }
  return resolved;
}

export function usePlannerState(): PlannerState {
  const legacy = useLegacyPlannerContext();
  const session = usePlannerSession();
  const ui = usePlannerUi();
  return legacy?.state ?? { session, ui };
}

export function usePlannerActions(): PlannerActionApi {
  const actions = useContext(PlannerActionsContext);
  const legacy = useLegacyPlannerContext();
  const resolved = actions ?? legacy?.actions;
  if (!resolved) {
    throw new Error("Planner actions context is unavailable outside PlannerProvider.");
  }
  return resolved;
}

export function usePlannerFacade() {
  const session = usePlannerSession();
  const ui = usePlannerUi();
  const actions = usePlannerActions();
  return {
    session,
    mapViewRegion: ui.mapViewRegion,
    mapLocked: ui.mapLocked,
    hoveredRouteId: ui.hoveredRouteId,
    routePreview: ui.routePreview,
    selectedIslandId: ui.selectedIslandId,
    editingIslandId: ui.editingIslandId,
    selectedRegion: ui.selectedRegion as PlannerSession["islands"][number]["region"] | PlannerFilter,
    selectedTier: ui.selectedTier,
    lastRouteError: ui.lastRouteError,
    ...actions,
  };
}

export function importSessionFromJson(json: string): PlannerSession {
  return parseSession(json);
}

export function isValidSession(input: unknown): input is PlannerSession {
  return plannerSessionSchema.safeParse(input).success;
}
