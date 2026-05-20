import { normalizeIslandFertilityIds, sanitizeSessionFertilities } from "../data/fertilities/catalog";
import { CHAIN_BY_ID_WITH_OVERRIDES } from "../data/supplyChains/plannerChains";
import type { PlannerSession, Player, PopulationTier, Region, SupplyChainAssignment, TradeRoute } from "../domain/model";
import { defaultPlannerSession } from "../domain/model";
import { validateTradeRoute } from "../domain/tradeRouteValidation";
import { makeId } from "../lib/id";
import { withSortedIslands } from "../lib/islandOrder";
import { clampPercent } from "../lib/percent";

export const SESSION_STORAGE_KEY = "anno-planner-session-v1";

export type PlannerFilter = "All";

export type PlannerUiState = {
  /** Which regional session map is shown (Latium vs Albion). */
  mapViewRegion: Region;
  selectedIslandId: string | null;
  /** Island editor dock in the Islands tab; toggled from the list or map. */
  editingIslandId: string | null;
  /** UI-only lock: when true, markers can be selected but not dragged. */
  mapLocked: boolean;
  hoveredRouteId: string | null;
  selectedRegion: Region | PlannerFilter;
  selectedTier: PopulationTier | PlannerFilter;
  lastRouteError: string | null;
};

export type PlannerState = {
  session: PlannerSession;
  ui: PlannerUiState;
};

type CreateRoutePayload = Omit<TradeRoute, "id">;
type CreatePlayerPayload = Pick<Player, "name" | "color">;

type PlannerAction =
  | { type: "SET_MAP_IMAGE"; payload: string | null }
  | { type: "SET_MAP_LOCKED"; payload: boolean }
  | { type: "SET_HOVERED_ROUTE"; payload: string | null }
  | { type: "SET_MAP_VIEW_REGION"; payload: Region }
  | { type: "SET_SELECTED_ISLAND"; payload: string | null }
  | { type: "SELECT_ISLAND_TOGGLE_EDITOR"; payload: { islandId: string } }
  | { type: "SET_REGION_FILTER"; payload: Region | PlannerFilter }
  | { type: "SET_TIER_FILTER"; payload: PopulationTier | PlannerFilter }
  | { type: "ADD_ISLAND" }
  | { type: "ADD_PLAYER"; payload: CreatePlayerPayload }
  | { type: "UPDATE_PLAYER"; payload: { playerId: string; patch: Partial<Pick<Player, "name" | "color">> } }
  | { type: "REMOVE_PLAYER"; payload: { playerId: string } }
  | { type: "REMOVE_ISLAND"; payload: { islandId: string } }
  | { type: "UPDATE_ISLAND"; payload: { islandId: string; patch: Partial<PlannerSession["islands"][number]> } }
  | { type: "MOVE_ISLAND"; payload: { islandId: string; x: number; y: number } }
  | {
      type: "UPSERT_ASSIGNMENT";
      payload: {
        islandId: string;
        chainId: string;
        mode: SupplyChainAssignment["mode"];
        stepIds: string[];
      };
    }
  | { type: "REMOVE_ASSIGNMENT"; payload: { assignmentId: string } }
  | { type: "CREATE_ROUTE"; payload: CreateRoutePayload }
  | { type: "UPDATE_ROUTE"; payload: TradeRoute }
  | { type: "REMOVE_ROUTE"; payload: { routeId: string } }
  | { type: "REPLACE_SESSION"; payload: PlannerSession }
  | { type: "CLEAR_ROUTE_ERROR" };

export const initialPlannerState: PlannerState = {
  session: defaultPlannerSession,
  ui: {
    mapViewRegion: "Latium",
    selectedIslandId: null,
    editingIslandId: null,
    mapLocked: false,
    hoveredRouteId: null,
    selectedRegion: "All",
    selectedTier: "All",
    lastRouteError: null,
  },
};

