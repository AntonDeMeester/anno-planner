import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FERTILITIES_BY_REGION, sortFertilityIdsForDisplay, type FertilityEntry } from "../../data/fertilities/catalog";
import { CHAIN_BY_ID_WITH_OVERRIDES } from "../../data/supplyChains/plannerChains";
import type { Island, Player, Region, SupplyChainAssignment } from "../../domain/model";
import { goodsIconPath } from "../../lib/goodsIcons";
import { usePlannerActions, usePlannerSession, usePlannerUi } from "../../state";
import { SelectPopover, type SelectPopoverOption } from "../../ui/SelectPopover";
import { getAssignmentPrimaryOutputGood } from "../supplyChains/supplyChainSelection";

const CHAIN_BY_ID = CHAIN_BY_ID_WITH_OVERRIDES;
const UNKNOWN_OWNER_ORDER = Number.MAX_SAFE_INTEGER;

function ownerOrderIndex(island: Island, playersById: Map<string, Player>, playerOrderById: Map<string, number>): number {
  if (!island.ownerId || !playersById.has(island.ownerId)) {
    return UNKNOWN_OWNER_ORDER;
  }
  return playerOrderById.get(island.ownerId) ?? UNKNOWN_OWNER_ORDER;
}

function sortIslandsByOwnerThenName(islands: Island[], playersById: Map<string, Player>, playerOrderById: Map<string, number>): Island[] {
  return [...islands].sort((a, b) => {
    const ownerDelta = ownerOrderIndex(a, playersById, playerOrderById) - ownerOrderIndex(b, playersById, playerOrderById);
    if (ownerDelta !== 0) {
      return ownerDelta;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

function IslandFertilityIcon({ entry }: { entry: FertilityEntry }) {
  const [showImage, setShowImage] = useState(true);
  if (!showImage) {
    const ch = entry.label.trim().charAt(0);
    return (
      <span className="island-index__fertility-fallback" title={entry.label} aria-hidden="true">
        {ch ? ch.toUpperCase() : "?"}
      </span>
    );
  }
  return (
    <img
      src={entry.iconUrl}
      alt=""
      title={entry.label}
      className="island-index__fertility-icon"
      loading="lazy"
      decoding="async"
      onError={() => setShowImage(false)}
    />
  );
}

function IslandProductionIcon({ goodName, title }: { goodName: string; title: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    const ch = goodName.trim().charAt(0);
    return (
      <span className="island-index__production-fallback" title={title} aria-hidden="true">
        {ch ? ch.toUpperCase() : "?"}
      </span>
    );
  }
  return (
    <img
      src={goodsIconPath(goodName)}
      alt=""
      title={title}
      className="island-index__production-icon"
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
    />
  );
}

function IslandProductionStrip({ assignments }: { assignments: SupplyChainAssignment[] }) {
  const items = useMemo(() => {
    return assignments
      .map((assignment) => {
        const chain = CHAIN_BY_ID.get(assignment.chainId);
        if (!chain) return null;
        const goodName = getAssignmentPrimaryOutputGood(chain, assignment);
        return {
          id: assignment.id,
          goodName,
          chainName: chain.name,
          iconTitle: `${goodName} (${chain.name})`,
        };
      })
      .filter((entry): entry is { id: string; goodName: string; chainName: string; iconTitle: string } => entry !== null);
  }, [assignments]);

  const ariaLabel =
    items.length > 0
      ? `Production: ${items.map((item) => `${item.goodName} (${item.chainName})`).join(", ")}`
      : "No production chains assigned";

  return (
    <div className="island-index__production-line">
      <span className="island-index__production-label">Production</span>
      <div className="island-index__production-icons" aria-label={ariaLabel}>
        {items.length > 0 ? (
          items.map((item) => <IslandProductionIcon key={item.id} goodName={item.goodName} title={item.iconTitle} />)
        ) : (
          <span className="island-index__strip-empty" aria-hidden="true">
            —
          </span>
        )}
      </div>
    </div>
  );
}

function RegionCollapseCaret({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      className={`island-index__collapse-caret${collapsed ? " island-index__collapse-caret--collapsed" : ""}`}
      viewBox="0 0 12 12"
      width="12"
      height="12"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 4.5 6 7.5l3-3" />
    </svg>
  );
}

function IslandFertilityStrip({ island, region }: { island: Island; region: Region }) {
  const orderedIds = sortFertilityIdsForDisplay(region, island.fertilities);
  const entries = orderedIds
    .map((id) => FERTILITIES_BY_REGION[region].find((e) => e.id === id))
    .filter((e): e is FertilityEntry => Boolean(e));
  const ariaLabel = entries.length > 0 ? `Fertilities: ${entries.map((e) => e.label).join(", ")}` : "No fertilities selected";
  return (
    <div className="island-index__fertility-line">
      <span className="island-index__fertility-label">Fertility</span>
      <div className="island-index__fertility-icons" aria-label={ariaLabel}>
        {entries.length > 0 ? (
          entries.map((entry) => <IslandFertilityIcon key={entry.id} entry={entry} />)
        ) : (
          <span className="island-index__strip-empty" aria-hidden="true">
            —
          </span>
        )}
      </div>
    </div>
  );
}

function IslandRows({
  islands,
  region,
  ariaLabel,
  selectedIslandId,
  editingIslandId,
  assignmentsByIsland,
  playersById,
  onIslandRowActivate,
}: {
  islands: Island[];
  region: Region;
  ariaLabel: string;
  selectedIslandId: string | null;
  editingIslandId: string | null;
  assignmentsByIsland: Map<string, SupplyChainAssignment[]>;
  playersById: Map<string, Player>;
  onIslandRowActivate: (island: Island) => void;
}) {
  return (
    <ul className="island-index" aria-label={ariaLabel}>
      {islands.map((island) => {
        const selected = island.id === selectedIslandId;
        const editorOpen = editingIslandId === island.id;
        const assignments = assignmentsByIsland.get(island.id) ?? [];
        const owner = island.ownerId ? playersById.get(island.ownerId) : undefined;
        const unowned = !owner;
        return (
          <li
            key={island.id}
            data-island-row={island.id}
            className={`island-index__item${selected ? " island-index__item--selected" : ""}${editorOpen ? " island-index__item--editor-open" : ""}`}
          >
            <button type="button" className="island-index__row" aria-expanded={editorOpen} onClick={() => onIslandRowActivate(island)}>
              <div className="island-index__line island-index__line--main">
                <span className="island-index__identity">
                  <span className="island-index__name">{island.name}</span>
                  <span
                    className={`island-index__owner${unowned ? " island-index__owner--unowned" : ""}`}
                    style={owner ? { borderColor: owner.color } : undefined}
                  >
                    {owner?.name ?? "Unowned"}
                  </span>
                </span>
                <span className="island-index__metrics">
                  <IslandFertilityStrip island={island} region={region} />
                  <IslandProductionStrip assignments={assignments} />
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function IslandList() {
  const session = usePlannerSession();
  const { mapViewRegion, selectedIslandId, editingIslandId } = usePlannerUi();
  const { selectIslandToggleEditor } = usePlannerActions();
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const latiumGroupRef = useRef<HTMLDivElement>(null);
  const albionGroupRef = useRef<HTMLDivElement>(null);
  const [collapsedRegions, setCollapsedRegions] = useState<Record<Region, boolean>>({ Latium: false, Albion: false });
  const [productionFilter, setProductionFilter] = useState("All");
  const [fertilityFilter, setFertilityFilter] = useState("All");
  const [ownerFilter, setOwnerFilter] = useState("All");

  const { latium, albion } = useMemo(() => {
    const lat = session.islands.filter((island) => island.region === "Latium");
    const alb = session.islands.filter((island) => island.region === "Albion");
    return { latium: lat, albion: alb };
  }, [session.islands]);

  const assignmentsByIsland = useMemo(() => {
    const map = new Map<string, SupplyChainAssignment[]>();
    for (const assignment of session.assignments) {
      const list = map.get(assignment.islandId);
      if (list) {
        list.push(assignment);
      } else {
        map.set(assignment.islandId, [assignment]);
      }
    }
    return map;
  }, [session.assignments]);

  const playersById = useMemo(() => new Map(session.players.map((player) => [player.id, player])), [session.players]);
  const playerOrderById = useMemo(() => new Map(session.players.map((player, index) => [player.id, index])), [session.players]);

  const productionOptions = useMemo(() => {
    const goods = new Set<string>();
    for (const assignment of session.assignments) {
      const chain = CHAIN_BY_ID.get(assignment.chainId);
      if (chain) {
        goods.add(getAssignmentPrimaryOutputGood(chain, assignment));
      }
    }
    return [...goods].sort((a, b) => a.localeCompare(b));
  }, [session.assignments]);

  const productionSelectOptions = useMemo<SelectPopoverOption[]>(
    () => [{ value: "All", label: "All" }, ...productionOptions.map((good) => ({ value: good, label: good }))],
    [productionOptions],
  );

  const fertilityOptions = useMemo(() => {
    const selectedIdsByRegion = new Map<Region, Set<string>>([
      ["Latium", new Set<string>()],
      ["Albion", new Set<string>()],
    ]);
    for (const island of session.islands) {
      const selectedIds = selectedIdsByRegion.get(island.region);
      for (const fertilityId of island.fertilities) {
        selectedIds?.add(fertilityId);
      }
    }
    return (["Latium", "Albion"] as const).flatMap((region) =>
      FERTILITIES_BY_REGION[region]
        .filter((entry) => selectedIdsByRegion.get(region)?.has(entry.id))
        .map((entry) => ({ ...entry, region })),
    );
  }, [session.islands]);

  const fertilitySelectOptions = useMemo<SelectPopoverOption[]>(
    () => [
      { value: "All", label: "All" },
      ...fertilityOptions.map((entry) => ({
        value: `${entry.region}:${entry.id}`,
        label: entry.label,
        group: entry.region,
      })),
    ],
    [fertilityOptions],
  );

  const ownerSelectOptions = useMemo<SelectPopoverOption[]>(
    () => [
      { value: "All", label: "All" },
      { value: "Unowned", label: "Unowned" },
      ...session.players.map((player) => ({ value: player.id, label: player.name })),
    ],
    [session.players],
  );

  const islandMatchesFilters = useCallback(
    (island: Island) => {
      if (ownerFilter === "Unowned" && island.ownerId) {
        return false;
      }

      if (ownerFilter !== "All" && ownerFilter !== "Unowned" && island.ownerId !== ownerFilter) {
        return false;
      }

      if (fertilityFilter !== "All") {
        const [region, fertilityId] = fertilityFilter.split(":");
        if (island.region !== region || !island.fertilities.includes(fertilityId)) {
          return false;
        }
      }

      if (productionFilter !== "All") {
        const assignments = assignmentsByIsland.get(island.id) ?? [];
        const hasProduction = assignments.some((assignment) => {
          const chain = CHAIN_BY_ID.get(assignment.chainId);
          return chain ? getAssignmentPrimaryOutputGood(chain, assignment) === productionFilter : false;
        });
        if (!hasProduction) {
          return false;
        }
      }

      return true;
    },
    [assignmentsByIsland, fertilityFilter, ownerFilter, productionFilter],
  );

  const filteredLatium = useMemo(
    () => sortIslandsByOwnerThenName(latium.filter(islandMatchesFilters), playersById, playerOrderById),
    [latium, islandMatchesFilters, playerOrderById, playersById],
  );
  const filteredAlbion = useMemo(
    () => sortIslandsByOwnerThenName(albion.filter(islandMatchesFilters), playersById, playerOrderById),
    [albion, islandMatchesFilters, playerOrderById, playersById],
  );

  useEffect(() => {
    if (!selectedIslandId || !scrollRootRef.current) {
      return;
    }
    const row = scrollRootRef.current.querySelector<HTMLElement>(`[data-island-row="${CSS.escape(selectedIslandId)}"]`);
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedIslandId, editingIslandId]);

  useEffect(() => {
    if (selectedIslandId) {
      return;
    }
    const group = mapViewRegion === "Latium" ? latiumGroupRef.current : albionGroupRef.current;
    if (typeof group?.scrollIntoView === "function") {
      group.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [mapViewRegion, selectedIslandId]);

  const total = latium.length + albion.length;

  if (total === 0) {
    return (
      <section className="panel-card island-list-card island-list-card--empty">
        <h3>All islands</h3>
        <p className="muted">No islands yet. Use &quot;Add island&quot; on the map for the active region.</p>
      </section>
    );
  }

  return (
    <section className="panel-card island-list-card">
      <h3>All islands</h3>

      <div className="island-index__filters">
        <SelectPopover label="Production" value={productionFilter} options={productionSelectOptions} onChange={setProductionFilter} />
        <SelectPopover label="Fertility" value={fertilityFilter} options={fertilitySelectOptions} onChange={setFertilityFilter} />
        <SelectPopover label="Owner" value={ownerFilter} options={ownerSelectOptions} onChange={setOwnerFilter} />
      </div>

      <div ref={scrollRootRef} className="island-index-wrapper">
        {latium.length > 0 ? (
          <div ref={latiumGroupRef} className="island-index__group">
            <div className="island-index__group-header">
              <h4 className="island-index__subtitle">Latium</h4>
              <button
                type="button"
                className="island-index__collapse"
                onClick={() => setCollapsedRegions((current) => ({ ...current, Latium: !current.Latium }))}
                aria-label={collapsedRegions.Latium ? "Expand Latium islands" : "Collapse Latium islands"}
              >
                <RegionCollapseCaret collapsed={collapsedRegions.Latium} />
              </button>
            </div>
            {!collapsedRegions.Latium ? (
              <IslandRows
                islands={filteredLatium}
                region="Latium"
                ariaLabel="Latium islands"
                selectedIslandId={selectedIslandId}
                editingIslandId={editingIslandId}
                assignmentsByIsland={assignmentsByIsland}
                playersById={playersById}
                onIslandRowActivate={(island) => selectIslandToggleEditor(island.id)}
              />
            ) : null}
          </div>
        ) : null}

        {latium.length > 0 && albion.length > 0 ? <div className="island-index__rule" role="separator" aria-hidden="true" /> : null}

        {albion.length > 0 ? (
          <div ref={albionGroupRef} className="island-index__group">
            <div className="island-index__group-header">
              <h4 className="island-index__subtitle">Albion</h4>
              <button
                type="button"
                className="island-index__collapse"
                onClick={() => setCollapsedRegions((current) => ({ ...current, Albion: !current.Albion }))}
                aria-label={collapsedRegions.Albion ? "Expand Albion islands" : "Collapse Albion islands"}
              >
                <RegionCollapseCaret collapsed={collapsedRegions.Albion} />
              </button>
            </div>
            {!collapsedRegions.Albion ? (
              <IslandRows
                islands={filteredAlbion}
                region="Albion"
                ariaLabel="Albion islands"
                selectedIslandId={selectedIslandId}
                editingIslandId={editingIslandId}
                assignmentsByIsland={assignmentsByIsland}
                playersById={playersById}
                onIslandRowActivate={(island) => selectIslandToggleEditor(island.id)}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
