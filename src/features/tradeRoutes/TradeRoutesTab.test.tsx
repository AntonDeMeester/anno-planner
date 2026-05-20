import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PlannerContextValue } from "../../state/plannerContext";
import { PlannerContext } from "../../state/plannerContext";
import { initialPlannerState } from "../../state/plannerReducer";

import { TradeRoutesTab } from "./TradeRoutesTab";

function renderTradeRoutesTab(contextOverrides: Partial<PlannerContextValue> = {}) {
  const state = {
    ...initialPlannerState,
    session: {
      ...initialPlannerState.session,
      islands: [
        { id: "lat-1", name: "Rome", region: "Latium" as const, x: 40, y: 40, fertilities: ["product-31695"] },
        { id: "lat-2", name: "Ostia", region: "Latium" as const, x: 60, y: 60, fertilities: [] },
        { id: "alb-1", name: "Londinium", region: "Albion" as const, x: 20, y: 30, fertilities: [] },
      ],
      routes: [
        {
          id: "route-1",
          name: "Grain Loop",
          legs: [
            {
              fromIslandId: "lat-1",
              toIslandId: "lat-2",
              cargoLines: [{ pickup: { source: "fertility" as const, good: "Grain" } }],
            },
          ],
        },
        {
          id: "route-2",
          name: "Beaver Shuttle",
          legs: [
            {
              fromIslandId: "alb-1",
              toIslandId: "lat-1",
              cargoLines: [{ pickup: { source: "fertility" as const, good: "Beavers" } }],
            },
          ],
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
      <TradeRoutesTab />
    </PlannerContext.Provider>,
  );
}

function chooseDropdownOption(label: string, currentValue: string, optionName: string, index = 0) {
  fireEvent.click(screen.getAllByRole("button", { name: new RegExp(`${label}: ${currentValue}`) })[index]);
  fireEvent.click(within(screen.getByRole("listbox", { name: label })).getByRole("option", { name: optionName }));
}

describe("TradeRoutesTab", () => {
  it("shows from-to-items summaries and sorts routes by the selected field", () => {
    renderTradeRoutesTab();

    expect(screen.getByText("Rome -> Ostia")).toBeInTheDocument();
    expect(screen.getByText("Grain")).toBeInTheDocument();
    expect(within(screen.getByText("Grain Loop").closest("li") as HTMLElement).getByTitle("Grain")).toBeInTheDocument();
    const grainLoopRow = screen.getByText("Grain Loop").closest("li") as HTMLElement;
    expect(within(grainLoopRow).getByRole("button", { name: "Open Grain Loop details" })).toBeInTheDocument();
    expect(within(grainLoopRow).queryByRole("button", { name: "Edit Grain Loop" })).not.toBeInTheDocument();
    expect(within(grainLoopRow).getByRole("button", { name: "Remove Grain Loop" })).toBeInTheDocument();
    expect(within(grainLoopRow).queryByText("Edit")).not.toBeInTheDocument();
    expect(within(grainLoopRow).queryByText("Remove")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sort routes: From/ })).toBeInTheDocument();

    chooseDropdownOption("Sort routes", "From", "Item");

    const rows = screen.getAllByRole("listitem");
    expect(within(rows[0]).getByText("Beaver Shuttle")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Grain Loop")).toBeInTheDocument();
  });

  it("filters route overview by from, to, and item", () => {
    renderTradeRoutesTab();

    chooseDropdownOption("From", "All", "Londinium");
    expect(screen.queryByText("Grain Loop")).not.toBeInTheDocument();
    expect(screen.getByText("Beaver Shuttle")).toBeInTheDocument();

    chooseDropdownOption("From", "Londinium", "All");
    chooseDropdownOption("To", "All", "Ostia");
    expect(screen.getByText("Grain Loop")).toBeInTheDocument();
    expect(screen.queryByText("Beaver Shuttle")).not.toBeInTheDocument();

    chooseDropdownOption("To", "Ostia", "All");
    chooseDropdownOption("Item", "All", "Beavers");
    expect(screen.queryByText("Grain Loop")).not.toBeInTheDocument();
    expect(screen.getByText("Beaver Shuttle")).toBeInTheDocument();
  });

  it("shows every leg in the route overview path", () => {
    renderTradeRoutesTab({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          islands: [
            { id: "lat-1", name: "Rome", region: "Latium", x: 40, y: 40, fertilities: [] },
            { id: "lat-2", name: "Ostia", region: "Latium", x: 60, y: 60, fertilities: [] },
            { id: "alb-1", name: "Londinium", region: "Albion", x: 20, y: 30, fertilities: [] },
          ],
          routes: [
            {
              id: "route-3",
              name: "Three stop exchange",
              legs: [
                { fromIslandId: "lat-1", toIslandId: "lat-2", cargoLines: [{ pickup: { source: "fertility", good: "Grain" } }] },
                { fromIslandId: "lat-2", toIslandId: "alb-1", cargoLines: [{ pickup: { source: "fertility", good: "Beavers" } }] },
              ],
            },
          ],
        },
      },
    });

    expect(screen.getByText("Three stop exchange")).toBeInTheDocument();
    expect(screen.getByText("Rome -> Ostia -> Londinium")).toBeInTheDocument();
  });

  it("previews a route on the map while hovering its overview row", () => {
    const setHoveredRoute = vi.fn();

    renderTradeRoutesTab({
      actions: {
        setMapImage: vi.fn(),
        setMapLocked: vi.fn(),
        setMapViewRegion: vi.fn(),
        setSelectedIsland: vi.fn(),
        selectIslandToggleEditor: vi.fn(),
        setHoveredRoute,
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
    });

    const row = screen.getByText("Grain Loop").closest("li") as HTMLElement;
    fireEvent.mouseEnter(row);
    expect(setHoveredRoute).toHaveBeenCalledWith("route-1");

    fireEvent.mouseLeave(row);
    expect(setHoveredRoute).toHaveBeenCalledWith(null);
  });

  it("opens a route detail screen when clicking its overview row", () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Open Grain Loop details" }));

    expect(screen.getByRole("heading", { name: "Edit route" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Grain Loop");
    expect(screen.queryByText("Beaver Shuttle")).not.toBeInTheDocument();
  });

  it("opens a route detail screen and auto-names untouched new routes", async () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Add route" }));

    expect(screen.getByRole("heading", { name: "New route" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to routes" })).toBeInTheDocument();
    expect(screen.queryByText("Grain Loop")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filter islands")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add..." }));
    expect(document.querySelector(".trade-cargo-picker__backdrop")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("option", { name: /Resin/ }));

    expect(screen.getByLabelText("Name")).toHaveValue("Resin - Rome - Ostia");

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Custom route" } });
    chooseDropdownOption("To", "Ostia", "Londinium");

    expect(screen.getByLabelText("Name")).toHaveValue("Custom route");
  });

  it("clears cargo when changing a leg origin", async () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Add route" }));
    fireEvent.click(screen.getByRole("button", { name: "Add..." }));
    fireEvent.click(await screen.findByRole("option", { name: /Resin/ }));

    expect(screen.getByText("Resin")).toBeInTheDocument();

    chooseDropdownOption("From", "Rome", "Londinium");

    expect(screen.queryByText("Resin")).not.toBeInTheDocument();
    expect(screen.getByText(/0 \/ 6/)).toBeInTheDocument();
  });
});
