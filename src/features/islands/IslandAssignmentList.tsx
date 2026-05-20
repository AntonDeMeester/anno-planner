import { useMemo } from "react";

import { CHAIN_BY_ID_WITH_OVERRIDES } from "../../data/supplyChains/plannerChains";
import type { Island } from "../../domain/model";
import { usePlannerActions, usePlannerSession } from "../../state";
import { TrashIcon } from "../../ui/icons";
import { GoodsIcon } from "../supplyChains/GoodsIcon";
import { getAssignmentPrimaryOutputGood } from "../supplyChains/supplyChainSelection";

const CHAIN_BY_ID = CHAIN_BY_ID_WITH_OVERRIDES;

export function IslandAssignmentList({ island, showTitle = true }: { island: Island; showTitle?: boolean }) {
  const session = usePlannerSession();
  const { removeAssignment } = usePlannerActions();

  const assignments = useMemo(
    () => session.assignments.filter((assignment) => assignment.islandId === island.id),
    [session.assignments, island.id],
  );

  if (assignments.length === 0) {
    return null;
  }

  return (
    <div className="island-assignments">
      {showTitle ? <h4 className="island-assignments__title">Production ({assignments.length})</h4> : null}
      <ul className="island-assignments__list">
        {assignments.map((assignment) => {
          const chain = CHAIN_BY_ID.get(assignment.chainId);
          if (!chain) {
            return null;
          }
          const outputGood = getAssignmentPrimaryOutputGood(chain, assignment);
          const totalSteps = chain.steps.length;
          const stepLabel = assignment.mode === "partial" ? `${assignment.stepIds.length}/${totalSteps} steps` : "Full chain";

          return (
            <li key={assignment.id} className="panel-row panel-row--card island-assignments__item">
              <GoodsIcon goodName={outputGood} />
              <div className="island-assignments__text">
                <span className="island-assignments__name">{outputGood}</span>
                <span className="island-assignments__sub">
                  {chain.name} · {chain.tier} · {stepLabel}
                </span>
              </div>
              <button
                type="button"
                className="ui-btn ui-btn--icon ui-btn--danger island-assignments__remove"
                onClick={() => removeAssignment(assignment.id)}
                aria-label={`Remove ${outputGood} (${chain.name})`}
                title={`Remove ${outputGood}`}
              >
                <TrashIcon />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
