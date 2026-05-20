import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { PLANNER_SUPPLY_CHAINS } from "../../data/supplyChains/plannerChains";
import type { PopulationTier, Region, SupplyChain } from "../../domain/model";
import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { CloseIcon, PlusIcon } from "../../ui/icons";
import { useAnchoredPopover } from "../../ui/useAnchoredPopover";
import { GoodsIcon } from "./GoodsIcon";
import { filterProducibleSupplyChains, filterSupplyChains } from "./supplyChainSelection";

const TIER_ORDER_BY_REGION: Record<Region, PopulationTier[]> = {
  Latium: ["Liberti", "Plebeians", "Equites", "Patricians"],
  Albion: ["Waders", "Smiths", "Aldermen", "Mercators", "Nobles"],
};

export function SupplyChainPanel() {
  const session = usePlannerSession();
  const { selectedIslandId } = usePlannerUi();
  const { createAssignment } = usePlannerActions();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const titleId = useId();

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

    return orderedTiers.map((tier) => ({ tier, chains: byTier.get(tier) ?? [] })).filter((group) => group.chains.length > 0);
  }, [filteredChains, selectedIsland?.region]);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredGroupedChains = useMemo(() => {
    if (!normalizedSearch) {
      return groupedChains;
    }
    return groupedChains
      .map((group) => ({
        ...group,
        chains: group.chains.filter((chain) => {
          const outputGood = chain.steps[chain.steps.length - 1]?.outputGood ?? chain.name;
          return (
            outputGood.toLocaleLowerCase().includes(normalizedSearch) ||
            chain.name.toLocaleLowerCase().includes(normalizedSearch) ||
            group.tier.toLocaleLowerCase().includes(normalizedSearch)
          );
        }),
      }))
      .filter((group) => group.chains.length > 0);
  }, [groupedChains, normalizedSearch]);

  const applyAssignment = (chain: SupplyChain) => {
    if (!selectedIslandId) {
      return;
    }
    const stepIds = chain.steps.map((step) => step.id);
    createAssignment(selectedIslandId, chain.id, "full", stepIds);
    setOpen(false);
  };

  const visible = open && groupedChains.length > 0;
  const closePopover = useCallback(() => setOpen(false), []);
  const triggerLabel = selectedIsland
    ? groupedChains.length === 0
      ? "All production assigned"
      : "Add production"
    : "Open an island first";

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
    maxHeightRem: 28,
  });

  const popover =
    visible && typeof document !== "undefined"
      ? createPortal(
          <div ref={popoverRef} className="production-picker-popover" style={popoverStyle}>
            <div className="production-picker-popover__panel" role="group" aria-labelledby={titleId}>
              <div className="production-picker-popover__head">
                <h4 id={titleId} className="production-picker-popover__title">
                  Add production
                </h4>
                <button type="button" className="production-picker-popover__close" onClick={() => setOpen(false)} aria-label="Close">
                  <CloseIcon />
                </button>
              </div>
              <div className="production-picker-popover__search-wrap">
                <input
                  ref={searchRef}
                  type="text"
                  className="production-picker-popover__search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search production..."
                  aria-label="Search production"
                />
              </div>
              <div id={listId} className="production-picker-popover__list" role="listbox" aria-label="Production chains">
                {filteredGroupedChains.map((group) => (
                  <section key={group.tier} className="production-picker-popover__group" aria-label={group.tier}>
                    <h5 className="production-picker-popover__subheading">{group.tier}</h5>
                    <ul className="production-picker-popover__options" role="none">
                      {group.chains.map((chain) => {
                        const outputGood = chain.steps[chain.steps.length - 1]?.outputGood ?? chain.name;
                        return (
                          <li key={chain.id} role="none">
                            <button
                              type="button"
                              className="production-picker-popover__option"
                              role="option"
                              aria-selected={false}
                              onClick={() => applyAssignment(chain)}
                            >
                              <GoodsIcon goodName={outputGood} />
                              <span className="production-picker-popover__option-main">
                                <span className="production-picker-popover__option-title">{outputGood}</span>
                                <span className="production-picker-popover__option-sub">{chain.steps.length} production steps</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
                {filteredGroupedChains.length === 0 ? (
                  <p className="production-picker-popover__empty" role="presentation">
                    No production chains match.
                  </p>
                ) : null}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <section className="panel-card supply-chain-panel">
      <button
        ref={triggerRef}
        type="button"
        className="ui-btn ui-btn--icon ui-btn--picker production-picker__trigger"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-haspopup="listbox"
        aria-label={triggerLabel}
        title={triggerLabel}
        disabled={groupedChains.length === 0}
        onClick={() => setOpen((value) => !value)}
      >
        <PlusIcon />
      </button>
      {groupedChains.length === 0 ? (
        <p className="panel-help muted production-picker__hint">
          {selectedIsland ? "All chains for this region are already assigned to this island." : "Open an island to pick production chains."}
        </p>
      ) : null}
      {popover}
    </section>
  );
}
