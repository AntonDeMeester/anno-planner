import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PlannerContextValue } from "../../state/plannerContext";
import { PlannerContext } from "../../state/plannerContext";
import { initialPlannerState } from "../../state/plannerReducer";

import { MapBoard } from "./MapBoard";

function renderMapBoard(contextOverrides: Partial<PlannerContextValue> = {}) {
  const state = {
    ...initialPlannerState,
    session: {
      ...initialPlannerState.session,
      islands: [
        { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [] },
        { id: "lat-2", name: "Ostia", region: "Latium" as const, x: 60, y: 60, fertilities: [] },
      ],
      routes: [
        {
          id: "route-1",
          name: "Grain Loop",
          legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
        },
      ],
    },
  };

  const actions = {
    setMapImage: vi.fn(),
    setMapLocked: vi.fn(),
    setMapViewRegion: vi.fn(),
    setSelectedIsland: vi.fn(),
    selectIslandToggleEditor: vi.fn(),
    setHoveredRoute: vi.fn(),
    setRoutePreview: vi.fn(),
    setRegionFilter: vi.fn(),
    setTierFilter: vi.fn(),
    addIsland: vi.fn(),
    addPlayer: vi.fn(),
    updatePlayer: vi.fn(),
    removePlayer: vi.fn(),
    removeIsland: vi.fn(),
    updateIsland: vi.fn(),
    moveIsland: vi.fn(),
    createAssignment: vi.fn(),
    removeAssignment: vi.fn(),
    createRoute: vi.fn(),
    updateRoute: vi.fn(),
    removeRoute: vi.fn(),
    replaceSession: vi.fn(),
    clearRouteError: vi.fn(),
  };

  return render(
    <PlannerContext.Provider value={{ state, actions, ...contextOverrides }}>
      <MapBoard />
    </PlannerContext.Provider>,
  );
}

