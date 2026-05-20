import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";

import type { Region, TradeRoute } from "../../domain/model";
import { readFileAsDataUrl } from "../../lib/fileToDataUrl";
import { validateMapUploadFile } from "../../lib/mapUpload";
import { usePlannerFacade } from "../../state";

import "./MapBoard.css";

const REGION_TAB_ICONS: Record<Region, string> = {
  Latium: "/game-assets/regions/latium.webp",
  Albion: "/game-assets/regions/albion.webp",
};

const REGION_TAB_ORDER: Region[] = ["Latium", "Albion"];

function toPercent(value: number, max: number): number {
  if (max <= 0) {
    return 0;
  }
  return (value / max) * 100;
}

/**
 * Island ids in order along the route: stitches legs at shared islands and keeps
 * intermediate islands when one leg ends where the next begins.
 */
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

export function MapBoard() {
  const {
    session,
    mapViewRegion,
    mapLocked,
    hoveredRouteId,
    setMapLocked,
    setMapViewRegion,
    selectedIslandId,
    setSelectedIsland,
    selectIslandToggleEditor,
    moveIsland,
    addIsland,
    setMapImage,
  } = usePlannerFacade();
  const [draggingIslandId, setDraggingIslandId] = useState<string | null>(null);
  const [mapUploadError, setMapUploadError] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const mapFileInputRef = useRef<HTMLInputElement | null>(null);
  /** Pointer-down origin for the active marker drag; used to suppress editor toggle after a drag. */
  const markerPointerRef = useRef<{ islandId: string; clientX: number; clientY: number } | null>(null);
  const markerDragMovedRef = useRef(false);

  const mapImageUrl = session.mapImageByRegion[mapViewRegion];

  const visibleIslands = useMemo(
    () => session.islands.filter((island) => island.region === mapViewRegion),
    [session.islands, mapViewRegion],
  );

  const visibleIslandIds = useMemo(() => new Set(visibleIslands.map((i) => i.id)), [visibleIslands]);
  const playersById = useMemo(() => new Map(session.players.map((player) => [player.id, player])), [session.players]);
  const hoveredRoute = useMemo(() => session.routes.find((route) => route.id === hoveredRouteId), [hoveredRouteId, session.routes]);

  const selectMapRegion = (region: Region) => {
    setMapUploadError(null);
    setMapViewRegion(region);
  };

  const handleMapUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const validation = validateMapUploadFile(file);
    if (!validation.ok) {
      setMapUploadError(validation.message);
      event.target.value = "";
      return;
    }

    setMapUploadError(null);
    const previous = session.mapImageByRegion[mapViewRegion];
    void readFileAsDataUrl(file)
      .then((dataUrl) => {
        if (previous?.startsWith("blob:")) {
          URL.revokeObjectURL(previous);
        }
        setMapImage(dataUrl);
      })
      .catch(() => {
        setMapUploadError("Could not read that image. Try a smaller PNG or JPG.");
      })
      .finally(() => {
        event.target.value = "";
      });
  };

  const handleClearMapImage = () => {
    setMapUploadError(null);
    const previous = session.mapImageByRegion[mapViewRegion];
    if (previous?.startsWith("blob:")) {
      URL.revokeObjectURL(previous);
    }
    setMapImage(null);
  };

  const updatePositionFromPointer = (islandId: string, clientX: number, clientY: number) => {
    const bounds = boardRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }

    const nextX = toPercent(clientX - bounds.left, bounds.width);
    const nextY = toPercent(clientY - bounds.top, bounds.height);
    moveIsland(islandId, nextX, nextY);
  };

  const mapBoardRegionClass = mapViewRegion === "Latium" ? "map-board--latium" : "map-board--albion";

  return (
    <section className="map-shell">
      <div className="map-stage">
        <div className="map-stage__row">
          <nav className="map-region-control" aria-label="Session map region">
            <span className="map-region-control__label" aria-hidden="true">
              Region
            </span>
            <div className="map-region-toggle" role="tablist">
              {REGION_TAB_ORDER.map((region) => (
                <button
                  key={region}
                  type="button"
                  role="tab"
                  aria-selected={mapViewRegion === region}
                  aria-label={`${region} map`}
                  title={region}
                  className={`map-region-toggle__btn ${mapViewRegion === region ? "is-active" : ""}`}
                  onClick={() => selectMapRegion(region)}
                >
                  <img src={REGION_TAB_ICONS[region]} alt="" className="map-region-toggle__icon" width={28} height={28} draggable={false} />
                </button>
              ))}
            </div>
          </nav>

          <div className="map-board-stack">
            <div className="map-board-stack__top">
              <button
                type="button"
                className={`map-board__lock ${mapLocked ? "is-active" : ""}`}
                onClick={() => setMapLocked(!mapLocked)}
                aria-pressed={mapLocked}
                title={mapLocked ? "Unlock island marker dragging" : "Lock island marker dragging"}
              >
                {mapLocked ? "Map locked" : "Lock map"}
              </button>
              <button type="button" className="map-board__add-island" onClick={addIsland} title={`Add island in ${mapViewRegion}`}>
                Add island
              </button>
            </div>

            <div
              className={`map-board ${mapBoardRegionClass}`}
              ref={boardRef}
              onPointerMove={(event) => {
                if (!draggingIslandId || mapLocked) {
                  return;
                }
                const start = markerPointerRef.current;
                if (start && start.islandId === draggingIslandId) {
                  const dx = event.clientX - start.clientX;
                  const dy = event.clientY - start.clientY;
                  if (dx * dx + dy * dy > 36) {
                    markerDragMovedRef.current = true;
                  }
                }
                updatePositionFromPointer(draggingIslandId, event.clientX, event.clientY);
              }}
              onPointerUp={() => {
                setDraggingIslandId(null);
                markerPointerRef.current = null;
              }}
              onPointerLeave={() => {
                setDraggingIslandId(null);
                markerPointerRef.current = null;
              }}
            >
              {mapImageUrl ? (
                <img key={`${mapViewRegion}-${mapImageUrl}`} src={mapImageUrl} alt={`${mapViewRegion} session map`} className="map-image" />
              ) : (
                <div className={`map-placeholder map-placeholder--${mapViewRegion.toLowerCase()}`}>
                  <h2>{mapViewRegion} map</h2>
                  <p>
                    Use “Choose map image” below the map, and “Remove image” to clear the backdrop for this region. Switch regions with the
                    icons to the left of the map.
                  </p>
                </div>
              )}

              <svg className="route-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {hoveredRoute
                  ? (() => {
                      const waypointIds = routeWaypointIslandIds(hoveredRoute);
                      const nodes: ReactNode[] = [];
                      const previewIslandIds = new Set<string>();

                      for (let i = 0; i < waypointIds.length - 1; i++) {
                        const from = session.islands.find((island) => island.id === waypointIds[i]);
                        const to = session.islands.find((island) => island.id === waypointIds[i + 1]);
                        if (!from || !to) {
                          continue;
                        }
                        if (from.region !== to.region || from.region !== mapViewRegion) {
                          continue;
                        }
                        if (!visibleIslandIds.has(from.id) || !visibleIslandIds.has(to.id)) {
                          continue;
                        }
                        nodes.push(
                          <line key={`${hoveredRoute.id}-seg-${i}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="route-line" />,
                        );
                        previewIslandIds.add(from.id);
                        previewIslandIds.add(to.id);
                      }

                      waypointIds.forEach((id, idx) => {
                        const island = session.islands.find((x) => x.id === id);
                        if (
                          !island ||
                          !previewIslandIds.has(island.id) ||
                          island.region !== mapViewRegion ||
                          !visibleIslandIds.has(island.id)
                        ) {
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

              {visibleIslands.map((island) => {
                const owner = island.ownerId ? playersById.get(island.ownerId) : undefined;
                const unowned = !owner;
                return (
                  <button
                    key={island.id}
                    type="button"
                    className={`island-marker ${selectedIslandId === island.id ? "is-active" : ""}${unowned ? " is-unowned" : ""}`}
                    style={{ left: `${island.x}%`, top: `${island.y}%`, borderColor: owner?.color }}
                    onClick={() => {
                      if (markerDragMovedRef.current) {
                        markerDragMovedRef.current = false;
                        return;
                      }
                      selectIslandToggleEditor(island.id);
                    }}
                    onPointerDown={(event) => {
                      markerPointerRef.current = {
                        islandId: island.id,
                        clientX: event.clientX,
                        clientY: event.clientY,
                      };
                      markerDragMovedRef.current = false;
                      setSelectedIsland(island.id);
                      if (mapLocked) {
                        return;
                      }
                      setDraggingIslandId(island.id);
                      updatePositionFromPointer(island.id, event.clientX, event.clientY);
                    }}
                  >
                    <span>{island.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="map-board-stack__bottom">
              <div className="map-board__dock-br">
                {mapUploadError ? (
                  <p className="map-board__upload-error" role="alert">
                    {mapUploadError}
                  </p>
                ) : null}
                <div className="map-board__map-actions">
                  <span className="map-board__map-actions-region" aria-hidden="true">
                    {mapViewRegion}
                  </span>
                  <input
                    ref={mapFileInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    aria-label={`Choose map image for ${mapViewRegion}`}
                    onChange={handleMapUpload}
                  />
                  <button
                    type="button"
                    className="map-board__action-btn map-board__action-btn--primary"
                    onClick={() => mapFileInputRef.current?.click()}
                  >
                    Choose map image
                  </button>
                  {mapImageUrl ? (
                    <button type="button" className="map-board__action-btn map-board__action-btn--ghost" onClick={handleClearMapImage}>
                      Remove image
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
