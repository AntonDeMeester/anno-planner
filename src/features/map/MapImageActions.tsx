import type { ChangeEvent, RefObject } from "react";

import type { Region } from "../../domain/model";

export function MapImageActions({
  mapViewRegion,
  mapImageUrl,
  mapUploadError,
  mapFileInputRef,
  onMapUpload,
  onClearMapImage,
}: {
  mapViewRegion: Region;
  mapImageUrl: string | null;
  mapUploadError: string | null;
  mapFileInputRef: RefObject<HTMLInputElement | null>;
  onMapUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onClearMapImage: () => void;
}) {
  return (
    <div className="map-board-stack__bottom">
      <div className="map-board__dock-br">
        {mapUploadError ? (
          <p className="map-board__upload-error" role="alert">
            {mapUploadError}
          </p>
        ) : null}
        <div className="map-board__map-actions">
          <input
            ref={mapFileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`Choose map image for ${mapViewRegion}`}
            onChange={onMapUpload}
          />
          <button
            type="button"
            className="ui-btn ui-btn--primary map-board__action-btn map-board__action-btn--primary"
            onClick={() => mapFileInputRef.current?.click()}
          >
            Choose map image
          </button>
          {mapImageUrl ? (
            <button
              type="button"
              className="ui-btn ui-btn--ghost map-board__action-btn map-board__action-btn--ghost"
              onClick={onClearMapImage}
            >
              Remove image
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
