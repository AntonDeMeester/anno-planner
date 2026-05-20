import { useEffect, useMemo, useState } from "react";

import { PLANNER_SUPPLY_CHAINS } from "../../data/supplyChains/plannerChains";
import type { PopulationTier, Region, SupplyChain } from "../../domain/model";
import { usePlannerFacade } from "../../state";
import { missingFertilityStepIds } from "./fertilityRequirements";
import {
  assignmentModeForStepIds,
  filterProducibleSupplyChains,
  filterSupplyChains,
  stepIdsThroughChainStep,
} from "./supplyChainSelection";

import { ChainGraph } from "./ChainGraph";
import type { ChainGraphEdge } from "./chainGraphLayout";
import { GoodsIcon } from "./GoodsIcon";

const TIER_ORDER_BY_REGION: Record<Region, PopulationTier[]> = {
  Latium: ["Liberti", "Plebeians", "Equites", "Patricians"],
  Albion: ["Waders", "Smiths", "Aldermen", "Mercators", "Nobles"],
};

export function SupplyChainPanel() {
  const { session, selectedIslandId, createAssignment } = usePlannerFacade();
  const [expandedChainId, setExpandedChainId] = useState<string | null>(null);

  useEffect(() => {
    if (!expandedChainId) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpandedChainId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expandedChainId]);

  const selectedIsland = session.islands.find((island) => island.id === selectedIslandId) ?? null;

  const assignmentByChain = useMemo(() => {
    if (!selectedIslandId) {
      return new Map<string, string>();
    }

    return new Map(
      session.assignments
        .filter((assignment) => assignment.islandId === selectedIslandId)
        .map((assignment) => [assignment.chainId, assignment.id]),
    );
  }, [selectedIslandId, session.assignments]);

  const filteredChains = useMemo(() => {
    if (!selectedIsland) {
      return [];
    }
    const regionChains = filterSupplyChains(PLANNER_SUPPLY_CHAINS, selectedIsland.region, "All");
    const base = filterProducibleSupplyChains(regionChains, selectedIsland.region);
    if (assignmentByChain.size === 0) {
      return base;
    }
    return base.filter((chain) => !assignmentByChain.has(chain.id));
  }, [selectedIsland, assignmentByChain]);

  const groupedChains = useMemo(() => {
    const byTier = new Map<PopulationTier, SupplyChain[]>();
    for (const chain of filteredChains) {
      const list = byTier.get(chain.tier);
      if (list) {
        list.push(chain);
      } else {
        byTier.set(chain.tier, [chain]);
      }
    }

    const region = selectedIsland?.region;
    const orderedTiers: PopulationTier[] =
      region === "Latium" || region === "Albion"
        ? [...TIER_ORDER_BY_REGION[region], "Infrastructure"]
        : [...TIER_ORDER_BY_REGION.Latium, ...TIER_ORDER_BY_REGION.Albion, "Infrastructure"];

    return orderedTiers
      .map((tier) => ({ tier, chains: byTier.get(tier) ?? [] }))
      .filter((group) => group.chains.length > 0);
  }, [filteredChains, selectedIsland?.region]);

  const applyAssignment = (chain: SupplyChain) => {
    if (!selectedIslandId) {
      return;
    }
    const stepIds = chain.steps.map((step) => step.id);
    createAssignment(selectedIslandId, chain.id, "full", stepIds);
  };

  const addProductionThroughStep =
    (chain: SupplyChain) =>
    (payload: { stepId: string; edges: ChainGraphEdge[] | null }) => {
      if (!selectedIslandId) {
        return;
      }
      const stepIds = stepIdsThroughChainStep(chain, payload.stepId, payload.edges);
      if (stepIds.length === 0) {
        return;
      }
      const mode = assignmentModeForStepIds(chain, stepIds);
      createAssignment(selectedIslandId, chain.id, mode, stepIds);
    };

  return (
    <section className="panel-card supply-chain-panel">
      {groupedChains.length === 0 ? (
        <p className="muted">
          {selectedIsland
            ? "All chains for this region are already assigned to this island."
            : "Open an island and use Add production to pick chains for that region."}
        </p>
      ) : (
        <div className="chain-tier-groups">
          {groupedChains.map((group) => (
            <div key={group.tier} className="chain-tier-group">
              <h4 className="chain-tier-group__title">{group.tier}</h4>
              <ul className="chain-list">
                {group.chains.map((chain) => {
                  const outputGood = chain.steps[chain.steps.length - 1]?.outputGood ?? "—";
                  const expanded = expandedChainId === chain.id;
                  const flowRegionId = `chain-flow-${chain.id}`;
                  const assignDisabled = !selectedIslandId;
                  const missingStepIds = selectedIsland
                    ? missingFertilityStepIds(chain, selectedIsland.region, selectedIsland.fertilities)
                    : undefined;

                  return (
                    <li key={chain.id}>
                      <div className="chain-list__row chain-list__row--with-toggle">
                        <button
                          type="button"
                          className="chain-list__row-toggle"
                          aria-expanded={expanded}
                          aria-controls={flowRegionId}
                          title={expanded ? "Hide production chain" : "Show production chain"}
                          onClick={() => setExpandedChainId((id) => (id === chain.id ? null : chain.id))}
                        >
                          <GoodsIcon goodName={outputGood} />
                          <div className="chain-list__row-text">
                            <span className="chain-list__end-good">{outputGood}</span>
                          </div>
                        </button>
                        <div className="chain-list__row-actions">
                          <button type="button" disabled={assignDisabled} onClick={() => applyAssignment(chain)}>
                            Add
                          </button>
                        </div>
                      </div>
                      {expanded ? (
                        <div id={flowRegionId} className="chain-list__expand">
                          <p className="muted chain-list__hint">
                            Click a building to add production up to that good (including intermediates).
                          </p>
                          <ChainGraph
                            chain={chain}
                            missingFertilityStepIds={missingStepIds}
                            onAddThroughStep={selectedIslandId ? addProductionThroughStep(chain) : undefined}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
