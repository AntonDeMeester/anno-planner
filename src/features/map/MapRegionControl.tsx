import type { Region } from "../../domain/model";
import { publicAssetUrl } from "../../lib/publicAssetUrl";

const REGION_TAB_ICONS: Record<Region, string> = {
  Latium: publicAssetUrl("/game-assets/regions/latium.webp"),
  Albion: publicAssetUrl("/game-assets/regions/albion.webp"),
};

const REGION_TAB_ORDER: Region[] = ["Latium", "Albion"];

export function MapRegionControl({ mapViewRegion, onSelectRegion }: { mapViewRegion: Region; onSelectRegion: (region: Region) => void }) {
  return (
    <nav className="map-region-control" aria-label="Session map region">
      <div className="map-region-toggle" role="tablist">
        {REGION_TAB_ORDER.map((region) => (
          <button
            key={region}
            type="button"
            role="tab"
            aria-selected={mapViewRegion === region}
            aria-label={`${region} map`}
            title={region}
            className={`ui-btn ui-btn--icon map-region-toggle__btn ${mapViewRegion === region ? "is-active" : ""}`}
            onClick={() => onSelectRegion(region)}
          >
            <img src={REGION_TAB_ICONS[region]} alt="" className="map-region-toggle__icon" width={28} height={28} draggable={false} />
          </button>
        ))}
      </div>
    </nav>
  );
}
