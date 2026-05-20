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
    expect(within(grainLoopRow).getByRole("button", { name: "Remove Grain Loop" }).textContent).toBe("");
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
    fireEvent.click(screen.getByRole("button", { name: /Item: All/ }));
    expect(within(screen.getByRole("listbox", { name: "Item" })).getByTitle("Beavers")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("listbox", { name: "Item" })).getByRole("option", { name: "Beavers" }));
    expect(screen.queryByText("Grain Loop")).not.toBeInTheDocument();
    expect(screen.getByText("Beaver Shuttle")).toBeInTheDocument();

    chooseDropdownOption("Item", "Beavers", "All");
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
    });

    const row = screen.getByText("Grain Loop").closest("li") as HTMLElement;
    fireEvent.mouseEnter(row);
    expect(setHoveredRoute).toHaveBeenCalledWith("route-1");

    fireEvent.mouseLeave(row);
    expect(setHoveredRoute).toHaveBeenCalledWith(null);
  });

  it("opens a route detail screen and keeps the route preview active on the map", () => {
    const setRoutePreview = vi.fn();
    renderTradeRoutesTab({
      actions: {
        setMapImage: vi.fn(),
        setMapLocked: vi.fn(),
        setMapViewRegion: vi.fn(),
        setSelectedIsland: vi.fn(),
        selectIslandToggleEditor: vi.fn(),
        setHoveredRoute: vi.fn(),
        setRoutePreview,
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

    fireEvent.click(screen.getByRole("button", { name: "Open Grain Loop details" }));

    expect(screen.getByRole("heading", { name: "Edit route" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Grain Loop");
    expect(screen.queryByText("Beaver Shuttle")).not.toBeInTheDocument();
    expect(setRoutePreview).toHaveBeenCalledWith(expect.objectContaining({ id: "route-1" }));

    fireEvent.click(screen.getByRole("button", { name: "Back to routes" }));

    expect(setRoutePreview).toHaveBeenCalledWith(null);
  });

  it("sorts route island dropdowns by owner and shows owner color markers", () => {
    renderTradeRoutesTab({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          players: [
            { id: "player-self", name: "Player", color: "#c9a227", type: "human" },
            { id: "ai-a", name: "AI 1", color: "#78a0dc", type: "ai" },
          ],
          islands: [
            { id: "lat-unowned", name: "Unowned Harbor", region: "Latium", x: 20, y: 20, fertilities: [], ownerId: null },
            { id: "lat-ai", name: "AI Harbor", region: "Latium", x: 30, y: 30, fertilities: [], ownerId: "ai-a" },
            { id: "lat-player", name: "Player Harbor", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: "player-self" },
          ],
        },
      },
    });

    const addRouteButton = screen.getByRole("button", { name: "Add route" });
    expect(addRouteButton.textContent).toBe("");
    fireEvent.click(addRouteButton);
    fireEvent.click(screen.getByRole("button", { name: /From:/ }));

    const options = within(screen.getByRole("listbox", { name: "From" })).getAllByRole("option");
    expect(options.map((option) => option.getAttribute("aria-label") ?? option.textContent?.replace("✓", ""))).toEqual([
      "Select...",
      "Player Harbor",
      "AI Harbor",
      "Unowned Harbor",
    ]);
    expect(within(options[1]).getByTestId("route-island-owner-dot")).toHaveStyle({ backgroundColor: "#c9a227" });
    expect(within(options[2]).getByTestId("route-island-owner-dot")).toHaveStyle({ backgroundColor: "#78a0dc" });
  });

  it("sorts route island filters by region and owner with owner color markers", () => {
    renderTradeRoutesTab({
      state: {
        ...initialPlannerState,
        session: {
          ...initialPlannerState.session,
          players: [
            { id: "player-a", name: "Anton", color: "#c9a227", type: "human" },
            { id: "player-b", name: "Bianca", color: "#78a0dc", type: "custom" },
          ],
          islands: [
            { id: "alb-owned", name: "Albion Owned", region: "Albion", x: 20, y: 20, fertilities: [], ownerId: "player-a" },
            { id: "lat-unowned", name: "Latium Unowned", region: "Latium", x: 30, y: 30, fertilities: [], ownerId: null },
            { id: "lat-owned-b", name: "Latium B", region: "Latium", x: 40, y: 40, fertilities: [], ownerId: "player-b" },
            { id: "lat-owned-a", name: "Latium A", region: "Latium", x: 50, y: 50, fertilities: [], ownerId: "player-a" },
          ],
          routes: [
            { id: "route-a", name: "A", legs: [{ fromIslandId: "lat-unowned", toIslandId: "alb-owned", cargoLines: [] }] },
            { id: "route-b", name: "B", legs: [{ fromIslandId: "lat-owned-b", toIslandId: "lat-unowned", cargoLines: [] }] },
            { id: "route-c", name: "C", legs: [{ fromIslandId: "lat-owned-a", toIslandId: "lat-owned-b", cargoLines: [] }] },
            { id: "route-d", name: "D", legs: [{ fromIslandId: "alb-owned", toIslandId: "missing-island", cargoLines: [] }] },
          ],
        },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /From: All/ }));

    const fromOptions = within(screen.getByRole("listbox", { name: "From" })).getAllByRole("option");
    expect(fromOptions.map((option) => option.textContent?.replace("✓", ""))).toEqual([
      "All",
      "Latium A",
      "Latium B",
      "Latium Unowned",
      "Albion Owned",
    ]);
    expect(within(fromOptions[1]).getByTestId("route-island-owner-dot")).toHaveStyle({ backgroundColor: "#c9a227" });
    expect(within(fromOptions[2]).getByTestId("route-island-owner-dot")).toHaveStyle({ backgroundColor: "#78a0dc" });

    fireEvent.click(screen.getByRole("button", { name: /From: All/ }));
    fireEvent.click(screen.getByRole("button", { name: /To: All/ }));

    const toOptions = within(screen.getByRole("listbox", { name: "To" })).getAllByRole("option");
    expect(toOptions.map((option) => option.textContent?.replace("✓", ""))).toEqual([
      "All",
      "Latium B",
      "Latium Unowned",
      "Albion Owned",
      "Unknown island",
    ]);
  });

  it("opens a route detail screen and auto-names untouched new routes", async () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Add route" }));

    expect(screen.getByRole("heading", { name: "New route" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to routes" })).toBeInTheDocument();
    expect(screen.queryByText("Grain Loop")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filter islands")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add fertility or production" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Search cargo options" }), { target: { value: "res" } });
    expect(document.querySelector(".trade-cargo-picker__backdrop")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("option", { name: /Resin/ }));

    expect(screen.getByLabelText("Name")).toHaveValue("Resin - Rome - Ostia");

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Custom route" } });
    chooseDropdownOption("To", "Ostia", "Londinium");

    expect(screen.getByLabelText("Name")).toHaveValue("Custom route");
  });

  it("shows explicit route editor add-leg text while keeping remove action icon-only", () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Add route" }));

    const addLegButton = screen.getByRole("button", { name: "Add leg" });
    expect(addLegButton).toHaveTextContent("Add leg");
    fireEvent.click(addLegButton);

    const removeLegButton = screen.getByRole("button", { name: "Remove leg 2" });
    expect(removeLegButton.textContent).toBe("");
  });

  it("clears cargo when changing a leg origin", async () => {
    renderTradeRoutesTab();

    fireEvent.click(screen.getByRole("button", { name: "Add route" }));
    fireEvent.click(screen.getByRole("button", { name: "Add fertility or production" }));
    fireEvent.click(await screen.findByRole("option", { name: /Resin/ }));

    expect(screen.getByText("Resin")).toBeInTheDocument();

    chooseDropdownOption("From", "Rome", "Londinium");

    expect(screen.queryByText("Resin")).not.toBeInTheDocument();
    expect(screen.getByText(/0 \/ 6/)).toBeInTheDocument();
  });
});
