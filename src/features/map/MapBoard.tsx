import { useMemo } from "react";

import type { Region } from "../../domain/model";
import { routeWaypointIslandIds } from "../../domain/tradeRoutePath";
import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { IslandMarkers } from "./IslandMarkers";
import { MapCanvas } from "./MapCanvas";
import { MapImageActions } from "./MapImageActions";
import { MapRegionControl } from "./MapRegionControl";
import { MapToolbar } from "./MapToolbar";
import { RouteOverlay } from "./RouteOverlay";
import { useMapBoardInteractions } from "./useMapBoardInteractions";

import "./MapBoard.css";

export function MapBoard() {
  const session = usePlannerSession();
  const ui = usePlannerUi();
  const mapViewRegion: Region = ui.mapViewRegion;
  const { mapLocked, hoveredRouteId, routePreview, selectedIslandId, editingIslandId } = ui;
  const { setMapLocked, setMapViewRegion, setSelectedIsland, selectIslandToggleEditor, moveIsland, addIsland, setMapImage } =
    usePlannerActions();

  const mapImageUrl = session.mapImageByRegion[mapViewRegion];
  const visibleIslands = useMemo(
    () => session.islands.filter((island) => island.region === mapViewRegion),
    [session.islands, mapViewRegion],
  );
  const visibleIslandIds = useMemo(() => new Set(visibleIslands.map((island) => island.id)), [visibleIslands]);
  const playersById = useMemo(() => new Map(session.players.map((player) => [player.id, player])), [session.players]);
  const hoveredRoute = useMemo(() => session.routes.find((route) => route.id === hoveredRouteId), [hoveredRouteId, session.routes]);
  const activeRoutes = useMemo(() => {
    if (routePreview) {
      return [routePreview];
    }
    if (hoveredRoute) {
      return [hoveredRoute];
    }
    if (!editingIslandId) {
      return [];
    }
    return session.routes.filter((route) =>
      route.legs.some((leg) => leg.fromIslandId === editingIslandId || leg.toIslandId === editingIslandId),
    );
  }, [editingIslandId, hoveredRoute, routePreview, session.routes]);
  const connectedIslandIds = useMemo(() => new Set(activeRoutes.flatMap(routeWaypointIslandIds)), [activeRoutes]);
  const interactions = useMapBoardInteractions({
    session,
    mapViewRegion,
    mapLocked,
    setMapImage,
    setMapViewRegion,
    setSelectedIsland,
    selectIslandToggleEditor,
    moveIsland,
  });

  return (
    <section className="map-shell">
      <div className="map-stage">
        <div className="map-stage__row">
          <div className="map-board-stack">
            <div className="map-board-stack__top">
              <MapRegionControl mapViewRegion={mapViewRegion} onSelectRegion={interactions.selectMapRegion} />
              <div className="map-board-stack__actions">
                <MapToolbar
                  mapLocked={mapLocked}
                  mapViewRegion={mapViewRegion}
                  onToggleMapLocked={() => setMapLocked(!mapLocked)}
                  onAddIsland={addIsland}
                />
                <MapImageActions
                  mapViewRegion={mapViewRegion}
                  mapImageUrl={mapImageUrl}
                  mapUploadError={interactions.mapUploadError}
                  mapFileInputRef={interactions.mapFileInputRef}
                  onMapUpload={interactions.handleMapUpload}
                  onClearMapImage={interactions.handleClearMapImage}
                />
              </div>
            </div>

            <MapCanvas
              boardRef={interactions.boardRef}
              mapViewRegion={mapViewRegion}
              mapImageUrl={mapImageUrl}
              onPointerMove={interactions.handleBoardPointerMove}
              onPointerEnd={interactions.endMarkerDrag}
            >
              <RouteOverlay
                routes={activeRoutes}
                islands={session.islands}
                visibleIslandIds={visibleIslandIds}
                mapViewRegion={mapViewRegion}
              />
              <IslandMarkers
                islands={visibleIslands}
                playersById={playersById}
                selectedIslandId={selectedIslandId}
                connectedIslandIds={connectedIslandIds}
                onMarkerClick={interactions.handleMarkerClick}
                onMarkerPointerDown={interactions.handleMarkerPointerDown}
              />
            </MapCanvas>
          </div>
        </div>
      </div>
    </section>
  );
}
