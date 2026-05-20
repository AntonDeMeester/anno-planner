import { describe, expect, it } from "vitest";

import { DEFAULT_PLAYERS, type PlannerSession } from "../domain/model";

import { initialPlannerState, plannerReducer, type PlannerState } from "./plannerReducer";

function stateWithIsland(sessionPatch: Partial<PlannerSession> = {}): PlannerState {
  const island = {
    id: "island-1",
    name: "Harbor",
    region: "Latium" as const,
    x: 50,
    y: 50,
    fertilities: ["product-2070", "product-31701", "invalid"],
  };

  return {
    ...initialPlannerState,
    session: {
      ...initialPlannerState.session,
      islands: [island],
      ...sessionPatch,
    },
    ui: {
      ...initialPlannerState.ui,
      selectedIslandId: island.id,
    },
  };
}

describe("plannerReducer", () => {
  it("clamps island coordinates when moving", () => {
    let state: PlannerState = stateWithIsland();
    state = plannerReducer(state, {
      type: "MOVE_ISLAND",
      payload: { islandId: "island-1", x: 200, y: -30 },
    });
    expect(state.session.islands[0].x).toBe(100);
    expect(state.session.islands[0].y).toBe(0);
  });

  it("drops fertilities that do not belong to the island region after update", () => {
    let state: PlannerState = stateWithIsland();
    state = plannerReducer(state, {
      type: "UPDATE_ISLAND",
      payload: { islandId: "island-1", patch: { region: "Albion" } },
    });
    expect(state.session.islands[0].region).toBe("Albion");
    expect(state.session.islands[0].fertilities).toEqual(["product-31701"]);
  });

  it("keeps only catalog ids for the target region when region changes with valid ids", () => {
    let state: PlannerState = stateWithIsland({
      islands: [
        {
          id: "island-1",
          name: "Harbor",
          region: "Latium",
          x: 50,
          y: 50,
          fertilities: ["product-2070", "product-2086"],
        },
      ],
    });
    state = plannerReducer(state, {
      type: "UPDATE_ISLAND",
      payload: { islandId: "island-1", patch: { region: "Albion" } },
    });
    expect(state.session.islands[0].fertilities).toEqual([]);
  });

  it("clears selection when switching map region tabs", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium",
          x: 40,
          y: 40,
          fertilities: [],
        },
        {
          id: "alb-1",
          name: "Londinium",
          region: "Albion",
          x: 60,
          y: 55,
          fertilities: [],
        },
      ],
    };

    let state: PlannerState = {
      ...initialPlannerState,
      session,
      ui: {
        ...initialPlannerState.ui,
        mapViewRegion: "Latium",
        selectedIslandId: "lat-1",
        editingIslandId: "lat-1",
      },
    };

    state = plannerReducer(state, { type: "SET_MAP_VIEW_REGION", payload: "Albion" });
    expect(state.ui.mapViewRegion).toBe("Albion");
    expect(state.ui.selectedIslandId).toBeNull();
    expect(state.ui.editingIslandId).toBeNull();

    state = plannerReducer(state, { type: "SET_MAP_VIEW_REGION", payload: "Latium" });
    expect(state.ui.mapViewRegion).toBe("Latium");
    expect(state.ui.selectedIslandId).toBeNull();
  });

  it("toggles map lock in UI state without changing session data", () => {
    const state = plannerReducer(initialPlannerState, { type: "SET_MAP_LOCKED", payload: true });

    expect(state.ui.mapLocked).toBe(true);
    expect(state.session).toBe(initialPlannerState.session);
  });

  it("tracks the hovered route in UI state without changing session data", () => {
    const state = plannerReducer(initialPlannerState, { type: "SET_HOVERED_ROUTE", payload: "route-1" });

    expect(state.ui.hoveredRouteId).toBe("route-1");
    expect(state.session).toBe(initialPlannerState.session);
  });

  it("assigns island owners and creates custom players", () => {
    let state: PlannerState = stateWithIsland();

    state = plannerReducer(state, {
      type: "ADD_PLAYER",
      payload: { name: "Antony", color: "#f2b84b" },
    });

    const custom = state.session.players.find((player) => player.name === "Antony");
    expect(custom).toBeDefined();

    state = plannerReducer(state, {
      type: "UPDATE_ISLAND",
      payload: { islandId: "island-1", patch: { ownerId: custom?.id } },
    });

    expect(state.session.islands[0].ownerId).toBe(custom?.id);
  });

  it("switches the map region when selecting an island from another sheet", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium",
          x: 40,
          y: 40,
          fertilities: [],
        },
        {
          id: "alb-1",
          name: "Londinium",
          region: "Albion",
          x: 60,
          y: 55,
          fertilities: [],
        },
      ],
    };

    let state: PlannerState = {
      ...initialPlannerState,
      session,
      ui: {
        ...initialPlannerState.ui,
        mapViewRegion: "Latium",
        selectedIslandId: "lat-1",
        editingIslandId: null,
      },
    };

    state = plannerReducer(state, {
      type: "SELECT_ISLAND_TOGGLE_EDITOR",
      payload: { islandId: "alb-1" },
    });
    expect(state.ui.mapViewRegion).toBe("Albion");
    expect(state.ui.selectedIslandId).toBe("alb-1");
    expect(state.ui.editingIslandId).toBe("alb-1");
  });

  it("sanitizes fertilities when replacing the whole session", () => {
    const incoming: PlannerSession = {
      version: 3,
      mapImageByRegion: { Latium: null, Albion: null },
      players: DEFAULT_PLAYERS,
      islands: [
        {
          id: "x",
          name: "X",
          region: "Latium",
          x: 1,
          y: 2,
          fertilities: ["product-2072", "nope"],
        },
      ],
      assignments: [],
      routes: [],
    };

    const state = plannerReducer(initialPlannerState, {
      type: "REPLACE_SESSION",
      payload: incoming,
    });
    expect(state.session.islands[0].fertilities).toEqual(["product-2072"]);
  });

  it("orders islands alphabetically within each region (Latium block, then Albion)", () => {
    const incoming: PlannerSession = {
      version: 3,
      mapImageByRegion: { Latium: null, Albion: null },
      players: DEFAULT_PLAYERS,
      islands: [
        { id: "lat-b", name: "Beta Port", region: "Latium", x: 1, y: 1, fertilities: [] },
        { id: "alb-z", name: "Zoo Cove", region: "Albion", x: 2, y: 2, fertilities: [] },
        { id: "lat-a", name: "Alpha Bay", region: "Latium", x: 3, y: 3, fertilities: [] },
        { id: "alb-a", name: "Amber Isle", region: "Albion", x: 4, y: 4, fertilities: [] },
      ],
      assignments: [],
      routes: [],
    };

    const state = plannerReducer(initialPlannerState, {
      type: "REPLACE_SESSION",
      payload: incoming,
    });
    expect(state.session.islands.map((i) => i.id)).toEqual(["lat-a", "lat-b", "alb-a", "alb-z"]);
    expect(state.ui.selectedIslandId).toBeNull();
  });

  it("clears selection when toggling the island editor closed", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium",
          x: 40,
          y: 40,
          fertilities: [],
        },
      ],
    };

    let state: PlannerState = {
      ...initialPlannerState,
      session,
      ui: {
        ...initialPlannerState.ui,
        mapViewRegion: "Latium",
        selectedIslandId: "lat-1",
        editingIslandId: "lat-1",
      },
    };

    state = plannerReducer(state, {
      type: "SELECT_ISLAND_TOGGLE_EDITOR",
      payload: { islandId: "lat-1" },
    });
    expect(state.ui.selectedIslandId).toBeNull();
    expect(state.ui.editingIslandId).toBeNull();
  });

  it("creates and updates assignment for same island+chain pair", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium",
          x: 40,
          y: 40,
          fertilities: [],
        },
      ],
      assignments: [],
      routes: [],
    };

    let state: PlannerState = { ...initialPlannerState, session };
    state = plannerReducer(state, {
      type: "UPSERT_ASSIGNMENT",
      payload: {
        islandId: "lat-1",
        chainId: "latium-bread",
        mode: "full",
        stepIds: ["latium-bread-wheat-farm", "latium-bread-bakery"],
      },
    });
    expect(state.session.assignments).toHaveLength(1);
    const created = state.session.assignments[0];
    expect(created.mode).toBe("full");

    state = plannerReducer(state, {
      type: "UPSERT_ASSIGNMENT",
      payload: {
        islandId: "lat-1",
        chainId: "latium-bread",
        mode: "partial",
        stepIds: ["latium-bread-bakery"],
      },
    });
    expect(state.session.assignments).toHaveLength(1);
    expect(state.session.assignments[0].id).toBe(created.id);
    expect(state.session.assignments[0].mode).toBe("partial");
    expect(state.session.assignments[0].stepIds).toEqual(["latium-bread-bakery"]);
  });

  it("removes assignment and any linked routes", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium",
          x: 40,
          y: 40,
          fertilities: [],
        },
        {
          id: "lat-2",
          name: "Ostia",
          region: "Latium",
          x: 60,
          y: 45,
          fertilities: [],
        },
      ],
      assignments: [
        {
          id: "assignment-1",
          islandId: "lat-1",
          chainId: "latium-bread",
          mode: "full",
          stepIds: ["latium-bread-wheat-farm", "latium-bread-bakery"],
        },
      ],
      routes: [
        {
          id: "route-1",
          name: "Bread run",
          legs: [
            {
              fromIslandId: "lat-1",
              toIslandId: "lat-2",
              cargoLines: [
                {
                  pickup: {
                    good: "Bread",
                    source: "assignment",
                    assignmentId: "assignment-1",
                    stepId: "latium-bread-bakery",
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    const state = plannerReducer(
      { ...initialPlannerState, session },
      { type: "REMOVE_ASSIGNMENT", payload: { assignmentId: "assignment-1" } },
    );
    expect(state.session.assignments).toEqual([]);
    expect(state.session.routes).toEqual([]);
  });

  it("removes islands with dependent assignments and routes", () => {
    const session: PlannerSession = {
      ...initialPlannerState.session,
      islands: [
        { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: null },
        { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 45, fertilities: [], ownerId: null },
      ],
      assignments: [
        {
          id: "assignment-1",
          islandId: "lat-1",
          chainId: "latium-bread",
          mode: "full",
          stepIds: ["latium-bread-wheat-farm", "latium-bread-bakery"],
        },
      ],
      routes: [
        {
          id: "route-1",
          name: "Bread run",
          legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
        },
      ],
    };

    const state = plannerReducer(
      {
        ...initialPlannerState,
        session,
        ui: { ...initialPlannerState.ui, selectedIslandId: "lat-1", editingIslandId: "lat-1" },
      },
      { type: "REMOVE_ISLAND", payload: { islandId: "lat-1" } },
    );

    expect(state.session.islands.map((island) => island.id)).toEqual(["lat-2"]);
    expect(state.session.assignments).toEqual([]);
    expect(state.session.routes).toEqual([]);
    expect(state.ui.selectedIslandId).toBeNull();
    expect(state.ui.editingIslandId).toBeNull();
  });
});
