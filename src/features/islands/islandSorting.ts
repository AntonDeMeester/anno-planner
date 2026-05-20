import type { Island, Player } from "../../domain/model";

const UNKNOWN_OWNER_ORDER = Number.MAX_SAFE_INTEGER;

function ownerOrderIndex(island: Island, playersById: Map<string, Player>, playerOrderById: Map<string, number>): number {
  if (!island.ownerId || !playersById.has(island.ownerId)) {
    return UNKNOWN_OWNER_ORDER;
  }
  return playerOrderById.get(island.ownerId) ?? UNKNOWN_OWNER_ORDER;
}

export function sortIslandsByOwnerThenName(islands: Island[], players: Player[]): Island[] {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const playerOrderById = new Map(players.map((player, index) => [player.id, index]));

  return [...islands].sort((a, b) => {
    const ownerDelta = ownerOrderIndex(a, playersById, playerOrderById) - ownerOrderIndex(b, playersById, playerOrderById);
    if (ownerDelta !== 0) {
      return ownerDelta;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}
