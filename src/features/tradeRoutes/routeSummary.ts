import type { Island, TradeRoute } from "../../domain/model";

export type RouteSummary = {
  route: TradeRoute;
  fromLabel: string;
  toLabel: string;
  pathLabels: string[];
  itemLabels: string[];
  touchedIslandIds: string[];
  fromSortLabel: string;
  toSortLabel: string;
  itemSortLabel: string;
};

const UNKNOWN_ISLAND_LABEL = "Unknown island";

function sortLabel(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function islandLabel(islandsById: Map<string, Island>, id: string | undefined): string {
  if (!id) {
    return UNKNOWN_ISLAND_LABEL;
  }
  return islandsById.get(id)?.name ?? UNKNOWN_ISLAND_LABEL;
}

function routeWaypointIslandIds(route: TradeRoute): string[] {
  const ids: string[] = [];
  for (const leg of route.legs) {
    if (ids.length === 0 || ids[ids.length - 1] !== leg.fromIslandId) {
      ids.push(leg.fromIslandId);
    }
    ids.push(leg.toIslandId);
  }
  return ids;
}

export function summarizeRoute(route: TradeRoute, islands: Island[]): RouteSummary {
  const islandsById = new Map(islands.map((island) => [island.id, island]));
  const firstLeg = route.legs[0];
  const lastLeg = route.legs[route.legs.length - 1];
  const itemLabels: string[] = [];
  const seenItems = new Set<string>();

  for (const leg of route.legs) {
    for (const line of leg.cargoLines) {
      const good = line.pickup.good;
      if (!seenItems.has(good)) {
        seenItems.add(good);
        itemLabels.push(good);
      }
    }
  }

  const touchedIslandIds = routeWaypointIslandIds(route);
  const fromLabel = islandLabel(islandsById, firstLeg?.fromIslandId);
  const toLabel = islandLabel(islandsById, lastLeg?.toIslandId);

  return {
    route,
    fromLabel,
    toLabel,
    pathLabels: touchedIslandIds.map((id) => islandLabel(islandsById, id)),
    itemLabels,
    touchedIslandIds,
    fromSortLabel: sortLabel(fromLabel),
    toSortLabel: sortLabel(toLabel),
    itemSortLabel: sortLabel(itemLabels[0] ?? ""),
  };
}
