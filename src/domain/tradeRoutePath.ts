import type { TradeRoute } from "./model";

export function routeWaypointIslandIds(route: TradeRoute): string[] {
  const ids: string[] = [];
  for (const leg of route.legs) {
    if (ids.length === 0 || ids[ids.length - 1] !== leg.fromIslandId) {
      ids.push(leg.fromIslandId);
    }
    ids.push(leg.toIslandId);
  }
  return ids;
}
