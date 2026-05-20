import { FERTILITIES_BY_REGION } from '../data/fertilities/catalog'
import type { Island, PlannerSession, SupplyChain, TradeRoute } from './model'
import { MAX_DISTINCT_ROUTE_GOODS } from './model'

type ValidationResult = { ok: true } | { ok: false; error: string }

export type TradeRouteValidationDeps = {
  chainById: Map<string, SupplyChain>
}

function islandById(islands: Island[], id: string): Island | undefined {
  return islands.find((i) => i.id === id)
}

function fertilityAllowsGood(island: Island, good: string): boolean {
  const catalog = FERTILITIES_BY_REGION[island.region]
  for (const fid of island.fertilities) {
    const entry = catalog.find((f) => f.id === fid)
    if (entry?.label === good) {
      return true
    }
  }
  return false
}

/**
 * Validates a trade route against islands, assignments, and chain metadata.
 * Each cargo line picks up at the leg origin and drops the same good at the leg destination.
 */
export function validateTradeRoute(
  route: TradeRoute,
  session: Pick<PlannerSession, 'islands' | 'assignments'>,
  deps: TradeRouteValidationDeps,
): ValidationResult {
  const { islands, assignments } = session
  const { chainById } = deps

  if (route.legs.length === 0) {
    return { ok: false, error: 'A route needs at least one leg.' }
  }

  let totalLines = 0
  const pickupCounts = new Map<string, number>()

  for (const leg of route.legs) {
    const from = islandById(islands, leg.fromIslandId)
    const to = islandById(islands, leg.toIslandId)
    if (!from) {
      return { ok: false, error: `Unknown origin island for a leg.` }
    }
    if (!to) {
      return { ok: false, error: `Unknown destination island for a leg.` }
    }
    if (leg.fromIslandId === leg.toIslandId) {
      return { ok: false, error: 'Each leg must connect two different islands.' }
    }

    for (const line of leg.cargoLines) {
      const pickup = line.pickup
      totalLines += 1
      pickupCounts.set(pickup.good, (pickupCounts.get(pickup.good) ?? 0) + 1)

      if (pickup.source === 'fertility') {
        if (!fertilityAllowsGood(from, pickup.good)) {
          return {
            ok: false,
            error: `Pickup “${pickup.good}” at ${from.name} is not allowed — add it as a fertility or produce it there.`,
          }
        }
      } else {
        const assignment = assignments.find((a) => a.id === pickup.assignmentId)
        if (!assignment || assignment.islandId !== leg.fromIslandId) {
          return {
            ok: false,
            error: `Pickup references an assignment that does not apply to this island.`,
          }
        }
        if (!assignment.stepIds.includes(pickup.stepId)) {
          return {
            ok: false,
            error: `Step is not included in the assignment for this pickup.`,
          }
        }
        const chain = chainById.get(assignment.chainId)
        if (!chain) {
          return { ok: false, error: `Unknown supply chain for assignment.` }
        }
        const step = chain.steps.find((s) => s.id === pickup.stepId)
        if (!step || step.outputGood !== pickup.good) {
          return {
            ok: false,
            error: `Cargo must match the assignment step output good.`,
          }
        }
      }
    }
  }

  if (totalLines === 0) {
    return {
      ok: false,
      error: 'Add at least one cargo line (pick up and drop off together on each leg).',
    }
  }

  const distinctPickupGoods = pickupCounts.size
  if (distinctPickupGoods > MAX_DISTINCT_ROUTE_GOODS) {
    return {
      ok: false,
      error: `A route can include at most ${MAX_DISTINCT_ROUTE_GOODS} distinct goods (counting pickups).`,
    }
  }

  return { ok: true }
}
