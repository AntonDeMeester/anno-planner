import { useState } from "react";

import { usePlannerActions, usePlannerSession } from "../../state";
import { CheckIcon, EditIcon } from "../../ui/icons";

import "./playersTab.css";

export function PlayersTab() {
  const session = usePlannerSession();
  const { addPlayer, updatePlayer, removePlayer } = usePlannerActions();
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [draftPlayerName, setDraftPlayerName] = useState("");
  const [editNewestPlayer, setEditNewestPlayer] = useState(false);
  const newestPlayerId = session.players.at(-1)?.id ?? null;
  const effectiveEditingPlayerId = editingPlayerId ?? (editNewestPlayer ? newestPlayerId : null);

  return (
    <section className="panel-card players-tab">
      <h3>Players</h3>

      <ul className="players-tab__list" aria-label="Players">
        {session.players.map((player) => {
          const isEditing = effectiveEditingPlayerId === player.id;
          return (
            <li key={player.id} className="panel-row panel-row--card players-tab__item">
              <label className="players-tab__swatch-control">
                <span className="sr-only">{`Color for ${player.name}`}</span>
                <input type="color" value={player.color} onChange={(event) => updatePlayer(player.id, { color: event.target.value })} />
                <span className="players-tab__swatch" style={{ backgroundColor: player.color }} aria-hidden="true" />
              </label>
              <input
                className="players-tab__name-input"
                type="text"
                aria-label={`Player name for ${player.name}`}
                value={isEditing ? draftPlayerName : player.name}
                readOnly={!isEditing}
                onChange={(event) => setDraftPlayerName(event.target.value)}
              />
              <button
                type="button"
                className="ui-btn ui-btn--icon players-tab__icon-btn"
                aria-label={isEditing ? `Save ${player.name}` : `Edit ${player.name}`}
                onClick={() => {
                  if (isEditing) {
                    updatePlayer(player.id, { name: draftPlayerName.trim() || player.name });
                    setEditingPlayerId(null);
                    setEditNewestPlayer(false);
                    setDraftPlayerName("");
                  } else {
                    setEditingPlayerId(player.id);
                    setEditNewestPlayer(false);
                    setDraftPlayerName(player.name);
                  }
                }}
              >
                {isEditing ? <CheckIcon /> : <EditIcon />}
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--danger players-tab__remove"
                onClick={() => removePlayer(player.id)}
                aria-label={`Remove ${player.name}`}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="ui-btn ui-btn--primary players-tab__btn players-tab__add-row"
        onClick={() => {
          addPlayer("New player", "#c9a227");
          setEditingPlayerId(null);
          setEditNewestPlayer(true);
          setDraftPlayerName("New player");
        }}
      >
        Add player
      </button>
    </section>
  );
}
