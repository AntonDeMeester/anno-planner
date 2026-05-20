import type { Island, Player, Region } from "../../domain/model";
import type { SelectPopoverOption } from "../../ui/SelectPopover";
import { sortIslandsByOwnerThenName } from "./islandSorting";

export const UNKNOWN_ISLAND_OPTION_VALUE = "__unknown-island__";
export const UNKNOWN_ISLAND_LABEL = "Unknown island";

const REGION_DISPLAY_ORDER: Region[] = ["Latium", "Albion"];
const UNKNOWN_OWNER_COLOR = "rgba(150, 158, 170, 0.9)";

function islandOptionContent(label: string, ownerColor: string) {
  return (
    <span className="trade-routes-tab__island-option">
      <span className="trade-routes-tab__island-owner-dot" data-testid="route-island-owner-dot" style={{ backgroundColor: ownerColor }} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function islandOption(island: Island, playersById: Map<string, Player>): SelectPopoverOption {
  const owner = island.ownerId ? playersById.get(island.ownerId) : undefined;
  return {
    value: island.id,
    label: island.name,
    group: island.region,
    content: islandOptionContent(island.name, owner?.color ?? UNKNOWN_OWNER_COLOR),
  };
}

export function unknownIslandOption(): SelectPopoverOption {
  return {
    value: UNKNOWN_ISLAND_OPTION_VALUE,
    label: UNKNOWN_ISLAND_LABEL,
    group: "Unknown",
    content: islandOptionContent(UNKNOWN_ISLAND_LABEL, UNKNOWN_OWNER_COLOR),
  };
}

export function sortedIslandOptions(islands: Island[], players: Player[]): SelectPopoverOption[] {
  const playersById = new Map(players.map((player) => [player.id, player]));
  return REGION_DISPLAY_ORDER.flatMap((region) =>
    sortIslandsByOwnerThenName(
      islands.filter((island) => island.region === region),
      players,
    ).map((island) => islandOption(island, playersById)),
  );
}
