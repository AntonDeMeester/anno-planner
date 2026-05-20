import type { ReactNode } from "react";

import type { Island, Region, TradeRoute } from "../../domain/model";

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

export function RouteOverlay({
  hoveredRoute,
  islands,
  visibleIslandIds,
  mapViewRegion,
}: {
  hoveredRoute: TradeRoute | undefined;
  islands: Island[];
  visibleIslandIds: Set<string>;
  mapViewRegion: Region;
}) {
  return (
    <svg className="route-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {hoveredRoute
        ? (() => {
            const waypointIds = routeWaypointIslandIds(hoveredRoute);
            const nodes: ReactNode[] = [];
            const previewIslandIds = new Set<string>();

            for (let i = 0; i < waypointIds.length - 1; i++) {
              const from = islands.find((island) => island.id === waypointIds[i]);
              const to = islands.find((island) => island.id === waypointIds[i + 1]);
              if (!from || !to) {
                continue;
              }
              if (from.region !== to.region || from.region !== mapViewRegion) {
                continue;
              }
              if (!visibleIslandIds.has(from.id) || !visibleIslandIds.has(to.id)) {
                continue;
              }
              nodes.push(<line key={`${hoveredRoute.id}-seg-${i}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="route-line" />);
              previewIslandIds.add(from.id);
              previewIslandIds.add(to.id);
            }

            waypointIds.forEach((id, idx) => {
              const island = islands.find((candidate) => candidate.id === id);
              if (!island || !previewIslandIds.has(island.id) || island.region !== mapViewRegion || !visibleIslandIds.has(island.id)) {
                return;
              }
              const isEnd = idx === waypointIds.length - 1;
              nodes.push(
                <circle
                  key={`${hoveredRoute.id}-vx-${idx}`}
                  cx={island.x}
                  cy={island.y}
                  r={isEnd ? 1.2 : 0.85}
                  className={isEnd ? "route-head" : "route-vertex"}
                />,
              );
            });

            return nodes;
          })()
        : null}
    </svg>
  );
}
