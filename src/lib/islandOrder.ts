import type { Island, PlannerSession, Region } from '../domain/model'

/**
 * Region blocks follow the Islands tab / map switcher (Latium, then Albion).
 * Within each region, islands are ordered A–Z by name (case- and accent-insensitive).
 */
const REGION_BLOCK_ORDER: Record<Region, number> = {
  Latium: 0,
  Albion: 1,
}

export function compareIslandsByRegionThenName(a: Island, b: Island): number {
  const regionDelta = REGION_BLOCK_ORDER[a.region] - REGION_BLOCK_ORDER[b.region]
  if (regionDelta !== 0) {
    return regionDelta
  }
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
}

export function sortIslandsByRegionThenName(islands: Island[]): Island[] {
  return [...islands].sort(compareIslandsByRegionThenName)
}

export function withSortedIslands(session: PlannerSession): PlannerSession {
  return { ...session, islands: sortIslandsByRegionThenName(session.islands) }
}
