import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { FERTILITIES_BY_REGION } from "../../data/fertilities/catalog";
import { CHAIN_BY_ID_WITH_OVERRIDES } from "../../data/supplyChains/plannerChains";
import type { Island, RouteLeg, RoutePickup, SupplyChainAssignment, TradeRoute } from "../../domain/model";
import { MAX_DISTINCT_ROUTE_GOODS } from "../../domain/model";
import { validateTradeRoute } from "../../domain/tradeRouteValidation";
import { usePlannerFacade } from "../../state";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { GoodsIcon } from "../supplyChains/GoodsIcon";

import { summarizeRoute, type RouteSummary } from "./routeSummary";
import "./tradeRoutesPanel.css";

type RouteFormState = {
  id?: string;
  name: string;
  legs: RouteLeg[];
};

type RouteSortKey = "from" | "to" | "item";

type RouteFilters = {
  from: string;
  to: string;
  item: string;
};

const ALL_ROUTE_FILTER = "All";

const ROUTE_SORT_OPTIONS: SelectPopoverOption[] = [
  { value: "from", label: "From" },
  { value: "to", label: "To" },
  { value: "item", label: "Item" },
];

function cloneLegs(legs: RouteLeg[]): RouteLeg[] {
  return legs.map((leg) => ({
    ...leg,
    cargoLines: leg.cargoLines.map((cl) => ({
      pickup: { ...cl.pickup },
    })),
  }));
}

function emptyLeg(fromIslandId = "", toIslandId = ""): RouteLeg {
  return { fromIslandId, toIslandId, cargoLines: [] };
}

function initialForm(sessionIslands: Island[], existing?: TradeRoute): RouteFormState {
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      legs: cloneLegs(existing.legs),
    };
  }
  const ids = sessionIslands.map((i) => i.id);
  if (ids.length >= 2) {
    return { name: "New route", legs: [emptyLeg(ids[0], ids[1])] };
  }
  return { name: "New route", legs: [emptyLeg()] };
}

function distinctPickupGoods(legs: RouteLeg[]): number {
  const s = new Set<string>();
  for (const leg of legs) {
    for (const line of leg.cargoLines) {
      s.add(line.pickup.good);
    }
  }
  return s.size;
}

function fertilityPickOptions(island: Island | undefined): { label: string }[] {
  if (!island) {
    return [];
  }
  const catalog = FERTILITIES_BY_REGION[island.region];
  const out: { label: string }[] = [];
  for (const fid of island.fertilities) {
    const entry = catalog.find((f) => f.id === fid);
    if (entry) {
      out.push({ label: entry.label });
    }
  }
  return out;
}

type CargoOption = {
  id: string;
  group: "Fertility" | "Production";
  label: string;
  subtitle?: string;
  pickup: RoutePickup;
};

function cargoOptions(fromIsland: Island | undefined, islandAssignments: SupplyChainAssignment[]): CargoOption[] {
  const fertility: CargoOption[] = fertilityPickOptions(fromIsland).map(({ label }) => ({
    id: `f-${label}`,
    group: "Fertility",
    label,
    pickup: { good: label, source: "fertility" },
  }));

  const production: CargoOption[] = islandAssignments.flatMap((assignment) => {
    const chain = CHAIN_BY_ID_WITH_OVERRIDES.get(assignment.chainId);
    if (!chain) {
      return [];
    }
    return chain.steps
      .filter((step) => assignment.stepIds.includes(step.id))
      .map((step) => ({
        id: `a-${assignment.id}-${step.id}`,
        group: "Production" as const,
        label: step.outputGood,
        subtitle: `${chain.name} · ${step.name}`,
        pickup: {
          good: step.outputGood,
          source: "assignment" as const,
          assignmentId: assignment.id,
          stepId: step.id,
        },
      }));
  });

  return [...fertility, ...production];
}

