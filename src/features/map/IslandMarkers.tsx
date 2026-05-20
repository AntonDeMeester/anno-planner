import type { PointerEvent as ReactPointerEvent } from "react";

import type { Island, Player } from "../../domain/model";

export function IslandMarkers({
  islands,
  playersById,
  selectedIslandId,
  connectedIslandIds,
  onMarkerClick,
  onMarkerPointerDown,
}: {
  islands: Island[];
  playersById: Map<string, Player>;
  selectedIslandId: string | null;
  connectedIslandIds: Set<string>;
  onMarkerClick: (islandId: string) => void;
  onMarkerPointerDown: (islandId: string, event: ReactPointerEvent) => void;
}) {
  return (
    <>
      {islands.map((island) => {
        const owner = island.ownerId ? playersById.get(island.ownerId) : undefined;
        const unowned = !owner;
        const connected = connectedIslandIds.has(island.id);
        return (
          <button
            key={island.id}
            type="button"
            className={`island-marker ${selectedIslandId === island.id ? "is-active" : ""}${unowned ? " is-unowned" : ""}${connected ? " is-route-connected" : ""}`}
            style={{ left: `${island.x}%`, top: `${island.y}%`, borderColor: owner?.color }}
            onClick={() => onMarkerClick(island.id)}
            onPointerDown={(event) => onMarkerPointerDown(island.id, event)}
          >
            <span>{island.name}</span>
          </button>
        );
      })}
    </>
  );
}
