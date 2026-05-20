# AGENTS.md — Anno 117 Planner

Short guide for humans and coding agents working in this repository.

## What this is

A **frontend-only** SPA to plan Anno 117 sessions: islands (**two** interim regional map sheets — Latium and Albion — with upload + markers), supply-chain assignment, constrained trade routes, and planning insights. **No backend** — state lives in the browser (local persistence is implemented incrementally per OpenSpec tasks). Persisted session schema is **version 2** (`mapImageByRegion`); older v1 `mapImageUrl` payloads are migrated on load.

## Tech stack

- **React 19** + **TypeScript** + **Vite**
- **State:** `React.Context` + `useReducer` — reducer logic in `src/state/plannerReducer.ts`; **`src/state/index.ts` exports planner hooks only** (`usePlannerFacade`, etc.). Import **`PlannerProvider`** from `src/state/PlannerProvider.tsx` for the app root (not from `state/index.ts`).
- **Validation / import:** **Zod** (`src/domain/model.ts`, `src/lib/sessionIO.ts`)
- **Not used:** Zustand (or similar global client stores)

## Layout / code map

| Area                                                                                    | Path                                                                        |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| App shell (map-first + rail)                                                            | `src/shell/PlannerShell.tsx`, `plannerShell.css`                            |
| Map (interim)                                                                           | `src/features/map/MapBoard.tsx`                                             |
| Islands / supply UI                                                                     | `src/features/islands/`, `src/features/supplyChains/`                       |
| Domain + session schema                                                                 | `src/domain/`                                                               |
| Static chain data (replace when canonical sources exist)                                | `src/data/supplyChains/chains.ts`                                           |
| Regional fertility catalog (GUID, label, icon URL per region; curated)                  | `src/data/fertilities/fertilities.json` + `src/data/fertilities/catalog.ts` |
| Full calculator dump (static reference; not imported by the app bundle for fertilities) | `src/data/game/gameData.json`                                               |
| Interim vs seed map note                                                                | `src/domain/sessionMapBoundary.ts`                                          |

## Remote game data & assets (important)

Scripts under **`scripts/`** can **download from the public internet** and **overwrite committed files**. They are **maintainer-only**, **opt-in**, and **must not** run in production, CI, Docker builds, deploy hooks, or app startup.

| Script                       | Purpose                                                                                 |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `scripts/sync-game-data.sh`  | Runs asset download + chain/game JSON regeneration (use this as the single entrypoint). |
| `scripts/download-icons.sh`  | Downloads UI + goods + region + tier images into `public/game-assets/`.                 |
| `scripts/extract-chains.mjs` | Fetches calculator `params.js`, writes `chains.ts` and `src/data/game/gameData.json`.   |

**Required environment variable** (all of the above refuse without it):

```bash
export ALLOW_REMOTE_GAME_DATA_SYNC=1
bash scripts/sync-game-data.sh
# or: pnpm run data:sync   (same script; still requires the env var)
```

**Agents:** do **not** run these commands unless the user **explicitly** asked to refresh upstream data in this session. Do **not** wire them into automation that could affect “production” or shared environments. See also `.cursor/rules/remote-game-data-sync.mdc`.

The fertility catalog references **`/game-assets/goods/beavers.png`** for Albion; that file may be missing from the upstream icon pack—add it locally under `public/game-assets/goods/` if the UI should show it.

## Local commands

```bash
pnpm dev      # Vite — usually http://localhost:5173/
pnpm test:run
pnpm lint
pnpm build

# Optional: refresh chains + gameData + public assets (requires ALLOW_REMOTE_GAME_DATA_SYNC=1)
# export ALLOW_REMOTE_GAME_DATA_SYNC=1 && pnpm run data:sync
```

## UI direction

**Inspired** by the in-game trade-route feel, not a pixel-perfect clone. Keep **domain and reducer logic separate** from layout so panels and map framing can change without rewriting rules.

### UI consistency rules

- Prefer shared UI primitives over feature-local styling: use `src/ui/panel.css` tokens/classes for buttons (`ui-btn`, variants), panel rows, helper text, and empty states.
- Use `src/ui/icons.tsx` for UI/action icons (`BackIcon`, `CloseIcon`, `CheckIcon`, `ChevronDownIcon`, `EditIcon`, `TrashIcon`). Keep game/domain imagery separate.
- Use `GoodsIcon` for goods and `FertilityIcon` for fertility assets so image fallback behavior stays consistent.
- Use `SelectPopover` for simple single-select fields. For custom anchored pickers/popovers, use `useAnchoredPopover` rather than duplicating positioning, outside-click, resize/scroll, and Escape handling.
- Default to text labels for primary and destructive actions. Use icon-only actions only for compact rows, and always provide a precise `aria-label`.
- When adding list rows or empty/helper messages, reuse the shared `panel-row`, `panel-empty`, and `panel-help` patterns unless the map surface needs a deliberately distinct treatment.

If you rename this file: some tools expect **`AGENTS.md`** (plural) at the repo root; keep that name for discoverability.
