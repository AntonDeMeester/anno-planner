import type { Dispatch, SetStateAction } from "react";

import { MAX_DISTINCT_ROUTE_GOODS, type Island, type Player, type TradeRoute } from "../../domain/model";
import { PlusIcon, TrashIcon } from "../../ui/icons";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import {
  sortedIslandOptions,
  UNKNOWN_ISLAND_LABEL,
  UNKNOWN_ISLAND_OPTION_VALUE,
  unknownIslandOption,
} from "../islands/islandSelectOptions";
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
  const fromIslandId = summary.route.legs[0]?.fromIslandId ?? UNKNOWN_ISLAND_OPTION_VALUE;
  const toIslandId = summary.route.legs.at(-1)?.toIslandId ?? UNKNOWN_ISLAND_OPTION_VALUE;
  const fromMatches =
    filters.from === ALL_ROUTE_FILTER ||
    fromIslandId === filters.from ||
    (filters.from === UNKNOWN_ISLAND_OPTION_VALUE && summary.fromLabel === UNKNOWN_ISLAND_LABEL);
  const toMatches =
    filters.to === ALL_ROUTE_FILTER ||
    toIslandId === filters.to ||
    (filters.to === UNKNOWN_ISLAND_OPTION_VALUE && summary.toLabel === UNKNOWN_ISLAND_LABEL);
  const itemMatches = filters.item === ALL_ROUTE_FILTER || summary.itemLabels.includes(filters.item);
  return fromMatches && toMatches && itemMatches;
}

function buildRouteFilterOptions(
  summaries: RouteSummary[],
  islands: Island[],
  players: Player[],
): {
  from: SelectPopoverOption[];
  to: SelectPopoverOption[];
  item: SelectPopoverOption[];
} {
  return {
    from: islandFilterOptions(summaries, islands, players, "from"),
    to: islandFilterOptions(summaries, islands, players, "to"),
    item: itemOptionsFromLabels(summaries.flatMap((summary) => summary.itemLabels)),
  };
}

function islandFilterOptions(
  summaries: RouteSummary[],
  islands: Island[],
  players: Player[],
  endpoint: "from" | "to",
): SelectPopoverOption[] {
  const islandsById = new Map(islands.map((island) => [island.id, island]));
  const routeIslandIds = new Set(
    summaries
      .map((summary) => (endpoint === "from" ? summary.route.legs[0]?.fromIslandId : summary.route.legs.at(-1)?.toIslandId))
      .filter((id): id is string => Boolean(id)),
  );
  const knownIslands = [...routeIslandIds].map((id) => islandsById.get(id)).filter((island): island is Island => Boolean(island));
  const hasUnknownIsland = summaries.some(
    (summary) => (endpoint === "from" ? summary.fromLabel : summary.toLabel) === UNKNOWN_ISLAND_LABEL,
  );

  return [
    { value: ALL_ROUTE_FILTER, label: ALL_ROUTE_FILTER },
    ...sortedIslandOptions(knownIslands, players),
    ...(hasUnknownIsland ? [unknownIslandOption()] : []),
  ];
}

function itemOptionsFromLabels(labels: string[]): SelectPopoverOption[] {
  const uniqueLabels = [...new Set(labels)].toSorted((a, b) => a.localeCompare(b));
  return [
    { value: ALL_ROUTE_FILTER, label: ALL_ROUTE_FILTER },
    ...uniqueLabels.map((label) => ({
      value: label,
      label,
      content: (
        <span className="trade-routes-tab__item-filter-option">
          <GoodsIcon goodName={label} size="sm" />
          <span>{label}</span>
        </span>
      ),
    })),
  ];
}

export function RoutesListPanel({
  allRouteSummaries,
  islands,
  players,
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
  islands: Island[];
  players: Player[];
  routeSort: RouteSortKey;
  routeFilters: RouteFilters;
  setRouteSort: Dispatch<SetStateAction<RouteSortKey>>;
  setRouteFilters: Dispatch<SetStateAction<RouteFilters>>;
  onOpenNew: () => void;
  onOpenEdit: (route: TradeRoute) => void;
  onRemoveRoute: (routeId: string) => void;
  onSetHoveredRoute: (routeId: string | null) => void;
}) {
  const routeFilterOptions = buildRouteFilterOptions(allRouteSummaries, islands, players);
  const routeSummaries = allRouteSummaries
    .filter((summary) => routeSummaryMatchesFilters(summary, routeFilters))
    .toSorted((a, b) => compareRouteSummaries(a, b, routeSort));

  return (
    <section className="panel-card">
      <div className="panel-section-header trade-routes-tab__section-header">
        <h3 className="panel-section-header__title">Routes</h3>
        <div className="panel-section-actions">
          <button
            type="button"
            className="ui-btn ui-btn--icon ui-btn--primary trade-routes-tab__icon-action"
            onClick={onOpenNew}
            aria-label="Add route"
            title="Add route"
          >
            <PlusIcon />
          </button>
        </div>
      </div>
      <p className="muted">
        Each cargo line picks up at the leg start and drops the same good at the leg end (up to {MAX_DISTINCT_ROUTE_GOODS} distinct goods
        per route).
      </p>
      {allRouteSummaries.length > 0 ? (
        <div className="trade-routes-tab__toolbar">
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
        </div>
      ) : null}

      {allRouteSummaries.length === 0 ? (
        <p className="panel-help muted">No routes yet.</p>
      ) : routeSummaries.length === 0 ? (
        <p className="panel-help muted">No routes match the selected filters.</p>
      ) : (
        <ul className="trade-routes-tab__route-list">
          {routeSummaries.map((summary) => (
            <li
              key={summary.route.id}
              className="panel-row panel-row--compact panel-row--selectable trade-routes-tab__route-row"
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
                className="ui-btn ui-btn--icon ui-btn--danger trade-routes-tab__icon-action trade-routes-tab__icon-action--danger"
                onClick={() => onRemoveRoute(summary.route.id)}
                aria-label={`Remove ${summary.route.name}`}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
