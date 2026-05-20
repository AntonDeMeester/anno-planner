#!/usr/bin/env bash
# Opt-in sync: downloads public game asset packs and regenerates committed data files
# from the upstream Anno 117 calculator. Requires network access.
#
# Usage (from repo root):
#   export ALLOW_REMOTE_GAME_DATA_SYNC=1
#   bash scripts/sync-game-data.sh
#
# Steps:
#   1. scripts/download-icons.sh  → public/game-assets/{goods,icons,regions,tiers}
#   2. scripts/extract-chains.mjs → src/data/supplyChains/chains.json, src/data/game/gameData.json
#
# Do NOT invoke from CI, Docker builds, deploy hooks, or app startup.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ "${ALLOW_REMOTE_GAME_DATA_SYNC:-}" != "1" ]]; then
  echo "Refusing to run remote game-data sync (nothing was downloaded or written)." >&2
  echo "This script fetches third-party URLs and overwrites tracked files under" >&2
  echo "  public/game-assets/  and  src/data/supplyChains/  and  src/data/game/" >&2
  echo "" >&2
  echo "To proceed intentionally, run:" >&2
  echo "  export ALLOW_REMOTE_GAME_DATA_SYNC=1" >&2
  echo "  bash scripts/sync-game-data.sh" >&2
  exit 1
fi

echo "==> Sync game assets (icons, goods, regions, tiers)"
bash "${ROOT}/scripts/download-icons.sh"

echo ""
echo "==> Regenerate chains.json + game/gameData.json from calculator params"
node "${ROOT}/scripts/extract-chains.mjs"

echo ""
echo "Done. Review diffs, then commit. Fertility tiles use src/data/fertilities/fertilities.json (edit manually if needed)."
