import type { ReactNode } from "react";

import type { Island, Region, TradeRoute } from "../../domain/model";
import { routeWaypointIslandIds } from "../../domain/tradeRoutePath";

export function RouteOverlay({
  routes,
  islands,
  visibleIslandIds,
  mapViewRegion,
}: {
  routes: TradeRoute[];
  islands: Island[];
  visibleIslandIds: Set<string>;
  mapViewRegion: Region;
}) {
  return (
    <svg className="route-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {routes.flatMap((route) => {
        const waypointIds = routeWaypointIslandIds(route);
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
          nodes.push(<line key={`${route.id}-seg-${i}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="route-line" />);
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
              key={`${route.id}-vx-${idx}`}
              cx={island.x}
              cy={island.y}
              r={isEnd ? 1.2 : 0.85}
              className={isEnd ? "route-head" : "route-vertex"}
            />,
          );
        });

        return nodes;
      })}
    </svg>
  );
}
