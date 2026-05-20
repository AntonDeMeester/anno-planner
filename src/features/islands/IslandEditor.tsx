import { useMemo } from "react";

import type { Island } from "../../domain/model";
import { usePlannerActions, usePlannerSession } from "../../state";
import { BackIcon, TrashIcon } from "../../ui/icons";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { playerOwnerOptions } from "../players/playerSelectOptions";
import { SupplyChainPanel } from "../supplyChains/SupplyChainPanel";
import { summarizeRoute } from "../tradeRoutes/routeSummary";

import { FertilityMultiselect } from "./FertilityMultiselect";
import { IslandAssignmentList } from "./IslandAssignmentList";

type IslandEditorProps = {
  island: Island;
};

export function IslandEditor({ island }: IslandEditorProps) {
  const session = usePlannerSession();
  const { updateIsland, removeIsland, selectIslandToggleEditor } = usePlannerActions();
  const touchingRouteSummaries = useMemo(
    () =>
      session.routes
        .map((route) => summarizeRoute(route, session.islands))
        .filter((summary) => summary.touchedIslandIds.includes(island.id)),
    [island.id, session.islands, session.routes],
  );
  const ownerOptions = useMemo<SelectPopoverOption[]>(() => playerOwnerOptions(session.players, ""), [session.players]);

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
          className="ui-btn island-editor__back"
          onClick={() => selectIslandToggleEditor(island.id)}
          aria-label="Back to all islands"
        >
          <BackIcon />
          Back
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
          <p className="panel-help muted">Add or rename players from the Players tab.</p>
        </fieldset>

        <section className="fertility-field">
          <FertilityMultiselect label="Fertilities" region={island.region} selectedIds={island.fertilities} onToggle={toggleFertility} />
        </section>

        <section className="island-editor__production-summary">
          <div className="panel-section-header island-editor__section-header">
            <h4 className="panel-section-header__title island-editor__section-label">Production</h4>
            <SupplyChainPanel />
          </div>
          <IslandAssignmentList island={island} showTitle={false} />
        </section>

        <section className="island-routes">
          <h4 className="island-editor__section-label">Trade routes</h4>
          {touchingRouteSummaries.length > 0 ? (
            <ul className="island-routes__list">
              {touchingRouteSummaries.map((summary) => (
                <li key={summary.route.id} className="panel-row panel-row--card">
                  <span className="island-routes__name">{summary.route.name}</span>
                  <span className="island-routes__path">
                    {summary.fromLabel} -&gt; {summary.toLabel}
                  </span>
                  <span className="muted">{summary.itemLabels.length > 0 ? summary.itemLabels.join(", ") : "No cargo selected"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-help muted">No trade routes use this island yet.</p>
          )}
        </section>

        <button
          type="button"
          className="ui-btn ui-btn--danger island-editor__remove-island"
          onClick={() => {
            if (
              window.confirm(
                `Are you sure you want to delete this island (${island.name})? Assignments and routes using it will be removed too.`,
              )
            ) {
              removeIsland(island.id);
            }
          }}
          aria-label="Remove Island"
          title="Remove Island"
        >
          <TrashIcon />
          Remove Island
        </button>
      </div>
    </section>
  );
}
