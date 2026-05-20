#!/usr/bin/env bash
# Opt-in download of third-party game art into public/game-assets/.
# Do NOT run from CI, production deploys, or automated hooks.
#
# Usage:
#   export ALLOW_REMOTE_GAME_DATA_SYNC=1
#   bash scripts/download-icons.sh
#
# Or use the combined sync entrypoint:
#   export ALLOW_REMOTE_GAME_DATA_SYNC=1
#   bash scripts/sync-game-data.sh

set -euo pipefail

if [[ "${ALLOW_REMOTE_GAME_DATA_SYNC:-}" != "1" ]]; then
  echo "Refusing to download: set ALLOW_REMOTE_GAME_DATA_SYNC=1 (see header in this script)." >&2
  exit 1
fi

DEST_DIR="$(cd "$(dirname "$0")/.." && pwd)/public/game-assets"

echo "==> Downloading game asset icons into ${DEST_DIR}"

# ── UI icons from anno-mods/anno-117-calculator ──

UI_BASE="https://raw.githubusercontent.com/anno-mods/anno-117-calculator/main/icons"
UI_DIR="${DEST_DIR}/icons"
mkdir -p "${UI_DIR}"

UI_FILES=(
  icon_2d_cart_loading_0.webp
  icon_2d_cart_unloading_0.webp
  icon_2d_consumption_productivity_0.webp
  icon_2d_festival_0.webp
  icon_2d_filter_goods_consumption_0.webp
  icon_2d_generic_good_exchange_0.webp
  icon_2d_item_scope_global_islands_0.webp
  icon_2d_main_construction_0.webp
  icon_2d_production_modifier_buff_0.webp
  icon_2d_productivity_0.webp
  icon_2d_religion_belief_0.webp
  icon_2d_reward_buff_0.webp
  icon_2d_total_amount_0.webp
  icon_3d_charcoal_goods_0.webp
  icon_3d_construction_main_group_construction_0.webp
  icon_3d_game_logo_0.webp
  icon_3d_population.webp
  icon_community_lodge_2d_0.webp
  icon_extra_goods.webp
  icon_generic_goods_0.webp
  icon_house_white.png
  icon_lock.png
  icon_marketplace_2d_light.png
  icon_not_obtaining.png
  icon_residence.png
  icon_residence_with_architecture.webp
  icon_resolve_time_0.webp
  icon_resource_population.png
  icon_resource_population_with_architecture.webp
  icon_ship_0.webp
  icon_ship_loading.webp
  icon_ship_unloading.webp
  icon_storage_capacity_0.webp
  icon_trade_routes_0.webp
  icon_unlock.png
  icon_upgrade_roman_0.webp
  logo-calculator-duxvitae_192x192.png
  logo-calculator-duxvitae_64x64.png
)

echo "  Downloading ${#UI_FILES[@]} UI icons..."
for f in "${UI_FILES[@]}"; do
  curl -sfL "${UI_BASE}/${f}" -o "${UI_DIR}/${f}"
done
echo "  ✓ UI icons"

# ── Product/good icons from agentquackyt/Anno117Calculator ──

GOODS_BASE="https://raw.githubusercontent.com/agentquackyt/Anno117Calculator/main/docs/assets/icons"
GOODS_DIR="${DEST_DIR}/goods"
mkdir -p "${GOODS_DIR}"

GOODS=(
  amphorae armour barley beer bird_tongues bird_tongues_in_aspic
  bread bronze brooches caviar celtic_green charcoal chariots
  chassis cheese clan_shields clay cloaks cloth cockles
  concrete copper_ore cushions drinking_horns dye_plants eels
  fine_glass flax flour fur_hats garum glass gold gold_ore
  granite granite_block grapes handmirrors head_piece hemp
  herbs honeycombs horses iron iron_ore lard lavender
  leather limestone loungers mackerel malt marble
  mineral_dye minerals mosaics mud murex_snails necklaces
  oats ochs olive_oil olives ornate_wood oysters
  oysters_with_caviar pigments pigs pileus ponies porridge
  raw_marble reed_shoes reeds resin roast_beef rope sails
  salt saltwash saltwort sandals sandarac_wood sardines
  sausages seashells sheep silica silver silver_ore
  small_birds soap standing_lyres string sturgeon tiles
  timber tin_ore togas torcs trousers tunics tyrian_purple
  uncut_marble "wattle_&_daub" weapons wheat wigs wine wood
  writing_tablets
)

echo "  Downloading ${#GOODS[@]} good icons..."
for g in "${GOODS[@]}"; do
  curl -sfL "${GOODS_BASE}/${g}.png" -o "${GOODS_DIR}/${g}.png"
done
echo "  ✓ Good icons"

# ── Region icons ──

REGION_DIR="${DEST_DIR}/regions"
mkdir -p "${REGION_DIR}"

echo "  Downloading region icons..."
curl -sfL "${GOODS_BASE}/latium.webp" -o "${REGION_DIR}/latium.webp"
curl -sfL "${GOODS_BASE}/albion.webp" -o "${REGION_DIR}/albion.webp"
echo "  ✓ Region icons"

# ── Population tier icons ──

TIER_DIR="${DEST_DIR}/tiers"
mkdir -p "${TIER_DIR}"

TIERS=(libertus plebeian equites patrician nobles wader smith mercators alderman)

echo "  Downloading ${#TIERS[@]} tier icons..."
for t in "${TIERS[@]}"; do
  curl -sfL "${GOODS_BASE}/${t}.png" -o "${TIER_DIR}/${t}.png"
done
echo "  ✓ Tier icons"

TOTAL=$(find "${DEST_DIR}" -type f | wc -l | tr -d ' ')
echo ""
echo "Done! ${TOTAL} files in ${DEST_DIR}"
