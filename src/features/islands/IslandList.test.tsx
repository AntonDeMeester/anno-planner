import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PlannerContextValue } from "../../state/plannerContext";
import { PlannerContext } from "../../state/plannerContext";
import { initialPlannerState } from "../../state/plannerReducer";

import { IslandList } from "./IslandList";

function renderIslandList(contextOverrides: Partial<PlannerContextValue> = {}) {
  const state = {
    ...initialPlannerState,
    session: {
      ...initialPlannerState.session,
      islands: [
        {
          id: "lat-1",
          name: "Rome",
          region: "Latium" as const,
          x: 40,
          y: 40,
          fertilities: ["product-31695"],
          ownerId: "player-self",
        },
        { id: "alb-1", name: "Londinium", region: "Albion" as const, x: 20, y: 30, fertilities: ["product-31695"] },
      ],
      assignments: [
        {
          id: "assignment-1",
          islandId: "lat-1",
          chainId: "latium-porridge",
          mode: "full" as const,
          stepIds: ["latium-porridge-oat-farm", "latium-porridge-porridge-stand"],
        },
      ],
    },
  };

  const actions = {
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
    removeAssignment: vi.fn(),
    createRoute: vi.fn(),
    updateRoute: vi.fn(),
    removeRoute: vi.fn(),
    replaceSession: vi.fn(),
    clearRouteError: vi.fn(),
  };

  return render(
    <PlannerContext.Provider value={{ state, actions, ...contextOverrides }}>
      <IslandList />
    </PlannerContext.Provider>,
  );
}

function chooseDropdownOption(label: string, currentValue: string, optionName: string) {
  const trigger = screen
    .getAllByRole("button", { name: new RegExp(`${label}: ${currentValue}`) })
    .find((button) => button.classList.contains("select-popover__trigger"));
  expect(trigger).toBeDefined();
  fireEvent.click(trigger as HTMLElement);
  fireEvent.click(within(screen.getByRole("listbox", { name: label })).getAllByRole("option", { name: optionName })[0]);
}

