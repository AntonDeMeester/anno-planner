import { useState } from "react";

import { usePlannerActions, usePlannerSession } from "../../state";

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
      <p className="muted">Manage available owners here. Islands can then assign one of these players as owner.</p>

      <ul className="players-tab__list" aria-label="Players">
        {session.players.map((player) => {
          const isEditing = effectiveEditingPlayerId === player.id;
          return (
            <li key={player.id} className="players-tab__item">
              <label className="players-tab__swatch-control">
                <span className="sr-only">{`Color for ${player.name}`}</span>
                <input
                  type="color"
                  value={player.color}
                  onChange={(event) => updatePlayer(player.id, { color: event.target.value })}
                />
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
                className="players-tab__icon-btn"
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
              <button type="button" className="players-tab__remove" onClick={() => removePlayer(player.id)} aria-label={`Remove ${player.name}`}>
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="players-tab__btn players-tab__add-row"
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

function EditIcon() {
  return (
    <svg className="players-tab__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3 11.7 3.6 9l6.9-6.9 2.4 2.4L6 11.4l-3 .3Z" />
      <path d="M2.5 13.2h10.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="players-tab__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="m3.2 8.4 2.8 2.8 6.8-6.8" />
    </svg>
  );
}
