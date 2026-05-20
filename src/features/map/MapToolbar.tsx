import type { Region } from "../../domain/model";

export function MapToolbar({
  mapLocked,
  mapViewRegion,
  onToggleMapLocked,
  onAddIsland,
}: {
  mapLocked: boolean;
  mapViewRegion: Region;
  onToggleMapLocked: () => void;
  onAddIsland: () => void;
}) {
  return (
    <div className="map-toolbar">
      <button
        type="button"
        className={`ui-btn map-board__lock ${mapLocked ? "is-active" : ""}`}
        onClick={onToggleMapLocked}
        aria-pressed={mapLocked}
        title={mapLocked ? "Unlock island marker dragging" : "Lock island marker dragging"}
      >
        {mapLocked ? "Map locked" : "Lock map"}
      </button>
      <button
        type="button"
        className="ui-btn ui-btn--primary map-board__add-island"
        onClick={onAddIsland}
        title={`Add island in ${mapViewRegion}`}
      >
        Add island
      </button>
    </div>
  );
}
