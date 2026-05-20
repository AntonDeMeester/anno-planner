import { usePlannerActions, usePlannerSession } from "../../state";
import { PlusIcon, TrashIcon } from "../../ui/icons";

import "./playersTab.css";

export function PlayersTab() {
  const session = usePlannerSession();
  const { addPlayer, updatePlayer, removePlayer } = usePlannerActions();

  return (
    <section className="panel-card players-tab">
      <div className="panel-section-header players-tab__header">
        <h3 className="panel-section-header__title">Players</h3>
        <div className="panel-section-actions">
          <button
            type="button"
            className="ui-btn ui-btn--icon ui-btn--primary players-tab__add"
            onClick={() => addPlayer("New player", "#c9a227")}
            aria-label="Add player"
            title="Add player"
          >
            <PlusIcon />
          </button>
        </div>
      </div>

      <ul className="players-tab__list" aria-label="Players">
        {session.players.map((player) => {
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
                value={player.name}
                onChange={(event) => updatePlayer(player.id, { name: event.target.value })}
              />
              <button
                type="button"
                className="ui-btn ui-btn--icon ui-btn--danger players-tab__remove"
                onClick={() => removePlayer(player.id)}
                aria-label={`Remove ${player.name}`}
                title={`Remove ${player.name}`}
              >
                <TrashIcon />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
