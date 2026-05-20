import type { SupplyChain, SupplyChainStep } from "../../domain/model";

import type { ChainGraphEdge } from "./chainGraphLayout";
import { GoodsIcon } from "./GoodsIcon";

type ChainFlowProps = {
  chain: SupplyChain;
  onAddThroughStep?: (payload: { stepId: string; edges: ChainGraphEdge[] | null }) => void;
  missingFertilityStepIds?: Set<string>;
};

function ChainFlowNode({
  step,
  interactive,
  onActivate,
  missingFertility,
}: {
  step: SupplyChainStep;
  interactive: boolean;
  onActivate?: () => void;
  missingFertility: boolean;
}) {
  const title = `${step.name} → ${step.outputGood}`;
  const displayTitle = missingFertility ? `${title} (Missing fertility on this island)` : title;
  const inner = (
    <>
      <GoodsIcon goodName={step.outputGood} size="sm" />
      <span className="chain-flow__name" title={displayTitle}>
        {step.name}
      </span>
      {missingFertility ? <span className="chain-node__missing-x" aria-hidden>✕</span> : null}
    </>
  );

  if (interactive && onActivate) {
    return (
      <div className={`chain-flow__node chain-flow__node--selectable${missingFertility ? " chain-node--missing-fertility" : ""}`}>
        <button
          type="button"
          className="chain-flow__node-body"
          title={displayTitle}
          aria-label={`Add production through ${step.name} (${step.outputGood})`}
          onClick={onActivate}
        >
          {inner}
        </button>
      </div>
    );
  }

  return (
    <div className={`chain-flow__node${missingFertility ? " chain-node--missing-fertility" : ""}`}>
      <span className="chain-flow__node-body">{inner}</span>
    </div>
  );
}

export function ChainFlow({ chain, onAddThroughStep, missingFertilityStepIds }: ChainFlowProps) {
  const interactive = Boolean(onAddThroughStep);

  return (
    <div className="chain-flow" aria-label={`Production steps for ${chain.name}`}>
      <ol className="chain-flow__track">
        {chain.steps.map((step, index) => (
          <li key={step.id} className="chain-flow__seg">
            {index > 0 ? (
              <span className="chain-flow__arrow" aria-hidden="true">
                →
              </span>
            ) : null}
            <ChainFlowNode
              step={step}
              interactive={interactive}
              missingFertility={Boolean(missingFertilityStepIds?.has(step.id))}
              onActivate={
                onAddThroughStep
                  ? () => onAddThroughStep({ stepId: step.id, edges: null })
                  : undefined
              }
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
