import type { Player } from "../../domain/model";
import type { SelectPopoverOption } from "../../ui/SelectPopover";

export const UNOWNED_OWNER_LABEL = "Unowned";
export const UNOWNED_OWNER_FILTER_VALUE = "Unowned";

const UNOWNED_OWNER_COLOR = "rgba(150, 158, 170, 0.9)";

function playerOptionContent(label: string, color: string) {
  return (
    <span className="select-popover__player-option">
      <span className="select-popover__player-color" data-testid="player-option-color" style={{ backgroundColor: color }} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function playerOption(player: Player): SelectPopoverOption {
  return {
    value: player.id,
    label: player.name,
    content: playerOptionContent(player.name, player.color),
  };
}

export function unownedOwnerOption(value: string): SelectPopoverOption {
  return {
    value,
    label: UNOWNED_OWNER_LABEL,
    content: playerOptionContent(UNOWNED_OWNER_LABEL, UNOWNED_OWNER_COLOR),
  };
}

export function playerOwnerOptions(players: Player[], unownedValue: string): SelectPopoverOption[] {
  return [...players.map(playerOption), unownedOwnerOption(unownedValue)];
}