function addIsland(state: PlannerState): PlannerState {
  const island = {
    id: makeId("island"),
    name: `Island ${state.session.islands.length + 1}`,
    region: state.ui.mapViewRegion,
    x: 50,
    y: 50,
    fertilities: [],
    ownerId: null,
  };

  return {
    ...state,
    session: withSortedIslands({
      ...state.session,
      islands: [...state.session.islands, island],
    }),
    ui: {
      ...state.ui,
      selectedIslandId: island.id,
      editingIslandId: island.id,
    },
  };
}

function updateIsland(state: PlannerState, payload: { islandId: string; patch: Partial<PlannerSession["islands"][number]> }): PlannerState {
  return {
    ...state,
    session: withSortedIslands({
      ...state.session,
      islands: state.session.islands.map((island) => {
        if (island.id !== payload.islandId) {
          return island;
        }
        const merged = { ...island, ...payload.patch, id: island.id };
        merged.fertilities = normalizeIslandFertilityIds(merged.fertilities, merged.region);
        return merged;
      }),
    }),
  };
}

function addPlayer(state: PlannerState, payload: CreatePlayerPayload): PlannerState {
  const player: Player = {
    id: makeId("player"),
    name: payload.name.trim() || "Custom player",
    color: payload.color.trim() || "#c9a227",
    type: "custom",
  };

  return {
    ...state,
    session: {
      ...state.session,
      players: [...state.session.players, player],
    },
  };
}

function updatePlayer(state: PlannerState, payload: { playerId: string; patch: Partial<Pick<Player, "name" | "color">> }): PlannerState {
  return {
    ...state,
    session: {
      ...state.session,
      players: state.session.players.map((player) =>
        player.id === payload.playerId ? { ...player, ...payload.patch, id: player.id } : player,
      ),
    },
  };
}

function removePlayer(state: PlannerState, payload: { playerId: string }): PlannerState {
  return {
    ...state,
    session: {
      ...state.session,
      players: state.session.players.filter((player) => player.id !== payload.playerId),
      islands: state.session.islands.map((island) => (island.ownerId === payload.playerId ? { ...island, ownerId: null } : island)),
    },
  };
}

function routeTouchesIsland(route: TradeRoute, islandId: string): boolean {
  return route.legs.some((leg) => leg.fromIslandId === islandId || leg.toIslandId === islandId);
}

function removeIsland(state: PlannerState, payload: { islandId: string }): PlannerState {
  return {
    ...state,
    session: {
      ...state.session,
      islands: state.session.islands.filter((island) => island.id !== payload.islandId),
      assignments: state.session.assignments.filter((assignment) => assignment.islandId !== payload.islandId),
      routes: state.session.routes.filter((route) => !routeTouchesIsland(route, payload.islandId)),
    },
    ui: {
      ...state.ui,
      selectedIslandId: state.ui.selectedIslandId === payload.islandId ? null : state.ui.selectedIslandId,
      editingIslandId: state.ui.editingIslandId === payload.islandId ? null : state.ui.editingIslandId,
    },
  };
}

function moveIsland(state: PlannerState, payload: { islandId: string; x: number; y: number }): PlannerState {
  return {
    ...state,
    session: withSortedIslands({
      ...state.session,
      islands: state.session.islands.map((island) =>
        island.id === payload.islandId ? { ...island, x: clampPercent(payload.x), y: clampPercent(payload.y) } : island,
      ),
    }),
  };
}

function upsertAssignment(
  state: PlannerState,
  payload: {
    islandId: string;
    chainId: string;
    mode: SupplyChainAssignment["mode"];
    stepIds: string[];
  },
): PlannerState {
  const existing = state.session.assignments.find(
    (assignment) => assignment.islandId === payload.islandId && assignment.chainId === payload.chainId,
  );
  const assignment = {
    id: existing?.id ?? makeId("assignment"),
    islandId: payload.islandId,
    chainId: payload.chainId,
    mode: payload.mode,
    stepIds: payload.stepIds,
  } satisfies SupplyChainAssignment;

  const assignments = existing
    ? state.session.assignments.map((current) => (current.id === existing.id ? assignment : current))
    : [...state.session.assignments, assignment];

  return {
    ...state,
    session: {
      ...state.session,
      assignments,
    },
  };
}

