import { useMemo } from "react";

import type { SupplyChain } from "../../domain/model";
import { ChainFlow } from "./ChainFlow";
import { buildChainGraph, type ChainGraphEdge } from "./chainGraphLayout";
import { GoodsIcon } from "./GoodsIcon";

const NODE_W = 92;
const NODE_H = 50;
const COL_GAP = 32;
const ROW_GAP = 12;
const PAD = 4;

type ChainGraphProps = {
  chain: SupplyChain;
  /** When set, each step adds production through that step (good for intermediate / trade outputs). */
  onAddThroughStep?: (payload: { stepId: string; edges: ChainGraphEdge[] | null }) => void;
  missingFertilityStepIds?: Set<string>;
};

export function ChainGraph({ chain, onAddThroughStep, missingFertilityStepIds }: ChainGraphProps) {
  const graph = useMemo(() => buildChainGraph(chain), [chain]);

  if (!graph) {
    return (
      <ChainFlow
        chain={chain}
        onAddThroughStep={onAddThroughStep}
        missingFertilityStepIds={missingFertilityStepIds}
      />
    );
  }

  const { nodes, edges, cols, rowExtent } = graph;
  const width = cols * NODE_W + (cols - 1) * COL_GAP + PAD * 2;
  const height = PAD * 2 + rowExtent * (NODE_H + ROW_GAP) + NODE_H;

  const positions = new Map<string, { cx: number; cy: number; left: number; top: number; right: number }>();
  for (const node of nodes) {
    const left = PAD + node.col * (NODE_W + COL_GAP);
    const top = PAD + node.row * (NODE_H + ROW_GAP);
    positions.set(node.stepId, {
      cx: left + NODE_W / 2,
      cy: top + NODE_H / 2,
      left,
      top,
      right: left + NODE_W,
    });
  }

  return (
    <div className="chain-graph" aria-label={`Production graph for ${chain.name}`}>
      <div className="chain-graph__viewport" style={{ width, height }}>
        <svg className="chain-graph__edges" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
          {edges.map((edge) => {
            const from = positions.get(edge.from);
            const to = positions.get(edge.to);
            if (!from || !to) return null;
            const x1 = from.right;
            const y1 = from.cy;
            const x2 = to.left;
            const y2 = to.cy;
            const midX = x1 + (x2 - x1) / 2;
            const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
            return <path key={`${edge.from}->${edge.to}`} d={d} className="chain-graph__edge" />;
          })}
        </svg>
        {nodes.map((node) => {
          const pos = positions.get(node.stepId);
          if (!pos) return null;
          const title = `${node.name} → ${node.outputGood}`;
          const style = { left: pos.left, top: pos.top, width: NODE_W, height: NODE_H } as const;
          const interactive = Boolean(onAddThroughStep);
          const missingFertility = Boolean(missingFertilityStepIds?.has(node.stepId));
          const displayTitle = missingFertility ? `${title} (Missing fertility on this island)` : title;
          const body = (
            <>
              <GoodsIcon goodName={node.outputGood} size="sm" />
              <span className="chain-graph__name">{node.name}</span>
              {missingFertility ? <span className="chain-node__missing-x" aria-hidden>✕</span> : null}
            </>
          );

          if (interactive) {
            return (
              <button
                key={node.stepId}
                type="button"
                className={`chain-graph__node chain-graph__node--selectable${missingFertility ? " chain-node--missing-fertility" : ""}`}
                style={style}
                title={displayTitle}
                aria-label={`Add production through ${node.name} (${node.outputGood})`}
                onClick={() =>
                  onAddThroughStep?.({
                    stepId: node.stepId,
                    edges,
                  })
                }
              >
                {body}
              </button>
            );
          }

          return (
            <div
              key={node.stepId}
              className={`chain-graph__node${missingFertility ? " chain-node--missing-fertility" : ""}`}
              style={style}
              title={displayTitle}
            >
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}
