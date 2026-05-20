import type { Dispatch, SetStateAction } from "react";

import { MAX_DISTINCT_ROUTE_GOODS, type TradeRoute } from "../../domain/model";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { GoodsIcon } from "../supplyChains/GoodsIcon";
import { ALL_ROUTE_FILTER, type RouteFilters, type RouteSortKey } from "./routeListState";
import type { RouteSummary } from "./routeSummary";

const ROUTE_SORT_OPTIONS: SelectPopoverOption[] = [
  { value: "from", label: "From" },
  { value: "to", label: "To" },
  { value: "item", label: "Item" },
];

function compareRouteSummaries(a: RouteSummary, b: RouteSummary, sortKey: RouteSortKey): number {
  const labelA = sortKey === "from" ? a.fromSortLabel : sortKey === "to" ? a.toSortLabel : a.itemSortLabel;
  const labelB = sortKey === "from" ? b.fromSortLabel : sortKey === "to" ? b.toSortLabel : b.itemSortLabel;
  return labelA.localeCompare(labelB) || a.route.name.localeCompare(b.route.name);
}

function routeSummaryMatchesFilters(summary: RouteSummary, filters: RouteFilters): boolean {
  const fromMatches = filters.from === ALL_ROUTE_FILTER || summary.fromLabel === filters.from;
  const toMatches = filters.to === ALL_ROUTE_FILTER || summary.toLabel === filters.to;
  const itemMatches = filters.item === ALL_ROUTE_FILTER || summary.itemLabels.includes(filters.item);
  return fromMatches && toMatches && itemMatches;
}

function buildRouteFilterOptions(summaries: RouteSummary[]): {
  from: SelectPopoverOption[];
  to: SelectPopoverOption[];
  item: SelectPopoverOption[];
} {
  return {
    from: optionsFromLabels(summaries.map((summary) => summary.fromLabel)),
    to: optionsFromLabels(summaries.map((summary) => summary.toLabel)),
    item: optionsFromLabels(summaries.flatMap((summary) => summary.itemLabels)),
  };
}

function optionsFromLabels(labels: string[]): SelectPopoverOption[] {
  const uniqueLabels = [...new Set(labels)].toSorted((a, b) => a.localeCompare(b));
  return [{ value: ALL_ROUTE_FILTER, label: ALL_ROUTE_FILTER }, ...uniqueLabels.map((label) => ({ value: label, label }))];
}

function RemoveIcon() {
  return (
    <svg className="trade-routes-tab__action-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3.2 4.5h9.6" />
      <path d="M6.3 4.5V3.2h3.4v1.3" />
      <path d="M4.5 6.1 5 13h6l.5-6.9" />
      <path d="M6.8 7.6v3.6" />
      <path d="M9.2 7.6v3.6" />
    </svg>
  );
}

export function RoutesListPanel({
  allRouteSummaries,
  routeSort,
  routeFilters,
  setRouteSort,
  setRouteFilters,
  onOpenNew,
  onOpenEdit,
  onRemoveRoute,
  onSetHoveredRoute,
}: {
  allRouteSummaries: RouteSummary[];
  routeSort: RouteSortKey;
  routeFilters: RouteFilters;
  setRouteSort: Dispatch<SetStateAction<RouteSortKey>>;
  setRouteFilters: Dispatch<SetStateAction<RouteFilters>>;
  onOpenNew: () => void;
  onOpenEdit: (route: TradeRoute) => void;
  onRemoveRoute: (routeId: string) => void;
  onSetHoveredRoute: (routeId: string | null) => void;
}) {
  const routeFilterOptions = buildRouteFilterOptions(allRouteSummaries);
  const routeSummaries = allRouteSummaries
    .filter((summary) => routeSummaryMatchesFilters(summary, routeFilters))
    .toSorted((a, b) => compareRouteSummaries(a, b, routeSort));

  return (
    <section className="panel-card">
      <h3>Routes</h3>
      <p className="muted">
        Each cargo line picks up at the leg start and drops the same good at the leg end (up to {MAX_DISTINCT_ROUTE_GOODS} distinct goods per route).
      </p>
      <div className="trade-routes-tab__toolbar">
        <button type="button" className="trade-routes-tab__btn-primary" onClick={onOpenNew}>
          Add route
        </button>
        {allRouteSummaries.length > 0 ? (
          <div className="trade-routes-tab__overview-controls">
            <SelectPopover
              className="trade-routes-tab__overview-select"
              label="From"
              value={routeFilters.from}
              options={routeFilterOptions.from}
              onChange={(next) => setRouteFilters((current) => ({ ...current, from: next }))}
            />
            <SelectPopover
              className="trade-routes-tab__overview-select"
              label="To"
              value={routeFilters.to}
              options={routeFilterOptions.to}
              onChange={(next) => setRouteFilters((current) => ({ ...current, to: next }))}
            />
            <SelectPopover
              className="trade-routes-tab__overview-select"
              label="Item"
              value={routeFilters.item}
              options={routeFilterOptions.item}
              onChange={(next) => setRouteFilters((current) => ({ ...current, item: next }))}
            />
            {allRouteSummaries.length > 1 ? (
              <SelectPopover
                className="trade-routes-tab__overview-select"
                label="Sort routes"
                value={routeSort}
                options={ROUTE_SORT_OPTIONS}
                onChange={(next) => setRouteSort(next as RouteSortKey)}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {allRouteSummaries.length === 0 ? (
        <p className="muted">No routes yet.</p>
      ) : routeSummaries.length === 0 ? (
        <p className="muted">No routes match the selected filters.</p>
      ) : (
        <ul className="trade-routes-tab__route-list">
          {routeSummaries.map((summary) => (
            <li
              key={summary.route.id}
              className="trade-routes-tab__route-row"
              onMouseEnter={() => onSetHoveredRoute(summary.route.id)}
              onMouseLeave={() => onSetHoveredRoute(null)}
            >
              <button
                type="button"
                className="trade-routes-tab__route-open"
                onClick={() => onOpenEdit(summary.route)}
                aria-label={`Open ${summary.route.name} details`}
              >
                <span className="trade-routes-tab__route-name">{summary.route.name}</span>
                <span className="trade-routes-tab__route-meta">
                  <span>{summary.pathLabels.join(" -> ")}</span>
                  {summary.itemLabels.length > 0 ? (
                    <span className="trade-routes-tab__route-goods muted">
                      {summary.itemLabels.map((good) => (
                        <span key={good} className="trade-routes-tab__route-good">
                          <GoodsIcon goodName={good} size="sm" />
                          <span>{good}</span>
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="muted">No cargo selected</span>
                  )}
                </span>
              </button>
              <button
                type="button"
                className="trade-routes-tab__icon-action trade-routes-tab__icon-action--danger"
                onClick={() => onRemoveRoute(summary.route.id)}
                aria-label={`Remove ${summary.route.name}`}
              >
                <RemoveIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
