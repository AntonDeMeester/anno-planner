import { z } from 'zod'

import {
  routeLegSchema,
  routePickupSchema,
  type RouteCargoLine,
  type RouteLeg,
} from '../domain/model'

/** Old leg shape before cargo was modeled as paired lines only. */
const legacyRouteLegSchema = z.object({
  fromIslandId: z.string(),
  toIslandId: z.string(),
  pickups: z.array(routePickupSchema),
  dropoffs: z.array(z.object({ good: z.string().min(1) })),
})

/**
 * Normalize a persisted leg: current `cargoLines`, or migrate `pickups`+`dropoffs`
 * by pairing each pickup with a drop-off of the same good (one line = pick up + drop off together).
 */
export function migrateRouteLegFromUnknown(raw: unknown): RouteLeg | null {
  const novel = routeLegSchema.safeParse(raw)
  if (novel.success) {
    return novel.data
  }

  const old = legacyRouteLegSchema.safeParse(raw)
  if (!old.success) {
    return null
  }

  const bag = new Map<string, number>()
  for (const d of old.data.dropoffs) {
    bag.set(d.good, (bag.get(d.good) ?? 0) + 1)
  }

  const cargoLines: RouteCargoLine[] = []
  for (const pickup of old.data.pickups) {
    const n = bag.get(pickup.good) ?? 0
    if (n <= 0) {
      continue
    }
    bag.set(pickup.good, n - 1)
    cargoLines.push({ pickup })
  }

  const leg: RouteLeg = {
    fromIslandId: old.data.fromIslandId,
    toIslandId: old.data.toIslandId,
    cargoLines,
  }

  const check = routeLegSchema.safeParse(leg)
  return check.success ? check.data : null
}
