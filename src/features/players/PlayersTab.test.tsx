import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_PLAYERS } from "../../domain/model";
import { PlannerContext } from "../../state/plannerContext";
import { initialPlannerState } from "../../state/plannerReducer";

import { PlayersTab } from "./PlayersTab";

describe("PlayersTab", () => {
  it("manages players in a dedicated tab", () => {
    const addPlayer = vi.fn();
    const updatePlayer = vi.fn();
    const removePlayer = vi.fn();

    render(
      <PlannerContext.Provider
        value={{
          state: {
            ...initialPlannerState,
            session: {
              ...initialPlannerState.session,
              players: [...DEFAULT_PLAYERS, { id: "custom-1", name: "Antony", color: "#123456", type: "custom" }],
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
            addPlayer,
            updatePlayer,
            removePlayer,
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
        <PlayersTab />
      </PlannerContext.Provider>,
    );

    expect(screen.getByRole("heading", { name: "Players" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Antony")).toBeInTheDocument();
    expect(screen.queryByText("Name for Antony")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Player name for Antony")).not.toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Edit Antony" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Color for Antony")).toHaveValue("#123456");
    expect(screen.queryByLabelText("Color")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Player" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Player" }).textContent).toBe("");
    expect(screen.queryByLabelText("Custom player name")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Custom player color")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add player" }));
    expect(addPlayer).toHaveBeenCalledWith("New player", "#c9a227");
    expect(screen.getByRole("button", { name: "Add player" }).textContent).toBe("");

    fireEvent.change(screen.getByLabelText("Player name for Player"), { target: { value: "Anton" } });
    expect(updatePlayer).toHaveBeenCalledWith("player-self", { name: "Anton" });

    fireEvent.change(screen.getByLabelText("Player name for Antony"), { target: { value: "Antonia" } });
    expect(updatePlayer).toHaveBeenCalledWith("custom-1", { name: "Antonia" });

    fireEvent.change(screen.getByLabelText("Color for Antony"), { target: { value: "#abcdef" } });
    expect(updatePlayer).toHaveBeenCalledWith("custom-1", { color: "#abcdef" });

    fireEvent.click(screen.getByRole("button", { name: "Remove Player" }));
    expect(removePlayer).toHaveBeenCalledWith("player-self");

    fireEvent.click(screen.getByRole("button", { name: "Remove Antony" }));
    expect(removePlayer).toHaveBeenCalledWith("custom-1");
  });
});
