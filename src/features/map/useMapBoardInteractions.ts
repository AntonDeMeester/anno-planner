import { useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";

import type { PlannerSession, Region } from "../../domain/model";
import { readFileAsDataUrl } from "../../lib/fileToDataUrl";
import { validateMapUploadFile } from "../../lib/mapUpload";

function toPercent(value: number, max: number): number {
  if (max <= 0) {
    return 0;
  }
  return (value / max) * 100;
}

type UseMapBoardInteractionsArgs = {
  session: PlannerSession;
  mapViewRegion: Region;
  mapLocked: boolean;
  setMapImage: (url: string | null) => void;
  setMapViewRegion: (region: Region) => void;
  setSelectedIsland: (islandId: string | null) => void;
  selectIslandToggleEditor: (islandId: string) => void;
  moveIsland: (islandId: string, x: number, y: number) => void;
};

export function useMapBoardInteractions({
  session,
  mapViewRegion,
  mapLocked,
  setMapImage,
  setMapViewRegion,
  setSelectedIsland,
  selectIslandToggleEditor,
  moveIsland,
}: UseMapBoardInteractionsArgs) {
  const [draggingIslandId, setDraggingIslandId] = useState<string | null>(null);
  const [mapUploadError, setMapUploadError] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const mapFileInputRef = useRef<HTMLInputElement | null>(null);
  const markerPointerRef = useRef<{ islandId: string; clientX: number; clientY: number } | null>(null);
  const markerDragMovedRef = useRef(false);

  const updatePositionFromPointer = (islandId: string, clientX: number, clientY: number) => {
    const bounds = boardRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }

    const nextX = toPercent(clientX - bounds.left, bounds.width);
    const nextY = toPercent(clientY - bounds.top, bounds.height);
    moveIsland(islandId, nextX, nextY);
  };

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

  const handleBoardPointerMove = (event: ReactPointerEvent) => {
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
  };

  const endMarkerDrag = () => {
    setDraggingIslandId(null);
    markerPointerRef.current = null;
  };

  const handleMarkerClick = (islandId: string) => {
    if (markerDragMovedRef.current) {
      markerDragMovedRef.current = false;
      return;
    }
    selectIslandToggleEditor(islandId);
  };

  const handleMarkerPointerDown = (islandId: string, event: ReactPointerEvent) => {
    markerPointerRef.current = {
      islandId,
      clientX: event.clientX,
      clientY: event.clientY,
    };
    markerDragMovedRef.current = false;
    setSelectedIsland(islandId);
    if (mapLocked) {
      return;
    }
    setDraggingIslandId(islandId);
    updatePositionFromPointer(islandId, event.clientX, event.clientY);
  };

  return {
    boardRef,
    mapFileInputRef,
    mapUploadError,
    selectMapRegion,
    handleMapUpload,
    handleClearMapImage,
    handleBoardPointerMove,
    endMarkerDrag,
    handleMarkerClick,
    handleMarkerPointerDown,
  };
}
