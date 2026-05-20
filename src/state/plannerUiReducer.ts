import type { PlannerSession } from "../domain/model";
import type { PlannerAction, PlannerUiState } from "./plannerReducer";

type SessionReduction = {
  addedIslandId?: string;
  routeError?: string | null;
};

export function plannerUiReducer(
  ui: PlannerUiState,
  action: PlannerAction,
  session: PlannerSession,
  sessionReduction: SessionReduction | null,
): PlannerUiState {
  switch (action.type) {
    case "SET_MAP_LOCKED":
      return { ...ui, mapLocked: action.payload };
    case "SET_HOVERED_ROUTE":
      return { ...ui, hoveredRouteId: action.payload };
    case "SET_ROUTE_PREVIEW":
      return { ...ui, routePreview: action.payload };
    case "SET_MAP_VIEW_REGION":
      return {
        ...ui,
        mapViewRegion: action.payload,
        selectedIslandId: null,
        editingIslandId: null,
      };
    case "SET_SELECTED_ISLAND": {
      const island = action.payload ? session.islands.find((candidate) => candidate.id === action.payload) : undefined;
      return {
        ...ui,
        selectedIslandId: action.payload,
        mapViewRegion: island ? island.region : ui.mapViewRegion,
        editingIslandId: action.payload === null ? null : ui.editingIslandId === action.payload ? ui.editingIslandId : null,
      };
    }
    case "SELECT_ISLAND_TOGGLE_EDITOR": {
      const island = session.islands.find((candidate) => candidate.id === action.payload.islandId);
      const closingEditor = ui.editingIslandId === action.payload.islandId;
      const nextEditing = closingEditor ? null : action.payload.islandId;
      const nextSelected = closingEditor ? null : action.payload.islandId;
      return {
        ...ui,
        mapViewRegion: closingEditor ? ui.mapViewRegion : island ? island.region : ui.mapViewRegion,
        selectedIslandId: nextSelected,
        editingIslandId: nextEditing,
      };
    }
    case "SET_REGION_FILTER":
      return { ...ui, selectedRegion: action.payload };
    case "SET_TIER_FILTER":
      return { ...ui, selectedTier: action.payload };
    case "ADD_ISLAND":
      return sessionReduction?.addedIslandId
        ? {
            ...ui,
            selectedIslandId: sessionReduction.addedIslandId,
            editingIslandId: sessionReduction.addedIslandId,
          }
        : ui;
    case "REMOVE_ISLAND":
      return {
        ...ui,
        selectedIslandId: ui.selectedIslandId === action.payload.islandId ? null : ui.selectedIslandId,
        editingIslandId: ui.editingIslandId === action.payload.islandId ? null : ui.editingIslandId,
      };
    case "CREATE_ROUTE":
    case "UPDATE_ROUTE":
      return sessionReduction && "routeError" in sessionReduction ? { ...ui, lastRouteError: sessionReduction.routeError ?? null } : ui;
    case "REPLACE_SESSION":
      return {
        ...ui,
        mapViewRegion: "Latium",
        selectedIslandId: null,
        editingIslandId: null,
        routePreview: null,
        lastRouteError: null,
      };
    case "CLEAR_ROUTE_ERROR":
      return {
        ...ui,
        lastRouteError: null,
      };
    default:
      return ui;
  }
}
