import type { PlannerSession, Region } from "../../domain/model";

import { publicAssetUrl } from "../../lib/publicAssetUrl";
import rawFertilities from "./fertilities.json";

/** Bump when `fertilities.json` or parsing rules change. */
export const FERTILITY_CATALOG_VERSION = 3 as const;

type RawFertilityRow = {
  guid: number;
  label: string;
  icon: string;
};

type RawFertilitiesFile = {
  version: number;
  regions: {
    Latium: RawFertilityRow[];
    Albion: RawFertilityRow[];
  };
};

export function fertilityIdFromGuid(guid: number): string {
  return `product-${guid}`;
}

export type FertilityEntry = {
  id: string;
  guid: number;
  label: string;
  iconUrl: string;
};

function buildCatalog(data: RawFertilitiesFile): Record<Region, FertilityEntry[]> {
  return {
    Latium: (data.regions.Latium ?? []).map((row) => ({
      id: fertilityIdFromGuid(row.guid),
      guid: row.guid,
      label: row.label,
      iconUrl: publicAssetUrl(row.icon),
    })),
    Albion: (data.regions.Albion ?? []).map((row) => ({
      id: fertilityIdFromGuid(row.guid),
      guid: row.guid,
      label: row.label,
      iconUrl: publicAssetUrl(row.icon),
    })),
  };
}

export const FERTILITIES_BY_REGION: Record<Region, FertilityEntry[]> = buildCatalog(rawFertilities as RawFertilitiesFile);

const displayOrderIndexByRegion: Record<Region, Map<string, number>> = {
  Latium: new Map(FERTILITIES_BY_REGION.Latium.map((entry, index) => [entry.id, index])),
  Albion: new Map(FERTILITIES_BY_REGION.Albion.map((entry, index) => [entry.id, index])),
};

/** Stable display order: matches `fertilities.json` list order. Unknown ids sort last. */
export function sortFertilityIdsForDisplay(region: Region, fertilityIds: string[]): string[] {
  const order = displayOrderIndexByRegion[region];
  return [...fertilityIds].sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9));
}

/** Maps pre–catalog-v3 slugs to `product-{guid}` ids. */
const LEGACY_FERTILITY_IDS: Record<string, string> = {
  "lt-grapes": fertilityIdFromGuid(2070),
  "lt-olives": fertilityIdFromGuid(2072),
  "lt-marble": fertilityIdFromGuid(2179),
  "lt-clay": fertilityIdFromGuid(2086),
  "lt-iron": fertilityIdFromGuid(2080),
  "lt-stone": fertilityIdFromGuid(2078),
  "ab-iron": fertilityIdFromGuid(2080),
  "ab-flax": fertilityIdFromGuid(2063),
  "ab-fish": fertilityIdFromGuid(2097),
};

export function migrateLegacyFertilityIds(fertilityIds: string[]): string[] {
  return fertilityIds.map((id) => LEGACY_FERTILITY_IDS[id] ?? id);
}

export function normalizeIslandFertilityIds(fertilityIds: string[], region: Region): string[] {
  const cleaned = sanitizeFertilityIdsForRegion(migrateLegacyFertilityIds(fertilityIds), region);
  return sortFertilityIdsForDisplay(region, cleaned);
}

export function validFertilityIdSet(region: Region): Set<string> {
  return new Set(FERTILITIES_BY_REGION[region].map((entry) => entry.id));
}

export function sanitizeFertilityIdsForRegion(fertilityIds: string[], region: Region): string[] {
  const valid = validFertilityIdSet(region);
  return fertilityIds.filter((id) => valid.has(id));
}

export function sanitizeSessionFertilities(session: PlannerSession): PlannerSession {
  return {
    ...session,
    islands: session.islands.map((island) => ({
      ...island,
      fertilities: normalizeIslandFertilityIds(island.fertilities, island.region),
    })),
  };
}

export function fertilityLabel(region: Region, id: string): string {
  return FERTILITIES_BY_REGION[region].find((entry) => entry.id === id)?.label ?? id;
}

/** Find fertility id by product label for a region (case-insensitive). */
export function fertilityIdByLabel(region: Region, label: string): string | null {
  const target = label.trim().toLowerCase();
  const entry = FERTILITIES_BY_REGION[region].find((candidate) => candidate.label.trim().toLowerCase() === target);
  return entry?.id ?? null;
}

/** Stable hue for fertility tiles from fertility id (includes `product-{guid}`). */
export function fertilityChipHue(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 11)) % 360;
  }
  return hash;
}
