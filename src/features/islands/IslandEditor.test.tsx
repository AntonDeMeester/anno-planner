import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_PLAYERS } from "../../domain/model";
import { PlannerContext } from "../../state/plannerContext";
import { initialPlannerState } from "../../state/plannerReducer";

import { IslandEditor } from "./IslandEditor";

describe("IslandEditor", () => {
  it("assigns owners without managing the player list", () => {
    const updateIsland = vi.fn();
    const island = { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [], ownerId: null };
    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              islands: [island],
              players: DEFAULT_PLAYERS,
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
            setRegionFilter: vi.fn(),
            setTierFilter: vi.fn(),
            addIsland: vi.fn(),
            addPlayer: vi.fn(),
            updatePlayer: vi.fn(),
            removePlayer: vi.fn(),
            removeIsland: vi.fn(),
            updateIsland,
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
        <IslandEditor island={island} />
      </PlannerContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Owner: Unowned/ }));
    const ownerOptions = within(screen.getByRole("listbox", { name: "Owner" })).getAllByRole("option");
    expect(ownerOptions.at(-1)).toHaveTextContent("Unowned");
    expect(within(ownerOptions[0]).getByTestId("player-option-color")).toHaveStyle({ backgroundColor: DEFAULT_PLAYERS[0].color });
    fireEvent.click(within(screen.getByRole("listbox", { name: "Owner" })).getByRole("option", { name: "Player" }));
    expect(updateIsland).toHaveBeenCalledWith("lat-1", { ownerId: "player-self" });

    const addFertilityButton = screen.getByRole("button", { name: "Add fertility" });
    expect(addFertilityButton.textContent).toBe("");
    fireEvent.click(addFertilityButton);
    expect(screen.getByRole("textbox", { name: "Search fertilities" })).toBeInTheDocument();
    expect(document.querySelector(".fertility-ms-popover-layer__backdrop")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Custom player name")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add custom player" })).not.toBeInTheDocument();
  });

  it("shows touching routes and confirms island removal", () => {
    const removeIsland = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const island = { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [], ownerId: null };
    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              islands: [island, { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 40, fertilities: [], ownerId: null }],
              routes: [
                {
                  id: "route-1",
                  name: "Grain Loop",
                  legs: [
                    {
                      fromIslandId: "lat-1",
                      toIslandId: "lat-2",
                      cargoLines: [{ pickup: { source: "fertility", good: "Grain" } }],
                    },
                  ],
                },
              ],
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
            setRegionFilter: vi.fn(),
            setTierFilter: vi.fn(),
            addIsland: vi.fn(),
            addPlayer: vi.fn(),
            updatePlayer: vi.fn(),
            removePlayer: vi.fn(),
            removeIsland,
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
        <IslandEditor island={island} />
      </PlannerContext.Provider>,
    );

    expect(screen.getByText("Grain Loop")).toBeInTheDocument();
    expect(screen.getByText("Rome -> Ostia")).toBeInTheDocument();
    expect(screen.getByText("Grain")).toBeInTheDocument();

    const removeIslandButton = screen.getByRole("button", { name: "Remove Island" });
    expect(removeIslandButton).toHaveTextContent("Remove Island");
    fireEvent.click(removeIslandButton);
    expect(confirm).toHaveBeenCalledWith(
      "Are you sure you want to delete this island (Rome)? Assignments and routes using it will be removed too.",
    );
    expect(removeIsland).toHaveBeenCalledWith("lat-1");
    confirm.mockRestore();
  });

  it("renders assigned production as removable chips", () => {
    const removeAssignment = vi.fn();
    const island = { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [], ownerId: null };
    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              islands: [island],
              assignments: [
                {
                  id: "assignment-1",
                  islandId: "lat-1",
                  chainId: "latium-porridge",
                  mode: "full",
                  stepIds: ["latium-porridge-oat-farm", "latium-porridge-porridge-stand"],
                },
              ],
            },
            ui: {
              ...initialPlannerState.ui,
              selectedIslandId: island.id,
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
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
            removeAssignment,
            createRoute: vi.fn(),
            updateRoute: vi.fn(),
            removeRoute: vi.fn(),
            replaceSession: vi.fn(),
            clearRouteError: vi.fn(),
          },
        }}
      >
        <IslandEditor island={island} />
      </PlannerContext.Provider>,
    );

    const removeButton = screen.getByRole("button", { name: "Remove Porridge (Porridge)" });
    expect(removeButton).toHaveTextContent("Porridge");

    fireEvent.click(removeButton);
    expect(removeAssignment).toHaveBeenCalledWith("assignment-1");
  });

  it("does not remove the island when deletion confirmation is cancelled", () => {
    const removeIsland = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const island = { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [], ownerId: null };
    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              islands: [island],
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
            setRegionFilter: vi.fn(),
            setTierFilter: vi.fn(),
            addIsland: vi.fn(),
            addPlayer: vi.fn(),
            updatePlayer: vi.fn(),
            removePlayer: vi.fn(),
            removeIsland,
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
        <IslandEditor island={island} />
      </PlannerContext.Provider>,
    );

    const removeIslandButton = screen.getByRole("button", { name: "Remove Island" });
    expect(removeIslandButton).toHaveTextContent("Remove Island");
    fireEvent.click(removeIslandButton);

    expect(confirm).toHaveBeenCalledWith(
      "Are you sure you want to delete this island (Rome)? Assignments and routes using it will be removed too.",
    );
    expect(removeIsland).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("opens production chains in a tier-grouped dropdown", () => {
    const createAssignment = vi.fn();
    const island = { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: [], ownerId: null };
    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              islands: [island],
            },
            ui: {
              ...initialPlannerState.ui,
              selectedIslandId: island.id,
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
            setRoutePreview: vi.fn(),
            setMapViewRegion: vi.fn(),
            setSelectedIsland: vi.fn(),
            selectIslandToggleEditor: vi.fn(),
            setRegionFilter: vi.fn(),
            setTierFilter: vi.fn(),
            addIsland: vi.fn(),
            addPlayer: vi.fn(),
            updatePlayer: vi.fn(),
            removePlayer: vi.fn(),
            removeIsland: vi.fn(),
            updateIsland: vi.fn(),
            moveIsland: vi.fn(),
            createAssignment,
            removeAssignment: vi.fn(),
            createRoute: vi.fn(),
            updateRoute: vi.fn(),
            removeRoute: vi.fn(),
            replaceSession: vi.fn(),
            clearRouteError: vi.fn(),
          },
        }}
      >
        <IslandEditor island={island} />
      </PlannerContext.Provider>,
    );

    const addProductionButton = screen.getByRole("button", { name: "Add production" });
    expect(addProductionButton.textContent).toBe("");
    fireEvent.click(addProductionButton);
    fireEvent.change(screen.getByRole("textbox", { name: "Search production" }), { target: { value: "pile" } });

    const listbox = screen.getByRole("listbox", { name: "Production chains" });
    expect(within(listbox).getByText("Liberti")).toBeInTheDocument();

    fireEvent.click(within(listbox).getByRole("option", { name: /Pileus/ }));
    expect(createAssignment).toHaveBeenCalledWith(
      "lat-1",
      "latium-pileus",
      "full",
      expect.arrayContaining(["latium-pileus-sheep-farm", "latium-pileus-pileus-felter"]),
    );
  });
});
