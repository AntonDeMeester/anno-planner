import { useEffect, useMemo, useState } from "react";

import type { Island, Region, TradeRoute } from "../../domain/model";
import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { RouteEditorPanel } from "./RouteEditorPanel";
import { ALL_ROUTE_FILTER, type RouteFilters, type RouteSortKey } from "./routeListState";
import { RoutesListPanel } from "./RoutesListPanel";
import { summarizeRoute } from "./routeSummary";
import { useRouteEditorState } from "./useRouteEditorState";

import "./tradeRoutesPanel.css";

export function TradeRoutesTab() {
  const session = usePlannerSession();
  const { lastRouteError, mapViewRegion } = usePlannerUi();
  const { createRoute, updateRoute, removeRoute, setHoveredRoute, setRoutePreview, setMapViewRegion, clearRouteError } =
    usePlannerActions();
  const [routeSort, setRouteSort] = useState<RouteSortKey>("from");
  const [routeFilters, setRouteFilters] = useState<RouteFilters>({
    from: ALL_ROUTE_FILTER,
    to: ALL_ROUTE_FILTER,
    item: ALL_ROUTE_FILTER,
  });
  const routeEditor = useRouteEditorState({
    session,
    createRoute,
    updateRoute,
    clearRouteError,
  });

  const allRouteSummaries = useMemo(
    () => session.routes.map((route) => summarizeRoute(route, session.islands)),
    [session.islands, session.routes],
  );

  const routePreview = useMemo<TradeRoute | null>(() => {
    if (!routeEditor.formOpen) {
      return null;
    }
    return {
      id: routeEditor.form.id ?? "__draft-route-preview__",
      name: routeEditor.displayedRouteName.trim() || "Route preview",
      legs: routeEditor.form.legs,
    };
  }, [routeEditor.displayedRouteName, routeEditor.form.id, routeEditor.form.legs, routeEditor.formOpen]);

  useEffect(() => {
    setRoutePreview(routePreview);
    if (!routePreview) {
      return;
    }
    const previewRegion = firstSameRegionLegRegion(routePreview, session.islands);
    if (previewRegion && previewRegion !== mapViewRegion) {
      setMapViewRegion(previewRegion);
    }
    return () => setRoutePreview(null);
  }, [mapViewRegion, routePreview, session.islands, setMapViewRegion, setRoutePreview]);

  return (
    <div className="trade-routes-tab">
      {routeEditor.formOpen ? (
        <RouteEditorPanel
          form={routeEditor.form}
          setForm={routeEditor.setForm}
          displayedRouteName={routeEditor.displayedRouteName}
          preview={routeEditor.preview}
          lastRouteError={lastRouteError}
          islands={session.islands}
          players={session.players}
          assignments={session.assignments}
          onClose={routeEditor.closeForm}
          onSave={routeEditor.save}
          setFormNameTouched={routeEditor.setFormNameTouched}
        />
      ) : (
        <RoutesListPanel
          allRouteSummaries={allRouteSummaries}
          islands={session.islands}
          players={session.players}
          routeSort={routeSort}
          routeFilters={routeFilters}
          setRouteSort={setRouteSort}
          setRouteFilters={setRouteFilters}
          onOpenNew={routeEditor.openNew}
          onOpenEdit={routeEditor.openEdit}
          onRemoveRoute={removeRoute}
          onSetHoveredRoute={setHoveredRoute}
        />
      )}
      {session.islands.length < 2 ? (
        <section className="panel-card panel-card--muted">
          <p className="panel-help muted">Add at least two islands on the map to build trade routes.</p>
        </section>
      ) : null}
    </div>
  );
}

function firstSameRegionLegRegion(route: TradeRoute, islands: Island[]): Region | null {
  const islandsById = new Map(islands.map((island) => [island.id, island]));
  for (const leg of route.legs) {
    const from = islandsById.get(leg.fromIslandId);
    const to = islandsById.get(leg.toIslandId);
    if (from && to && from.region === to.region) {
      return from.region;
    }
  }
  return null;
}
