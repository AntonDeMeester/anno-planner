import { useMemo, useState } from "react";

import type { Island } from "../../domain/model";
import { usePlannerFacade } from "../../state";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { SupplyChainPanel } from "../supplyChains/SupplyChainPanel";
import { summarizeRoute } from "../tradeRoutes/routeSummary";

import { FertilityMultiselect } from "./FertilityMultiselect";
import { IslandAssignmentList } from "./IslandAssignmentList";

type IslandEditorProps = {
  island: Island;
};

export function IslandEditor({ island }: IslandEditorProps) {
  const { session, updateIsland, removeIsland, selectIslandToggleEditor } = usePlannerFacade();
  const [showProduction, setShowProduction] = useState(false);
  const touchingRouteSummaries = useMemo(
    () =>
      session.routes
        .map((route) => summarizeRoute(route, session.islands))
        .filter((summary) => summary.touchedIslandIds.includes(island.id)),
    [island.id, session.islands, session.routes],
  );
  const ownerOptions = useMemo<SelectPopoverOption[]>(
    () => [{ value: "", label: "Unowned" }, ...session.players.map((player) => ({ value: player.id, label: player.name }))],
    [session.players],
  );

  const toggleFertility = (id: string) => {
    if (island.fertilities.includes(id)) {
      updateIsland(island.id, {
        fertilities: island.fertilities.filter((entry) => entry !== id),
      });
    } else {
      updateIsland(island.id, {
        fertilities: [...island.fertilities, id],
      });
    }
  };

  return (
    <section className="panel-card island-editor">
      <header className="island-editor__header">
        <button
          type="button"
          className="island-editor__back"
          onClick={() => selectIslandToggleEditor(island.id)}
          aria-label="Back to all islands"
        >
          ← Back
        </button>
        <h3 className="island-editor__title">{island.name || "Island"}</h3>
        <span className="island-editor__region muted">{island.region}</span>
      </header>

      <div className="island-editor__body">
        <label className="island-editor__field">
          <span className="island-editor__section-label">Name</span>
          <input
            type="text"
            value={island.name}
            onChange={(event) =>
              updateIsland(island.id, {
                name: event.target.value,
              })
            }
          />
        </label>

        <fieldset className="island-owner">
          <legend className="island-editor__section-label">Owner</legend>
          <SelectPopover
            label="Owner"
            value={island.ownerId ?? ""}
            options={ownerOptions}
            onChange={(next) =>
              updateIsland(island.id, {
                ownerId: next || null,
              })
            }
          />
          <p className="muted">Add or rename players from the Players tab.</p>
        </fieldset>

        <fieldset className="fertility-field">
          <legend className="fertility-field__label island-editor__section-label">Fertilities</legend>
          <p className="muted fertility-field__hint">
            Use the list to add fertilities; chips show what is selected (click a chip to remove).
          </p>
          <FertilityMultiselect region={island.region} selectedIds={island.fertilities} onToggle={toggleFertility} />
        </fieldset>

        <IslandAssignmentList island={island} />

        <section className="island-routes">
          <h4 className="island-editor__section-label">Trade routes</h4>
          {touchingRouteSummaries.length > 0 ? (
            <ul className="island-routes__list">
              {touchingRouteSummaries.map((summary) => (
                <li key={summary.route.id}>
                  <span className="island-routes__name">{summary.route.name}</span>
                  <span className="island-routes__path">
                    {summary.fromLabel} -&gt; {summary.toLabel}
                  </span>
                  <span className="muted">{summary.itemLabels.length > 0 ? summary.itemLabels.join(", ") : "No cargo selected"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No trade routes use this island yet.</p>
          )}
        </section>

        {showProduction ? (
          <div className="island-editor__production">
            <div className="island-editor__production-toolbar">
              <span className="island-editor__production-toolbar-label">Add production</span>
              <button
                type="button"
                className="island-editor__production-close"
                onClick={() => setShowProduction(false)}
                aria-label="Close production chain list"
              >
                Close
              </button>
            </div>
            <SupplyChainPanel />
          </div>
        ) : (
          <button type="button" className="island-editor__add-production" onClick={() => setShowProduction(true)}>
            + Add production
          </button>
        )}

        <button
          type="button"
          className="island-editor__remove-island"
          onClick={() => {
            if (window.confirm(`Remove ${island.name}? Assignments and routes using it will be removed too.`)) {
              removeIsland(island.id);
            }
          }}
        >
          Remove island
        </button>
      </div>
    </section>
  );
}