describe("IslandList", () => {
  it("collapses regions and filters islands by fertility and production", () => {
    renderIslandList();

    const romeRow = screen.getByRole("button", { name: /Rome/ });
    const identity = romeRow.querySelector(".island-index__identity");
    expect(identity).toBeInTheDocument();
    expect(within(identity as HTMLElement).getByText("Rome")).toBeInTheDocument();
    expect(within(identity as HTMLElement).getByText("Player")).toBeInTheDocument();
    const metrics = romeRow.querySelector(".island-index__metrics");
    expect(metrics).toBeInTheDocument();
    expect(within(metrics as HTMLElement).getByText("Fertility")).toBeInTheDocument();
    expect(within(metrics as HTMLElement).getByText("Production")).toBeInTheDocument();

    const collapseLatium = screen.getByRole("button", { name: "Collapse Latium islands" });
    expect(within(collapseLatium).queryByText("Hide")).not.toBeInTheDocument();
    expect(collapseLatium.querySelector(".island-index__collapse-caret")).toBeInTheDocument();

    fireEvent.click(collapseLatium);
    expect(screen.queryByRole("button", { name: /Rome/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Londinium/ })).toBeInTheDocument();

    const expandLatium = screen.getByRole("button", { name: "Expand Latium islands" });
    expect(within(expandLatium).queryByText("Show")).not.toBeInTheDocument();
    expect(expandLatium.querySelector(".island-index__collapse-caret")).toBeInTheDocument();

    fireEvent.click(expandLatium);
    chooseDropdownOption("Production", "All", "Porridge");
    expect(screen.getByRole("button", { name: /Rome/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Londinium/ })).not.toBeInTheDocument();

    chooseDropdownOption("Production", "Porridge", "All");
    chooseDropdownOption("Fertility", "All", "Resin");
    expect(screen.getByRole("button", { name: /Rome/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Londinium/ })).not.toBeInTheDocument();

    chooseDropdownOption("Fertility", "Resin", "All");
    chooseDropdownOption("Owner", "All", "Player");
    expect(screen.getByRole("button", { name: /Rome/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Londinium/ })).not.toBeInTheDocument();

    chooseDropdownOption("Owner", "Player", "Unowned");
    expect(screen.queryByRole("button", { name: /Rome/ })).not.toBeInTheDocument();
    const londiniumRow = screen.getByRole("button", { name: /Londinium/ });
    expect(londiniumRow).toBeInTheDocument();
    expect(within(londiniumRow).getByText("Unowned")).toHaveClass("island-index__owner--unowned");
  });

  it("scrolls to the active map region group when no island is selected", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    renderIslandList({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "alb-1", name: "Londinium", region: "Albion", x: 20, y: 30, fertilities: [] },
          ],
        },
        ui: {
          ...initialPlannerState.ui,
          mapViewRegion: "Albion",
        },
      },
    });

    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("only shows fertility filter options for regions that actually have that fertility selected", () => {
    renderIslandList({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: ["product-31695"], ownerId: null },
            { id: "alb-1", name: "Londinium", region: "Albion", x: 20, y: 30, fertilities: [], ownerId: null },
          ],
        },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /Fertility: All/ }));
    const fertilityList = within(screen.getByRole("listbox", { name: "Fertility" }));
    expect(fertilityList.getAllByRole("option", { name: "Resin" })).toHaveLength(1);
    expect(fertilityList.getByTitle("Resin")).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Resin \(/ })).not.toBeInTheDocument();
  });

  it("shows icons in production filter options", () => {
    renderIslandList();

    fireEvent.click(screen.getByRole("button", { name: /Production: All/ }));
    const productionList = within(screen.getByRole("listbox", { name: "Production" }));
    expect(productionList.getByRole("option", { name: "Porridge" })).toBeInTheDocument();
    expect(productionList.getByTitle("Porridge")).toBeInTheDocument();
  });

  it("sorts islands by player order and keeps unowned islands last within each region", () => {
    renderIslandList({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          players: [
            { id: "player-a", name: "Anton", color: "#c9a227", type: "human" },
            { id: "player-b", name: "Bianca", color: "#78a0dc", type: "custom" },
          ],
          islands: [
            { id: "lat-unowned-a", name: "Alpha Unowned", region: "Latium", x: 10, y: 10, fertilities: [], ownerId: null },
            { id: "lat-b", name: "B Port", region: "Latium", x: 20, y: 20, fertilities: [], ownerId: "player-b" },
            { id: "lat-a", name: "A Port", region: "Latium", x: 30, y: 30, fertilities: [], ownerId: "player-a" },
            { id: "lat-unowned-z", name: "Zeta Unowned", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: undefined },
          ],
        },
      },
    });

    const latiumRows = within(screen.getByRole("list", { name: "Latium islands" })).getAllByRole("button");
    expect(latiumRows.map((row) => row.querySelector(".island-index__name")?.textContent)).toEqual([
      "A Port",
      "B Port",
      "Alpha Unowned",
      "Zeta Unowned",
    ]);
  });

  it("shows owner filter options in player-list order with color markers and unowned last", () => {
    renderIslandList({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          players: [
            { id: "player-a", name: "Anton", color: "#c9a227", type: "human" },
            { id: "player-b", name: "Bianca", color: "#78a0dc", type: "custom" },
          ],
          islands: [{ id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: "player-a" }],
        },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /Owner: All/ }));

    const options = within(screen.getByRole("listbox", { name: "Owner" })).getAllByRole("option");
    expect(options.map((option) => option.textContent?.replace("✓", ""))).toEqual(["All", "Anton", "Bianca", "Unowned"]);
    expect(within(options[1]).getByTestId("player-option-color")).toHaveStyle({ backgroundColor: "#c9a227" });
    expect(within(options[2]).getByTestId("player-option-color")).toHaveStyle({ backgroundColor: "#78a0dc" });
    expect(within(options[3]).getByTestId("player-option-color")).toBeInTheDocument();
  });
});
