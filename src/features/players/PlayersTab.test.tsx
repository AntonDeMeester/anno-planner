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
              players: [
                ...DEFAULT_PLAYERS,
                { id: "custom-1", name: "Antony", color: "#123456", type: "custom" },
              ],
            },
          },
          actions: {
            setMapImage: vi.fn(),
            setMapLocked: vi.fn(),
            setHoveredRoute: vi.fn(),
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
    expect(screen.getByLabelText("Player name for Antony")).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Edit Antony" })).toBeInTheDocument();
    expect(screen.getByLabelText("Color for Antony")).toHaveValue("#123456");
    expect(screen.queryByLabelText("Color")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Player" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Custom player name")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Custom player color")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add player" }));
    expect(addPlayer).toHaveBeenCalledWith("New player", "#c9a227");

    fireEvent.click(screen.getByRole("button", { name: "Edit Player" }));
    expect(screen.getByLabelText("Player name for Player")).not.toHaveAttribute("readonly");
    fireEvent.change(screen.getByLabelText("Player name for Player"), { target: { value: "Anton" } });
    expect(updatePlayer).not.toHaveBeenCalledWith("player-self", { name: "Anton" });
    fireEvent.click(screen.getByRole("button", { name: "Save Player" }));
    expect(updatePlayer).toHaveBeenCalledWith("player-self", { name: "Anton" });

    fireEvent.click(screen.getByRole("button", { name: "Edit Antony" }));
    fireEvent.change(screen.getByLabelText("Player name for Antony"), { target: { value: "Antonia" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Antony" }));
    expect(updatePlayer).toHaveBeenCalledWith("custom-1", { name: "Antonia" });

    fireEvent.change(screen.getByLabelText("Color for Antony"), { target: { value: "#abcdef" } });
    expect(updatePlayer).toHaveBeenCalledWith("custom-1", { color: "#abcdef" });

    fireEvent.click(screen.getByRole("button", { name: "Remove Player" }));
    expect(removePlayer).toHaveBeenCalledWith("player-self");

    fireEvent.click(screen.getByRole("button", { name: "Remove Antony" }));
    expect(removePlayer).toHaveBeenCalledWith("custom-1");
  });
});
