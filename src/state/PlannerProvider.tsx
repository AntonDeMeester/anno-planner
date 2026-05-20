import { useEffect, useMemo, useReducer, type ReactNode } from "react";

import { migrateSession } from "../lib/sessionIO";
import { PlannerActionsContext, PlannerSessionContext, PlannerUiContext } from "./plannerContext";
import { initialPlannerState, plannerReducer, SESSION_STORAGE_KEY, type PlannerActionApi, type PlannerState } from "./plannerReducer";

type PlannerProviderProps = {
  children: ReactNode;
};

function loadInitialState(): PlannerState {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return initialPlannerState;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const session = migrateSession(parsed);
    return {
      ...initialPlannerState,
      session,
      ui: {
        ...initialPlannerState.ui,
        selectedIslandId: null,
        editingIslandId: null,
      },
    };
  } catch (err) {
    console.error("anno-planner: saved session JSON could not be read; starting fresh.", err);
    return initialPlannerState;
  }
}

export function PlannerProvider({ children }: PlannerProviderProps) {
  const [state, dispatch] = useReducer(plannerReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state.session));
    } catch (err) {
      console.error("anno-planner: failed to persist session (storage full or blocked)", err);
    }
  }, [state.session]);

  const actions: PlannerActionApi = useMemo(
    () => ({
      setMapImage: (url) => dispatch({ type: "SET_MAP_IMAGE", payload: url }),
      setMapLocked: (locked) => dispatch({ type: "SET_MAP_LOCKED", payload: locked }),
      setHoveredRoute: (routeId) => dispatch({ type: "SET_HOVERED_ROUTE", payload: routeId }),
      setRoutePreview: (route) => dispatch({ type: "SET_ROUTE_PREVIEW", payload: route }),
      setMapViewRegion: (region) => dispatch({ type: "SET_MAP_VIEW_REGION", payload: region }),
      setSelectedIsland: (islandId) => dispatch({ type: "SET_SELECTED_ISLAND", payload: islandId }),
      selectIslandToggleEditor: (islandId) => dispatch({ type: "SELECT_ISLAND_TOGGLE_EDITOR", payload: { islandId } }),
      setRegionFilter: (value) => dispatch({ type: "SET_REGION_FILTER", payload: value }),
      setTierFilter: (value) => dispatch({ type: "SET_TIER_FILTER", payload: value }),
      addIsland: () => dispatch({ type: "ADD_ISLAND" }),
      addPlayer: (name, color) => dispatch({ type: "ADD_PLAYER", payload: { name, color } }),
      updatePlayer: (playerId, patch) => dispatch({ type: "UPDATE_PLAYER", payload: { playerId, patch } }),
      removePlayer: (playerId) => dispatch({ type: "REMOVE_PLAYER", payload: { playerId } }),
      removeIsland: (islandId) => dispatch({ type: "REMOVE_ISLAND", payload: { islandId } }),
      updateIsland: (islandId, patch) => dispatch({ type: "UPDATE_ISLAND", payload: { islandId, patch } }),
      moveIsland: (islandId, x, y) => dispatch({ type: "MOVE_ISLAND", payload: { islandId, x, y } }),
      createAssignment: (islandId, chainId, mode, stepIds) =>
        dispatch({
          type: "UPSERT_ASSIGNMENT",
          payload: { islandId, chainId, mode, stepIds },
        }),
      removeAssignment: (assignmentId) =>
        dispatch({
          type: "REMOVE_ASSIGNMENT",
          payload: { assignmentId },
        }),
      createRoute: (draft) => dispatch({ type: "CREATE_ROUTE", payload: draft }),
      updateRoute: (route) => dispatch({ type: "UPDATE_ROUTE", payload: route }),
      removeRoute: (routeId) => dispatch({ type: "REMOVE_ROUTE", payload: { routeId } }),
      replaceSession: (session) => dispatch({ type: "REPLACE_SESSION", payload: session }),
      clearRouteError: () => dispatch({ type: "CLEAR_ROUTE_ERROR" }),
    }),
    [dispatch],
  );

  return (
    <PlannerActionsContext.Provider value={actions}>
      <PlannerSessionContext.Provider value={state.session}>
        <PlannerUiContext.Provider value={state.ui}>{children}</PlannerUiContext.Provider>
      </PlannerSessionContext.Provider>
    </PlannerActionsContext.Provider>
  );
}
