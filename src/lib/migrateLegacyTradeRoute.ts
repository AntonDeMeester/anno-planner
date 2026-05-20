import { CHAIN_BY_ID_WITH_OVERRIDES } from '../data/supplyChains/plannerChains'
import type { LegacyTradeRoute, SupplyChainAssignment, TradeRoute } from '../domain/model'

/**
 * Converts deprecated single-leg assignment routes into multi-leg cargo routes.
 */
export function legacyTradeRouteToTradeRoute(
  legacy: LegacyTradeRoute,
  assignments: SupplyChainAssignment[],
): TradeRoute | null {
  const assignment = assignments.find((a) => a.id === legacy.assignmentId)
  if (!assignment) {
    return null
  }
  const chain = CHAIN_BY_ID_WITH_OVERRIDES.get(assignment.chainId)
  if (!chain) {
    return null
  }

  const pickups = []
  for (const stepId of legacy.stepIds) {
    if (!assignment.stepIds.includes(stepId)) {
      continue
    }
    const step = chain.steps.find((s) => s.id === stepId)
    if (!step) {
      continue
    }
    pickups.push({
      good: step.outputGood,
      source: 'assignment' as const,
      assignmentId: assignment.id,
      stepId: step.id,
    })
  }

  if (pickups.length === 0) {
    return null
  }

  return {
    id: legacy.id,
    name: legacy.name,
    legs: [
      {
        fromIslandId: legacy.fromIslandId,
        toIslandId: legacy.toIslandId,
        cargoLines: pickups.map((pickup) => ({ pickup })),
      },
    ],
  }
}
