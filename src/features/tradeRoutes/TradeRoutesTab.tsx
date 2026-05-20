import { useMemo, useState } from "react";

import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { RouteEditorPanel } from "./RouteEditorPanel";
import { ALL_ROUTE_FILTER, type RouteFilters, type RouteSortKey } from "./routeListState";
import { RoutesListPanel } from "./RoutesListPanel";
import { summarizeRoute } from "./routeSummary";
import { useRouteEditorState } from "./useRouteEditorState";

import "./tradeRoutesPanel.css";

export function TradeRoutesTab() {
  const session = usePlannerSession();
  const { lastRouteError } = usePlannerUi();
  const { createRoute, updateRoute, removeRoute, setHoveredRoute, clearRouteError } = usePlannerActions();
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
          assignments={session.assignments}
          onClose={routeEditor.closeForm}
          onSave={routeEditor.save}
          setFormNameTouched={routeEditor.setFormNameTouched}
        />
      ) : (
        <RoutesListPanel
          allRouteSummaries={allRouteSummaries}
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
          <p className="muted">Add at least two islands on the map to build trade routes.</p>
        </section>
      ) : null}
    </div>
  );
}
