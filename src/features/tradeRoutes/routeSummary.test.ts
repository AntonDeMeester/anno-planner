import { describe, expect, it } from "vitest";

import type { Island, TradeRoute } from "../../domain/model";

import { summarizeRoute } from "./routeSummary";

const islands: Island[] = [
  { id: "lat-1", name: "Rome", region: "Latium", x: 10, y: 20, fertilities: [] },
  { id: "lat-2", name: "Ostia", region: "Latium", x: 30, y: 40, fertilities: [] },
  { id: "alb-1", name: "Londinium", region: "Albion", x: 50, y: 60, fertilities: [] },
];

describe("summarizeRoute", () => {
  it("derives origin, destination, unique items, and touched islands from multi-leg routes", () => {
    const route: TradeRoute = {
      id: "route-1",
      name: "Food exchange",
      legs: [
        {
          fromIslandId: "lat-1",
          toIslandId: "lat-2",
          cargoLines: [{ pickup: { source: "fertility", good: "Grain" } }, { pickup: { source: "fertility", good: "Olives" } }],
        },
        {
          fromIslandId: "lat-2",
          toIslandId: "alb-1",
          cargoLines: [{ pickup: { source: "fertility", good: "Grain" } }],
        },
      ],
    };

    expect(summarizeRoute(route, islands)).toMatchObject({
      fromLabel: "Rome",
      toLabel: "Londinium",
      pathLabels: ["Rome", "Ostia", "Londinium"],
      itemLabels: ["Grain", "Olives"],
      touchedIslandIds: ["lat-1", "lat-2", "alb-1"],
      fromSortLabel: "rome",
      toSortLabel: "londinium",
      itemSortLabel: "grain",
    });
  });

  it("keeps summaries readable when a referenced island is missing", () => {
    const route: TradeRoute = {
      id: "route-2",
      name: "Broken route",
      legs: [
        {
          fromIslandId: "missing",
          toIslandId: "lat-1",
          cargoLines: [],
        },
      ],
    };

    expect(summarizeRoute(route, islands)).toMatchObject({
      fromLabel: "Unknown island",
      toLabel: "Rome",
      pathLabels: ["Unknown island", "Rome"],
      itemLabels: [],
      touchedIslandIds: ["missing", "lat-1"],
      fromSortLabel: "unknown island",
      itemSortLabel: "",
    });
  });
});
