import { useCallback, useEffect, useId, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";

import { FERTILITIES_BY_REGION } from "../../data/fertilities/catalog";
import { CHAIN_BY_ID_WITH_OVERRIDES } from "../../data/supplyChains/plannerChains";
import type { Island, Player, RouteLeg, RoutePickup, SupplyChainAssignment } from "../../domain/model";
import { MAX_DISTINCT_ROUTE_GOODS } from "../../domain/model";
import { BackIcon, CloseIcon, PlusIcon, TrashIcon } from "../../ui/icons";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { useAnchoredPopover } from "../../ui/useAnchoredPopover";
import { sortedIslandOptions } from "../islands/islandSelectOptions";
import { GoodsIcon } from "../supplyChains/GoodsIcon";
import { distinctPickupGoods, emptyLeg, type RouteFormState } from "./useRouteEditorState";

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

type LegEditorProps = {
  legIndex: number;
  leg: RouteLeg;
  islands: Island[];
  players: Player[];
  assignments: SupplyChainAssignment[];
  canRemoveLeg: boolean;
  onRemoveLeg: () => void;
  onChangeLeg: (next: RouteLeg) => void;
};

function LegEditor({ legIndex, leg, islands, players, assignments, canRemoveLeg, onRemoveLeg, onChangeLeg }: LegEditorProps) {
  const fromIsland = islands.find((i) => i.id === leg.fromIslandId);
  const toIsland = islands.find((i) => i.id === leg.toIslandId);
  const islandAssignments = assignments.filter((a) => a.islandId === leg.fromIslandId);
  const options = useMemo(() => cargoOptions(fromIsland, islandAssignments), [fromIsland, islandAssignments]);
  const islandOptions = useMemo(() => islandSelectOptions(islands, players), [islands, players]);

  return (
    <div className="trade-routes-tab__leg panel-card panel-card--muted">
      <div className="trade-routes-tab__leg-header">
        <h4>Leg {legIndex + 1}</h4>
        {canRemoveLeg ? (
          <button
            type="button"
            className="ui-btn ui-btn--icon ui-btn--danger trade-routes-tab__icon-action trade-routes-tab__icon-action--danger"
            onClick={onRemoveLeg}
            aria-label={`Remove leg ${legIndex + 1}`}
            title={`Remove leg ${legIndex + 1}`}
          >
            <TrashIcon />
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
          {leg.cargoLines.map((line, idx) => {
            const sourceLabel = (() => {
              const pickup = line.pickup;
              if (pickup.source === "fertility") {
                return "Fertility";
              }
              return (
                CHAIN_BY_ID_WITH_OVERRIDES.get(islandAssignments.find((a) => a.id === pickup.assignmentId)?.chainId ?? "")?.name ??
                "Production"
              );
            })();
            return (
              <li key={`${line.pickup.source}-${idx}`}>
                <button
                  type="button"
                  className="trade-routes-tab__cargo-chip"
                  aria-label={`Remove ${line.pickup.good}`}
                  title={`${line.pickup.good} · ${sourceLabel}`}
                  onClick={() =>
                    onChangeLeg({
                      ...leg,
                      cargoLines: leg.cargoLines.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <GoodsIcon goodName={line.pickup.good} size="sm" />
                  <span className="trade-routes-tab__cargo-chip-label">{line.pickup.good}</span>
                  <span className="trade-routes-tab__cargo-chip-x" aria-hidden="true">
                    <CloseIcon />
                  </span>
                </button>
              </li>
            );
          })}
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

function islandSelectOptions(islands: Island[], players: Player[]): SelectPopoverOption[] {
  return [{ value: "", label: "Select..." }, ...sortedIslandOptions(islands, players)];
}

function CargoPicker({ disabled, options, onPick }: { disabled: boolean; options: CargoOption[]; onPick: (pickup: RoutePickup) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const titleId = useId();
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredOptions = useMemo(() => {
    if (!normalizedSearch) {
      return options;
    }
    return options.filter((option) => {
      const haystack = `${option.label} ${option.subtitle ?? ""} ${option.group}`;
      return haystack.toLocaleLowerCase().includes(normalizedSearch);
    });
  }, [normalizedSearch, options]);

  const grouped = useMemo(
    () => ({
      Fertility: filteredOptions.filter((option) => option.group === "Fertility"),
      Production: filteredOptions.filter((option) => option.group === "Production"),
    }),
    [filteredOptions],
  );
  const visible = open && !disabled && options.length > 0;
  const closePopover = useCallback(() => setOpen(false), []);
  const hasResults = grouped.Fertility.length + grouped.Production.length > 0;

  useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    queueMicrotask(() => searchRef.current?.focus());
  }, [open]);

  const popoverStyle = useAnchoredPopover({
    visible,
    triggerRef,
    popoverRef,
    onClose: closePopover,
    maxWidthRem: 28,
  });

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
                  <CloseIcon />
                </button>
              </div>
              <div className="trade-cargo-picker__search-wrap">
                <input
                  ref={searchRef}
                  type="text"
                  className="trade-cargo-picker__search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search cargo..."
                  aria-label="Search cargo options"
                />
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
                {!hasResults ? (
                  <li className="trade-cargo-picker__empty" role="presentation">
                    No cargo options match.
                  </li>
                ) : null}
              </ul>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="trade-routes-tab__add-combined">
      <button
        ref={triggerRef}
        type="button"
        className="ui-btn ui-btn--secondary"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-haspopup="listbox"
        disabled={disabled || options.length === 0}
        onClick={() => setOpen((value) => !value)}
      >
        <PlusIcon />
        {disabled ? "Select islands first" : options.length === 0 ? "No cargo options" : "Add fertility or production"}
      </button>
      {popover}
    </div>
  );
}

export function RouteEditorPanel({
  form,
  setForm,
  displayedRouteName,
  preview,
  lastRouteError,
  islands,
  players,
  assignments,
  onClose,
  onSave,
  setFormNameTouched,
}: {
  form: RouteFormState;
  setForm: Dispatch<SetStateAction<RouteFormState>>;
  displayedRouteName: string;
  preview: { ok: true } | { ok: false; error: string };
  lastRouteError: string | null;
  islands: Island[];
  players: Player[];
  assignments: SupplyChainAssignment[];
  onClose: () => void;
  onSave: () => void;
  setFormNameTouched: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <section className="panel-card trade-routes-tab__editor">
      <header className="trade-routes-tab__editor-header">
        <button type="button" className="ui-btn trade-routes-tab__back" onClick={onClose} aria-label="Back to routes">
          <BackIcon />
          Back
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
            islands={islands}
            players={players}
            assignments={assignments}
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
            className="ui-btn ui-btn--secondary"
            onClick={() =>
              setForm((f) => {
                const lastTo = f.legs[f.legs.length - 1]?.toIslandId ?? "";
                return {
                  ...f,
                  legs: [...f.legs, emptyLeg(lastTo, "")],
                };
              })
            }
            aria-label="Add leg"
            title="Add leg"
          >
            <PlusIcon />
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
          <button type="button" className="ui-btn ui-btn--primary" onClick={onSave} disabled={!preview.ok}>
            Save route
          </button>
          <button type="button" className="ui-btn ui-btn--ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}
