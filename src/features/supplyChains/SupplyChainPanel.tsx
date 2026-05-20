import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { PLANNER_SUPPLY_CHAINS } from "../../data/supplyChains/plannerChains";
import type { PopulationTier, Region, SupplyChain } from "../../domain/model";
import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { filterProducibleSupplyChains, filterSupplyChains } from "./supplyChainSelection";
import { GoodsIcon } from "./GoodsIcon";

const TIER_ORDER_BY_REGION: Record<Region, PopulationTier[]> = {
  Latium: ["Liberti", "Plebeians", "Equites", "Patricians"],
  Albion: ["Waders", "Smiths", "Aldermen", "Mercators", "Nobles"],
};

export function SupplyChainPanel() {
  const session = usePlannerSession();
  const { selectedIslandId } = usePlannerUi();
  const { createAssignment } = usePlannerActions();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const titleId = useId();
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | undefined>(undefined);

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
    setOpen(false);
  };

  const visible = open && groupedChains.length > 0;

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || !visible) {
      setPopoverStyle(undefined);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const maxWidth = Math.min(24 * 16, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - maxWidth - margin));
    const spaceAbove = rect.top - margin;
    const maxHeight = Math.min(28 * 16, Math.max(180, spaceAbove - gap));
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
  }, [visible, groupedChains.length, updatePopoverPosition]);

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
          <div ref={popoverRef} className="production-picker-popover" style={popoverStyle}>
            <div className="production-picker-popover__panel" role="group" aria-labelledby={titleId}>
              <div className="production-picker-popover__head">
                <h4 id={titleId} className="production-picker-popover__title">
                  Add production
                </h4>
                <button type="button" className="production-picker-popover__close" onClick={() => setOpen(false)} aria-label="Close">
                  ×
                </button>
              </div>
              <div id={listId} className="production-picker-popover__list" role="listbox" aria-label="Production chains">
                {groupedChains.map((group) => (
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
        className="production-picker__trigger"
        aria-expanded={visible}
        aria-controls={visible ? listId : undefined}
        aria-haspopup="listbox"
        disabled={groupedChains.length === 0}
        onClick={() => setOpen((value) => !value)}
      >
        {selectedIsland ? (groupedChains.length === 0 ? "All production assigned" : "+ Add production") : "Open an island first"}
      </button>
      {groupedChains.length === 0 ? (
        <p className="muted production-picker__hint">
          {selectedIsland ? "All chains for this region are already assigned to this island." : "Open an island to pick production chains."}
        </p>
      ) : null}
      {popover}
    </section>
  );
}
