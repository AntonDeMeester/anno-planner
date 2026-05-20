import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";

import { REGION_OPTIONS } from "../domain/model";
import { indexedDbMapImageStore, type PlannerMapImageStore } from "./mapImageStore";
import { PlannerActionsContext, PlannerSessionContext, PlannerUiContext } from "./plannerContext";
import { loadPlannerStateFromStorage, persistPlannerSession } from "./plannerPersistence";
import { initialPlannerState, plannerReducer, type PlannerActionApi, type PlannerState } from "./plannerReducer";

type PlannerProviderProps = {
  children: ReactNode;
  mapImageStore?: PlannerMapImageStore;
};

function loadInitialState(): PlannerState {
  try {
    return loadPlannerStateFromStorage(localStorage);
  } catch (err) {
    console.error("anno-planner: saved session JSON could not be read; starting fresh.", err);
    return initialPlannerState;
  }
}

function canCreateObjectUrl(): boolean {
  return typeof URL.createObjectURL === "function";
}

export function PlannerProvider({ children, mapImageStore = indexedDbMapImageStore }: PlannerProviderProps) {
  const [state, dispatch] = useReducer(plannerReducer, undefined, loadInitialState);
  const stateRef = useRef(state);
  const activeMapImageUrlsRef = useRef(new Set<string>());

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const revokeTrackedMapImageUrl = useCallback((url: string | null) => {
    if (!url || !activeMapImageUrlsRef.current.delete(url) || typeof URL.revokeObjectURL !== "function") {
      return;
    }
    URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const activeMapImageUrls = activeMapImageUrlsRef.current;

    void mapImageStore
      .loadAll()
      .then((images) => {
        if (cancelled || !canCreateObjectUrl()) {
          return;
        }

        for (const region of REGION_OPTIONS) {
          const image = images[region];
          if (!image) {
            continue;
          }

          const objectUrl = URL.createObjectURL(image);
          activeMapImageUrls.add(objectUrl);
          revokeTrackedMapImageUrl(stateRef.current.session.mapImageByRegion[region]);
          dispatch({ type: "SET_REGION_MAP_IMAGE", payload: { region, url: objectUrl } });
        }
      })
      .catch((err) => {
        console.error("anno-planner: failed to load saved map images", err);
      });

    return () => {
      cancelled = true;
      if (typeof URL.revokeObjectURL !== "function") {
        activeMapImageUrls.clear();
        return;
      }
      for (const url of activeMapImageUrls) {
        URL.revokeObjectURL(url);
      }
      activeMapImageUrls.clear();
    };
  }, [mapImageStore, revokeTrackedMapImageUrl]);

  useEffect(() => {
    try {
      persistPlannerSession(localStorage, state.session);
    } catch (err) {
      console.error("anno-planner: failed to persist session (storage full or blocked)", err);
    }
  }, [state.session]);

  const actions: PlannerActionApi = useMemo(
    () => ({
      setMapImage: (image) => {
        const region = stateRef.current.ui.mapViewRegion;
        const previousUrl = stateRef.current.session.mapImageByRegion[region];

        if (image instanceof Blob) {
          const objectUrl = canCreateObjectUrl() ? URL.createObjectURL(image) : null;
          if (objectUrl) {
            activeMapImageUrlsRef.current.add(objectUrl);
          }
          revokeTrackedMapImageUrl(previousUrl);
          dispatch({ type: "SET_REGION_MAP_IMAGE", payload: { region, url: objectUrl } });
          void mapImageStore.save(region, image).catch((err) => {
            console.error("anno-planner: failed to save map image", err);
          });
          return;
        }

        revokeTrackedMapImageUrl(previousUrl);
        dispatch({ type: "SET_REGION_MAP_IMAGE", payload: { region, url: image } });
        if (image == null) {
          void mapImageStore.remove(region).catch((err) => {
            console.error("anno-planner: failed to remove saved map image", err);
          });
        }
      },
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
    [mapImageStore, revokeTrackedMapImageUrl],
  );

  return (
    <PlannerActionsContext.Provider value={actions}>
      <PlannerSessionContext.Provider value={state.session}>
        <PlannerUiContext.Provider value={state.ui}>{children}</PlannerUiContext.Provider>
      </PlannerSessionContext.Provider>
    </PlannerActionsContext.Provider>
  );
}
