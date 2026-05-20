import type { PlannerSession, Player, PopulationTier, Region, SupplyChainAssignment, TradeRoute } from "../domain/model";
import { defaultPlannerSession } from "../domain/model";
import { plannerSessionReducer } from "./plannerSessionReducer";
import { plannerUiReducer } from "./plannerUiReducer";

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
  routePreview: TradeRoute | null;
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

export type PlannerAction =
  | { type: "SET_REGION_MAP_IMAGE"; payload: { region: Region; url: string | null } }
  | { type: "SET_MAP_LOCKED"; payload: boolean }
  | { type: "SET_HOVERED_ROUTE"; payload: string | null }
  | { type: "SET_ROUTE_PREVIEW"; payload: TradeRoute | null }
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
    routePreview: null,
    selectedRegion: "All",
    selectedTier: "All",
    lastRouteError: null,
  },
};

export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState {
  const sessionReduction = plannerSessionReducer(state, action);
  const session = sessionReduction?.session ?? state.session;
  const ui = plannerUiReducer(state.ui, action, session, sessionReduction);

  if (!sessionReduction && ui === state.ui) {
    return state;
  }

  return { session, ui };
}

export type PlannerActionApi = {
  setMapImage: (image: File | string | null) => void;
  setMapLocked: (locked: boolean) => void;
  setHoveredRoute: (routeId: string | null) => void;
  setRoutePreview: (route: TradeRoute | null) => void;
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