function routeTouchesAssignment(route: TradeRoute, assignmentId: string): boolean {
  return route.legs.some((leg) =>
    leg.cargoLines.some((line) => line.pickup.source === "assignment" && line.pickup.assignmentId === assignmentId),
  );
}

function removeAssignment(state: PlannerState, payload: { assignmentId: string }): PlannerState {
  return {
    ...state,
    session: {
      ...state.session,
      assignments: state.session.assignments.filter((assignment) => assignment.id !== payload.assignmentId),
      routes: state.session.routes.filter((route) => !routeTouchesAssignment(route, payload.assignmentId)),
    },
  };
}

function createRoute(state: PlannerState, payload: CreateRoutePayload): PlannerState {
  const route: TradeRoute = {
    id: makeId("route"),
    name: payload.name.trim() || "Route",
    legs: payload.legs,
  };
  const validation = validateTradeRoute(route, state.session, {
    chainById: CHAIN_BY_ID_WITH_OVERRIDES,
  });

  if (!validation.ok) {
    return {
      ...state,
      ui: {
        ...state.ui,
        lastRouteError: validation.error,
      },
    };
  }

  return {
    ...state,
    session: {
      ...state.session,
      routes: [...state.session.routes, route],
    },
    ui: {
      ...state.ui,
      lastRouteError: null,
    },
  };
}

function updateRoute(state: PlannerState, payload: TradeRoute): PlannerState {
  const validation = validateTradeRoute(payload, state.session, {
    chainById: CHAIN_BY_ID_WITH_OVERRIDES,
  });
  if (!validation.ok) {
    return {
      ...state,
      ui: {
        ...state.ui,
        lastRouteError: validation.error,
      },
    };
  }

  const exists = state.session.routes.some((r) => r.id === payload.id);
  if (!exists) {
    return state;
  }

  return {
    ...state,
    session: {
      ...state.session,
      routes: state.session.routes.map((r) => (r.id === payload.id ? payload : r)),
    },
    ui: {
      ...state.ui,
      lastRouteError: null,
    },
  };
}

function removeRoute(state: PlannerState, payload: { routeId: string }): PlannerState {
  return {
    ...state,
    session: {
      ...state.session,
      routes: state.session.routes.filter((route) => route.id !== payload.routeId),
    },
  };
}

