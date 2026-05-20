import type { Region } from "../../domain/model";
import { LockIcon, PlusIcon, UnlockIcon } from "../../ui/icons";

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
        className={`ui-btn ui-btn--icon map-board__lock ${mapLocked ? "is-active" : ""}`}
        onClick={onToggleMapLocked}
        aria-pressed={mapLocked}
        aria-label={mapLocked ? "Unlock map" : "Lock map"}
        title={mapLocked ? "Unlock island marker dragging" : "Lock island marker dragging"}
      >
        {mapLocked ? <UnlockIcon /> : <LockIcon />}
      </button>
      <button
        type="button"
        className="ui-btn ui-btn--icon ui-btn--primary map-board__add-island"
        onClick={onAddIsland}
        aria-label="Add island"
        title={`Add island in ${mapViewRegion}`}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