describe("MapBoard", () => {
  it("does not render route chips on the map controls", () => {
    renderMapBoard();

    expect(screen.queryByRole("button", { name: "Grain Loop" })).not.toBeInTheDocument();
  });

  it("uses icon-only header controls for map actions", () => {
    renderMapBoard();

    expect(screen.getByRole("button", { name: "Add island" }).textContent).toBe("");
    expect(screen.getByRole("button", { name: "Choose map image" }).textContent).toBe("");
  });

  it("renders same-region route preview lines only for the hovered route", () => {
    const { container, rerender } = renderMapBoard();

    expect(container.querySelector(".route-line")).not.toBeInTheDocument();

    const hoveredState = {
      ...initialPlannerState,
      session: {
        ...initialPlannerState.session,
        islands: [
          { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [] },
          { id: "lat-2", name: "Ostia", region: "Latium" as const, x: 60, y: 60, fertilities: [] },
        ],
        routes: [
          {
            id: "route-1",
            name: "Grain Loop",
            legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
          },
        ],
      },
      ui: {
        ...initialPlannerState.ui,
        hoveredRouteId: "route-1",
      },
    };

    rerender(
      <PlannerContext.Provider
        value={{
          state: hoveredState,
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setRegionFilter: vi.fn(),
            setTierFilter: vi.fn(),
            addIsland: vi.fn(),
            addPlayer: vi.fn(),
            updatePlayer: vi.fn(),
            removePlayer: vi.fn(),
            removeIsland: vi.fn(),
            updateIsland: vi.fn(),
            moveIsland: vi.fn(),
            createAssignment: vi.fn(),
            removeAssignment: vi.fn(),
            createRoute: vi.fn(),
            updateRoute: vi.fn(),
            removeRoute: vi.fn(),
            replaceSession: vi.fn(),
            clearRouteError: vi.fn(),
          },
        }}
      >
        <MapBoard />
      </PlannerContext.Provider>,
    );

    expect(container.querySelector(".route-line")).toBeInTheDocument();
  });

  it("renders same-region route lines for routes touching the open island editor", () => {
    const { container } = renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 60, fertilities: [] },
            { id: "lat-3", name: "Capua", region: "Latium", x: 70, y: 30, fertilities: [] },
          ],
          routes: [
            {
              id: "route-1",
              name: "Grain Loop",
              legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
            },
            {
              id: "route-2",
              name: "Olive Run",
              legs: [{ fromIslandId: "lat-2", toIslandId: "lat-3", cargoLines: [] }],
            },
          ],
        },
        ui: {
          ...initialPlannerState.ui,
          editingIslandId: "lat-1",
          selectedIslandId: "lat-1",
        },
      },
    });

    expect(container.querySelectorAll(".route-line")).toHaveLength(1);
  });

  it("renders route preview lines for draft route editor state", () => {
    const { container } = renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 60, fertilities: [] },
          ],
        },
        ui: {
          ...initialPlannerState.ui,
          routePreview: {
            id: "__draft-route-preview__",
            name: "Draft route",
            legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
          },
        },
      },
    });

    const line = container.querySelector(".route-line");
    expect(line).toBeInTheDocument();
    expect(line).toHaveAttribute("x1", "40");
    expect(line).toHaveAttribute("x2", "60");
  });

  it("raises connected island markers above the route overlay only for active route islands", () => {
    renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 60, fertilities: [] },
            { id: "lat-3", name: "Capua", region: "Latium", x: 70, y: 30, fertilities: [] },
          ],
          routes: [
            {
              id: "route-1",
              name: "Grain Loop",
              legs: [{ fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [] }],
            },
          ],
        },
        ui: {
          ...initialPlannerState.ui,
          hoveredRouteId: "route-1",
        },
      },
    });

    expect(screen.getByRole("button", { name: "Rome" })).toHaveClass("is-route-connected");
    expect(screen.getByRole("button", { name: "Ostia" })).toHaveClass("is-route-connected");
    expect(screen.getByRole("button", { name: "Capua" })).not.toHaveClass("is-route-connected");
  });

  it("skips interregional route preview lines", () => {
    const { container } = renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "alb-1", name: "Londinium", region: "Albion", x: 60, y: 60, fertilities: [] },
          ],
          routes: [
            {
              id: "route-1",
              name: "Beaver Shuttle",
              legs: [{ fromIslandId: "alb-1", toIslandId: "lat-1", cargoLines: [] }],
            },
          ],
        },
        ui: {
          ...initialPlannerState.ui,
          hoveredRouteId: "route-1",
        },
      },
    });

    expect(container.querySelector(".route-line")).not.toBeInTheDocument();
  });

  it("selects locked island markers without moving them", () => {
    const moveIsland = vi.fn();
    const setSelectedIsland = vi.fn();
    const selectIslandToggleEditor = vi.fn();

    renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [{ id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] }],
        },
        ui: {
          ...initialPlannerState.ui,
          mapLocked: true,
        },
      },
      actions: {
        setMapImage: vi.fn(),
        setMapLocked: vi.fn(),
        setMapViewRegion: vi.fn(),
        setSelectedIsland,
        selectIslandToggleEditor,
        setHoveredRoute: vi.fn(),
        setRoutePreview: vi.fn(),
        setRegionFilter: vi.fn(),
        setTierFilter: vi.fn(),
        addIsland: vi.fn(),
        addPlayer: vi.fn(),
        updatePlayer: vi.fn(),
        removePlayer: vi.fn(),
        removeIsland: vi.fn(),
        updateIsland: vi.fn(),
        moveIsland,
        createAssignment: vi.fn(),
        removeAssignment: vi.fn(),
        createRoute: vi.fn(),
        updateRoute: vi.fn(),
        removeRoute: vi.fn(),
        replaceSession: vi.fn(),
        clearRouteError: vi.fn(),
      },
    });

    const marker = screen.getByRole("button", { name: "Rome" });
    fireEvent.pointerDown(marker, { clientX: 20, clientY: 20 });
    fireEvent.pointerMove(marker, { clientX: 40, clientY: 40 });
    fireEvent.click(marker);

    expect(setSelectedIsland).toHaveBeenCalledWith("lat-1");
    expect(selectIslandToggleEditor).toHaveBeenCalledWith("lat-1");
    expect(moveIsland).not.toHaveBeenCalled();
  });

  it("uses owner colors for island markers", () => {
    renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          players: [{ id: "player-self", name: "Player", color: "#123456", type: "human" }],
          islands: [{ id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: "player-self" }],
        },
      },
    });

    expect(screen.getByRole("button", { name: "Rome" })).toHaveStyle({ borderColor: "#123456" });
  });

  it("marks unowned island markers for gray styling", () => {
    renderMapBoard({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [{ id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: null }],
        },
      },
    });

    expect(screen.getByRole("button", { name: "Rome" })).toHaveClass("is-unowned");
  });
});
