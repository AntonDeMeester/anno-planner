import { useMemo } from "react";

import { usePlannerSession, usePlannerUi } from "../../state";

import { IslandEditor } from "./IslandEditor";
import { IslandList } from "./IslandList";

export function IslandsTab() {
  const session = usePlannerSession();
  const { editingIslandId } = usePlannerUi();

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
