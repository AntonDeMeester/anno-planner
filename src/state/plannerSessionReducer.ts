import { normalizeIslandFertilityIds, sanitizeSessionFertilities } from "../data/fertilities/catalog";
import { CHAIN_BY_ID_WITH_OVERRIDES } from "../data/supplyChains/plannerChains";
import type { PlannerSession, Player, SupplyChainAssignment, TradeRoute } from "../domain/model";
import { validateTradeRoute } from "../domain/tradeRouteValidation";
import { makeId } from "../lib/id";
import { withSortedIslands } from "../lib/islandOrder";
import { clampPercent } from "../lib/percent";
import type { PlannerAction, PlannerState } from "./plannerReducer";

type SessionReduction = {
  session: PlannerSession;
  addedIslandId?: string;
  routeError?: string | null;
};

function routeTouchesIsland(route: TradeRoute, islandId: string): boolean {
  return route.legs.some((leg) => leg.fromIslandId === islandId || leg.toIslandId === islandId);
}

function routeTouchesAssignment(route: TradeRoute, assignmentId: string): boolean {
  return route.legs.some((leg) =>
    leg.cargoLines.some((line) => line.pickup.source === "assignment" && line.pickup.assignmentId === assignmentId),
  );
}

function addIsland(state: PlannerState): SessionReduction {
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
    session: withSortedIslands({
      ...state.session,
      islands: [...state.session.islands, island],
    }),
    addedIslandId: island.id,
  };
}

function updateIsland(
  session: PlannerSession,
  payload: { islandId: string; patch: Partial<PlannerSession["islands"][number]> },
): PlannerSession {
  return withSortedIslands({
    ...session,
    islands: session.islands.map((island) => {
      if (island.id !== payload.islandId) {
        return island;
      }
      const merged = { ...island, ...payload.patch, id: island.id };
      merged.fertilities = normalizeIslandFertilityIds(merged.fertilities, merged.region);
      return merged;
    }),
  });
}

function addPlayer(session: PlannerSession, payload: Pick<Player, "name" | "color">): PlannerSession {
  const player: Player = {
    id: makeId("player"),
    name: payload.name.trim() || "Custom player",
    color: payload.color.trim() || "#c9a227",
    type: "custom",
  };

  return {
    ...session,
    players: [...session.players, player],
  };
}

function upsertAssignment(
  session: PlannerSession,
  payload: {
    islandId: string;
    chainId: string;
    mode: SupplyChainAssignment["mode"];
    stepIds: string[];
  },
): PlannerSession {
  const existing = session.assignments.find(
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
    ? session.assignments.map((current) => (current.id === existing.id ? assignment : current))
    : [...session.assignments, assignment];

  return {
    ...session,
    assignments,
  };
}

function createRoute(session: PlannerSession, payload: Omit<TradeRoute, "id">): SessionReduction {
  const route: TradeRoute = {
    id: makeId("route"),
    name: payload.name.trim() || "Route",
    legs: payload.legs,
  };
  const validation = validateTradeRoute(route, session, {
    chainById: CHAIN_BY_ID_WITH_OVERRIDES,
  });

  if (!validation.ok) {
    return { session, routeError: validation.error };
  }

  return {
    session: {
      ...session,
      routes: [...session.routes, route],
    },
    routeError: null,
  };
}

function updateRoute(session: PlannerSession, route: TradeRoute): SessionReduction {
  const validation = validateTradeRoute(route, session, {
    chainById: CHAIN_BY_ID_WITH_OVERRIDES,
  });
  if (!validation.ok) {
    return { session, routeError: validation.error };
  }

  const exists = session.routes.some((current) => current.id === route.id);
  if (!exists) {
    return { session };
  }

  return {
    session: {
      ...session,
      routes: session.routes.map((current) => (current.id === route.id ? route : current)),
    },
    routeError: null,
  };
}

export function plannerSessionReducer(state: PlannerState, action: PlannerAction): SessionReduction | null {
  switch (action.type) {
    case "SET_REGION_MAP_IMAGE":
      return {
        session: {
          ...state.session,
          mapImageByRegion: {
            ...state.session.mapImageByRegion,
            [action.payload.region]: action.payload.url,
          },
        },
      };
    case "ADD_ISLAND":
      return addIsland(state);
    case "ADD_PLAYER":
      return { session: addPlayer(state.session, action.payload) };
    case "UPDATE_PLAYER":
      return {
        session: {
          ...state.session,
          players: state.session.players.map((player) =>
            player.id === action.payload.playerId ? { ...player, ...action.payload.patch, id: player.id } : player,
          ),
        },
      };
    case "REMOVE_PLAYER":
      return {
        session: {
          ...state.session,
          players: state.session.players.filter((player) => player.id !== action.payload.playerId),
          islands: state.session.islands.map((island) =>
            island.ownerId === action.payload.playerId ? { ...island, ownerId: null } : island,
          ),
        },
      };
    case "REMOVE_ISLAND":
      return {
        session: {
          ...state.session,
          islands: state.session.islands.filter((island) => island.id !== action.payload.islandId),
          assignments: state.session.assignments.filter((assignment) => assignment.islandId !== action.payload.islandId),
          routes: state.session.routes.filter((route) => !routeTouchesIsland(route, action.payload.islandId)),
        },
      };
    case "UPDATE_ISLAND":
      return { session: updateIsland(state.session, action.payload) };
    case "MOVE_ISLAND":
      return {
        session: withSortedIslands({
          ...state.session,
          islands: state.session.islands.map((island) =>
            island.id === action.payload.islandId
              ? { ...island, x: clampPercent(action.payload.x), y: clampPercent(action.payload.y) }
              : island,
          ),
        }),
      };
    case "UPSERT_ASSIGNMENT":
      return { session: upsertAssignment(state.session, action.payload) };
    case "REMOVE_ASSIGNMENT":
      return {
        session: {
          ...state.session,
          assignments: state.session.assignments.filter((assignment) => assignment.id !== action.payload.assignmentId),
          routes: state.session.routes.filter((route) => !routeTouchesAssignment(route, action.payload.assignmentId)),
        },
      };
    case "CREATE_ROUTE":
      return createRoute(state.session, action.payload);
    case "UPDATE_ROUTE":
      return updateRoute(state.session, action.payload);
    case "REMOVE_ROUTE":
      return {
        session: {
          ...state.session,
          routes: state.session.routes.filter((route) => route.id !== action.payload.routeId),
        },
      };
    case "REPLACE_SESSION":
      return { session: withSortedIslands(sanitizeSessionFertilities(action.payload)) };
    default:
      return null;
  }
}