export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState {
  switch (action.type) {
    case "SET_MAP_IMAGE": {
      const region = state.ui.mapViewRegion;
      return {
        ...state,
        session: {
          ...state.session,
          mapImageByRegion: {
            ...state.session.mapImageByRegion,
            [region]: action.payload,
          },
        },
      };
    }
    case "SET_MAP_LOCKED":
      return {
        ...state,
        ui: { ...state.ui, mapLocked: action.payload },
      };
    case "SET_HOVERED_ROUTE":
      return {
        ...state,
        ui: { ...state.ui, hoveredRouteId: action.payload },
      };
    case "SET_MAP_VIEW_REGION": {
      const nextRegion = action.payload;
      return {
        ...state,
        ui: {
          ...state.ui,
          mapViewRegion: nextRegion,
          selectedIslandId: null,
          editingIslandId: null,
        },
      };
    }
    case "SET_SELECTED_ISLAND": {
      const payload = action.payload;
      const island = payload ? state.session.islands.find((i) => i.id === payload) : undefined;
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedIslandId: payload,
          mapViewRegion: island ? island.region : state.ui.mapViewRegion,
          editingIslandId: payload === null ? null : state.ui.editingIslandId === payload ? state.ui.editingIslandId : null,
        },
      };
    }
    case "SELECT_ISLAND_TOGGLE_EDITOR": {
      const { islandId } = action.payload;
      const island = state.session.islands.find((i) => i.id === islandId);
      const closingEditor = state.ui.editingIslandId === islandId;
      const nextEditing = closingEditor ? null : islandId;
      const nextSelected = closingEditor ? null : islandId;
      const nextMapViewRegion = closingEditor ? state.ui.mapViewRegion : island ? island.region : state.ui.mapViewRegion;
      return {
        ...state,
        ui: {
          ...state.ui,
          mapViewRegion: nextMapViewRegion,
          selectedIslandId: nextSelected,
          editingIslandId: nextEditing,
        },
      };
    }
    case "SET_REGION_FILTER":
      return {
        ...state,
        ui: { ...state.ui, selectedRegion: action.payload },
      };
    case "SET_TIER_FILTER":
      return {
        ...state,
        ui: { ...state.ui, selectedTier: action.payload },
      };
    case "ADD_ISLAND":
      return addIsland(state);
    case "ADD_PLAYER":
      return addPlayer(state, action.payload);
    case "UPDATE_PLAYER":
      return updatePlayer(state, action.payload);
    case "REMOVE_PLAYER":
      return removePlayer(state, action.payload);
    case "REMOVE_ISLAND":
      return removeIsland(state, action.payload);
    case "UPDATE_ISLAND":
      return updateIsland(state, action.payload);
    case "MOVE_ISLAND":
      return moveIsland(state, action.payload);
    case "UPSERT_ASSIGNMENT":
      return upsertAssignment(state, action.payload);
    case "REMOVE_ASSIGNMENT":
      return removeAssignment(state, action.payload);
    case "CREATE_ROUTE":
      return createRoute(state, action.payload);
    case "UPDATE_ROUTE":
      return updateRoute(state, action.payload);
    case "REMOVE_ROUTE":
      return removeRoute(state, action.payload);
    case "REPLACE_SESSION": {
      const nextSession = withSortedIslands(sanitizeSessionFertilities(action.payload));
      return {
        ...state,
        session: nextSession,
        ui: {
          ...state.ui,
          mapViewRegion: "Latium",
          selectedIslandId: null,
          editingIslandId: null,
          lastRouteError: null,
        },
      };
    }
    case "CLEAR_ROUTE_ERROR":
      return {
        ...state,
        ui: {
          ...state.ui,
          lastRouteError: null,
        },
      };
    default:
      return state;
  }
}

export type PlannerActionApi = {
  setMapImage: (url: string | null) => void;
  setMapLocked: (locked: boolean) => void;
  setHoveredRoute: (routeId: string | null) => void;
  setMapViewRegion: (region: Region) => void;
  setSelectedIsland: (islandId: string | null) => void;
  selectIslandToggleEditor: (islandId: string) => void;
  setRegionFilter: (value: Region | PlannerFilter) => void;
  setTierFilter: (value: PopulationTier | PlannerFilter) => void;
  addIsland: () => void;
  addPlayer: (name: string, color: string) => void;
  updatePlayer: (playerId: string, patch: Partial<Pick<Player, "name" | "color">>) => void;
  removePlayer: (playerId: string) => void;
  removeIsland: (islandId: string) => void;
  updateIsland: (islandId: string, patch: Partial<PlannerSession["islands"][number]>) => void;
  moveIsland: (islandId: string, x: number, y: number) => void;
  createAssignment: (islandId: string, chainId: string, mode: SupplyChainAssignment["mode"], stepIds: string[]) => void;
  removeAssignment: (assignmentId: string) => void;
  createRoute: (draft: CreateRoutePayload) => void;
  updateRoute: (route: TradeRoute) => void;
  removeRoute: (routeId: string) => void;
  replaceSession: (session: PlannerSession) => void;
  clearRouteError: () => void;
};