export function TradeRoutesTab() {
  const { session, createRoute, updateRoute, removeRoute, setHoveredRoute, lastRouteError, clearRouteError } = usePlannerFacade();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<RouteFormState>(() => initialForm(session.islands));
  const [routeSort, setRouteSort] = useState<RouteSortKey>("from");
  const [routeFilters, setRouteFilters] = useState<RouteFilters>({
    from: ALL_ROUTE_FILTER,
    to: ALL_ROUTE_FILTER,
    item: ALL_ROUTE_FILTER,
  });
  const [formNameTouched, setFormNameTouched] = useState(false);

  const preview = useMemo(() => {
    const draft: TradeRoute = {
      id: form.id ?? "__draft__",
      name: form.name.trim() || "Route",
      legs: form.legs,
    };
    return validateTradeRoute(draft, session, { chainById: CHAIN_BY_ID_WITH_OVERRIDES });
  }, [form, session]);

  const allRouteSummaries = useMemo(
    () => session.routes.map((route) => summarizeRoute(route, session.islands)),
    [session.islands, session.routes],
  );

  const routeFilterOptions = useMemo(() => buildRouteFilterOptions(allRouteSummaries), [allRouteSummaries]);

  const routeSummaries = useMemo(() => {
    return allRouteSummaries
      .filter((summary) => routeSummaryMatchesFilters(summary, routeFilters))
      .toSorted((a, b) => compareRouteSummaries(a, b, routeSort));
  }, [allRouteSummaries, routeFilters, routeSort]);

  const suggestedRouteName = useMemo(() => suggestedNameForRoute(form, session.islands), [form, session.islands]);

  const displayedRouteName = !form.id && !formNameTouched && suggestedRouteName ? suggestedRouteName : form.name;

  const openNew = () => {
    clearRouteError();
    setForm(initialForm(session.islands));
    setFormNameTouched(false);
    setFormOpen(true);
  };

  const openEdit = (route: TradeRoute) => {
    clearRouteError();
    setForm(initialForm(session.islands, route));
    setFormNameTouched(true);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    clearRouteError();
  };

  const save = () => {
    clearRouteError();
    if (!preview.ok) {
      return;
    }
    const name = displayedRouteName.trim() || "Route";
    if (form.id) {
      updateRoute({ id: form.id, name, legs: form.legs });
    } else {
      createRoute({ name, legs: form.legs });
    }
    closeForm();
  };

  const routeList = (
    <section className="panel-card">
      <h3>Routes</h3>
      <p className="muted">
        Each cargo line picks up at the leg start and drops the same good at the leg end (up to {MAX_DISTINCT_ROUTE_GOODS} distinct goods
        per route).
      </p>
      <div className="trade-routes-tab__toolbar">
        <button type="button" className="trade-routes-tab__btn-primary" onClick={openNew}>
          Add route
        </button>
        {session.routes.length > 0 ? (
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
            {session.routes.length > 1 ? (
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

      {session.routes.length === 0 ? (
        <p className="muted">No routes yet.</p>
      ) : routeSummaries.length === 0 ? (
        <p className="muted">No routes match the selected filters.</p>
      ) : (
        <ul className="trade-routes-tab__route-list">
          {routeSummaries.map((summary) => (
            <li
              key={summary.route.id}
              className="trade-routes-tab__route-row"
              onMouseEnter={() => setHoveredRoute(summary.route.id)}
              onMouseLeave={() => setHoveredRoute(null)}
            >
              <button
                type="button"
                className="trade-routes-tab__route-open"
                onClick={() => openEdit(summary.route)}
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
                onClick={() => removeRoute(summary.route.id)}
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

  const routeEditor = formOpen ? (
    <section className="panel-card trade-routes-tab__editor">
      <header className="trade-routes-tab__editor-header">
        <button type="button" className="trade-routes-tab__back" onClick={closeForm} aria-label="Back to routes">
          ← Back
        </button>
        <h3>{form.id ? "Edit route" : "New route"}</h3>
      </header>

      <div className="trade-routes-tab__editor-body">
        <label>
          Name
          <input
            type="text"
            value={displayedRouteName}
            onChange={(e) => {
              setFormNameTouched(true);
              setForm((f) => ({ ...f, name: e.target.value }));
            }}
          />
        </label>

        <p className="trade-routes-tab__distinct">
          Distinct goods:{" "}
          <strong>
            {distinctPickupGoods(form.legs)} / {MAX_DISTINCT_ROUTE_GOODS}
          </strong>
        </p>

        {form.legs.map((leg, legIndex) => (
          <LegEditor
            key={legIndex}
            legIndex={legIndex}
            leg={leg}
            islands={session.islands}
            assignments={session.assignments}
            canRemoveLeg={form.legs.length > 1}
            onRemoveLeg={() =>
              setForm((f) => ({
                ...f,
                legs: f.legs.filter((_, i) => i !== legIndex),
              }))
            }
            onChangeLeg={(next) =>
              setForm((f) => ({
                ...f,
                legs: f.legs.map((current, i) => (i === legIndex ? next : current)),
              }))
            }
          />
        ))}

        <div className="trade-routes-tab__toolbar">
          <button
            type="button"
            className="trade-routes-tab__btn-secondary"
            onClick={() =>
              setForm((f) => {
                const lastTo = f.legs[f.legs.length - 1]?.toIslandId ?? "";
                return {
                  ...f,
                  legs: [...f.legs, emptyLeg(lastTo, "")],
                };
              })
            }
          >
            Add leg
          </button>
        </div>

        {!preview.ok ? (
          <p className="trade-routes-tab__error" role="alert">
            {preview.error}
          </p>
        ) : null}
        {lastRouteError ? (
          <p className="trade-routes-tab__error" role="alert">
            {lastRouteError}
          </p>
        ) : null}

        <div className="trade-routes-tab__form-actions">
          <button type="button" className="trade-routes-tab__btn-primary" onClick={save} disabled={!preview.ok}>
            Save route
          </button>
          <button type="button" className="trade-routes-tab__btn-ghost" onClick={closeForm}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  ) : null;

  return (
    <div className="trade-routes-tab">
      {formOpen ? routeEditor : routeList}
      {session.islands.length < 2 ? (
        <section className="panel-card panel-card--muted">
          <p className="muted">Add at least two islands on the map to build trade routes.</p>
        </section>
      ) : null}
    </div>
  );
}

function compareRouteSummaries(a: RouteSummary, b: RouteSummary, sortKey: RouteSortKey): number {
  const labelA = sortKey === "from" ? a.fromSortLabel : sortKey === "to" ? a.toSortLabel : a.itemSortLabel;
  const labelB = sortKey === "from" ? b.fromSortLabel : sortKey === "to" ? b.toSortLabel : b.itemSortLabel;
  return labelA.localeCompare(labelB) || a.route.name.localeCompare(b.route.name);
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

function suggestedNameForRoute(form: RouteFormState, islands: Island[]): string | null {
  const summary = summarizeRoute({ id: form.id ?? "__draft__", name: form.name || "Route", legs: form.legs }, islands);
  if (summary.itemLabels.length === 0 || summary.fromLabel === "Unknown island" || summary.toLabel === "Unknown island") {
    return null;
  }
  return `${summary.itemLabels[0]} - ${summary.fromLabel} - ${summary.toLabel}`;
}

type LegEditorProps = {
  legIndex: number;
  leg: RouteLeg;
  islands: Island[];
  assignments: SupplyChainAssignment[];
  canRemoveLeg: boolean;
  onRemoveLeg: () => void;
  onChangeLeg: (next: RouteLeg) => void;
};

function LegEditor({ legIndex, leg, islands, assignments, canRemoveLeg, onRemoveLeg, onChangeLeg }: LegEditorProps) {
  const fromIsland = islands.find((i) => i.id === leg.fromIslandId);
  const toIsland = islands.find((i) => i.id === leg.toIslandId);
  const islandAssignments = assignments.filter((a) => a.islandId === leg.fromIslandId);
  const options = useMemo(() => cargoOptions(fromIsland, islandAssignments), [fromIsland, islandAssignments]);
  const islandOptions = useMemo(() => islandSelectOptions(islands), [islands]);

  return (
    <div className="trade-routes-tab__leg panel-card panel-card--muted">
      <div className="trade-routes-tab__leg-header">
        <h4>Leg {legIndex + 1}</h4>
        {canRemoveLeg ? (
          <button type="button" className="trade-routes-tab__linkish" onClick={onRemoveLeg}>
            Remove leg
          </button>
        ) : null}
      </div>

      <div className="inline-controls">
        <SelectPopover
          label="From"
          value={leg.fromIslandId}
          options={islandOptions}
          placeholder="Select..."
          onChange={(next) => onChangeLeg({ ...leg, fromIslandId: next, cargoLines: [] })}
        />
        <SelectPopover
          label="To"
          value={leg.toIslandId}
          options={islandOptions}
          placeholder="Select..."
          onChange={(next) => onChangeLeg({ ...leg, toIslandId: next })}
        />
      </div>

      <div className="trade-routes-tab__cargo trade-routes-tab__cargo--single">
        <div className="trade-routes-tab__cargo-title">
          {fromIsland && toIsland ? (
            <>
              Cargo — pick up at <strong>{fromIsland.name}</strong>, drop at <strong>{toIsland.name}</strong>
            </>
          ) : (
            <>Cargo — pick a from/to island first</>
          )}
        </div>
        <ul className="trade-routes-tab__chip-list">
          {leg.cargoLines.map((line, idx) => (
            <li key={`${line.pickup.source}-${idx}`}>
              <GoodsIcon goodName={line.pickup.good} size="sm" />
              <span className="trade-routes-tab__chip-main">
                <span className="trade-routes-tab__chip-good">{line.pickup.good}</span>
                <span className="trade-routes-tab__chip-sub muted">
                  {(() => {
                    const p = line.pickup;
                    if (p.source === "fertility") {
                      return "Fertility";
                    }
                    return (
                      CHAIN_BY_ID_WITH_OVERRIDES.get(islandAssignments.find((a) => a.id === p.assignmentId)?.chainId ?? "")?.name ??
                      "Production"
                    );
                  })()}
                </span>
              </span>
              <button
                type="button"
                className="trade-routes-tab__linkish"
                aria-label={`Remove ${line.pickup.good}`}
                onClick={() =>
                  onChangeLeg({
                    ...leg,
                    cargoLines: leg.cargoLines.filter((_, i) => i !== idx),
                  })
                }
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <CargoPicker
          disabled={!fromIsland || !toIsland}
          options={options}
          onPick={(pickup) =>
            onChangeLeg({
              ...leg,
              cargoLines: [...leg.cargoLines, { pickup }],
            })
          }
        />
      </div>
    </div>
  );
}

function islandSelectOptions(islands: Island[]): SelectPopoverOption[] {
  return [
    { value: "", label: "Select..." },
    ...islands.map((island) => ({
      value: island.id,
      label: island.name,
      group: island.region,
    })),
  ];
}

function CargoPicker({ disabled, options, onPick }: { disabled: boolean; options: CargoOption[]; onPick: (pickup: RoutePickup) => void }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const titleId = useId();
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | undefined>(undefined);

  const grouped = useMemo(
    () => ({
      Fertility: options.filter((option) => option.group === "Fertility"),
      Production: options.filter((option) => option.group === "Production"),
    }),
    [options],
  );
  const visible = open && !disabled && options.length > 0;

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || !visible) {
      setPopoverStyle(undefined);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const maxWidth = Math.min(28 * 16, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - maxWidth - margin));
    const spaceAbove = rect.top - margin;
    const maxHeight = Math.min(22 * 16, Math.max(180, spaceAbove - gap));
    setPopoverStyle({
      position: "fixed",
      zIndex: 5001,
      left,
      width: maxWidth,
      bottom: window.innerHeight - rect.top + gap,
      maxHeight,
    });
  }, [visible]);

  useLayoutEffect(() => {
    queueMicrotask(() => {
      updatePopoverPosition();
    });
  }, [visible, options.length, updatePopoverPosition]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onResize = () => updatePopoverPosition();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [visible, updatePopoverPosition]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [visible]);

  const popover =
    visible && typeof document !== "undefined"
      ? createPortal(
          <div ref={popoverRef} className="trade-cargo-picker__popover" style={popoverStyle}>
            <div className="trade-cargo-picker__panel" role="group" aria-labelledby={titleId}>
              <div className="trade-cargo-picker__head">
                <h4 id={titleId} className="trade-cargo-picker__title">
                  Add Fertility Or Production
                </h4>
                <button type="button" className="trade-cargo-picker__close" onClick={() => setOpen(false)} aria-label="Close">
                  ×
                </button>
              </div>
              <ul id={listId} className="trade-cargo-picker__list" role="listbox" aria-label="Cargo options">
                {(["Fertility", "Production"] as const).map((groupName) => {
                  const groupOptions = grouped[groupName];
                  if (groupOptions.length === 0) {
                    return null;
                  }
                  return (
                    <li key={groupName} role="none" className="trade-cargo-picker__group">
                      <div className="trade-cargo-picker__group-title">{groupName}</div>
                      <ul className="trade-cargo-picker__group-list" role="none">
                        {groupOptions.map((option) => (
                          <li key={option.id} role="none">
                            <button
                              type="button"
                              className="trade-cargo-picker__option"
                              role="option"
                              aria-selected={false}
                              onClick={() => {
                                onPick(option.pickup);
                                setOpen(false);
                              }}
                            >
                              <GoodsIcon goodName={option.label} size="sm" />
                              <span className="trade-cargo-picker__option-main">{option.label}</span>
                              {option.subtitle ? <span className="trade-cargo-picker__option-sub muted">{option.subtitle}</span> : null}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="trade-routes-tab__add-combined">
      <span className="trade-routes-tab__add-label">Add fertility or production</span>
      <button
        ref={triggerRef}
        type="button"
        className="trade-routes-tab__picker-trigger"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-haspopup="listbox"
        disabled={disabled || options.length === 0}
        onClick={() => setOpen((value) => !value)}
      >
        {disabled ? "Select islands first" : options.length === 0 ? "No cargo options" : "Add..."}
      </button>
      {popover}
    </div>
  );
}
