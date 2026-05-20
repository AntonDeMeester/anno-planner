import type { ReactNode, PointerEvent as ReactPointerEvent, RefObject } from "react";

import type { Region } from "../../domain/model";

export function MapCanvas({
  boardRef,
  mapViewRegion,
  mapImageUrl,
  children,
  onPointerMove,
  onPointerEnd,
}: {
  boardRef: RefObject<HTMLDivElement | null>;
  mapViewRegion: Region;
  mapImageUrl: string | null;
  children: ReactNode;
  onPointerMove: (event: ReactPointerEvent) => void;
  onPointerEnd: () => void;
}) {
  const mapBoardRegionClass = mapViewRegion === "Latium" ? "map-board--latium" : "map-board--albion";

  return (
    <div
      className={`map-board ${mapBoardRegionClass}`}
      ref={boardRef}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerLeave={onPointerEnd}
    >
      {mapImageUrl ? (
        <img key={`${mapViewRegion}-${mapImageUrl}`} src={mapImageUrl} alt={`${mapViewRegion} session map`} className="map-image" />
      ) : (
        <div className={`panel-empty map-placeholder map-placeholder--${mapViewRegion.toLowerCase()}`}>
          <h2>{mapViewRegion} map</h2>
          <p>
            Use the image action in the map controls to choose or clear the backdrop for this region. Switch regions with the icons to the
            left of the map.
          </p>
        </div>
      )}

      {children}
    </div>
  );
}
