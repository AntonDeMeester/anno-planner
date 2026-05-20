import { useMemo } from "react";

import { usePlannerFacade } from "../../state";

import { IslandEditor } from "./IslandEditor";
import { IslandList } from "./IslandList";

export function IslandsTab() {
  const { session, editingIslandId } = usePlannerFacade();

  const editingIsland = useMemo(() => {
    if (!editingIslandId) {
      return null;
    }
    return session.islands.find((island) => island.id === editingIslandId) ?? null;
  }, [editingIslandId, session.islands]);

  return (
    <div className="islands-tab">{editingIsland ? <IslandEditor key={editingIsland.id} island={editingIsland} /> : <IslandList />}</div>
  );
}
