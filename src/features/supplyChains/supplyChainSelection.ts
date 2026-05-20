import type { PopulationTier, Region, SupplyChain, SupplyChainAssignment } from '../../domain/model'
import { isProductAvailableInRegion } from '../../data/game/productAvailability'
import type { PlannerFilter } from '../../state/plannerReducer'
import type { ChainGraphEdge } from './chainGraphLayout'

export function filterSupplyChains(
  chains: SupplyChain[],
  region: Region | PlannerFilter,
  tier: PopulationTier | PlannerFilter,
): SupplyChain[] {
  return chains.filter((chain) => {
    const regionMatch = region === 'All' || chain.region === region
    const tierMatch = tier === 'All' || chain.tier === tier
    return regionMatch && tierMatch
  })
}

export function filterProducibleSupplyChains(chains: SupplyChain[], region: Region): SupplyChain[] {
  return chains.filter((chain) => {
    const outputGood = chain.steps[chain.steps.length - 1]?.outputGood ?? chain.name
    return isProductAvailableInRegion(outputGood, region)
  })
}

export function nextStepSelection(
  current: string[],
  stepId: string,
  checked: boolean,
): string[] {
  if (checked) {
    return current.includes(stepId) ? current : [...current, stepId]
  }
  return current.filter((id) => id !== stepId)
}

export function assignmentStepIds(
  mode: 'full' | 'partial',
  chain: SupplyChain,
  selected: string[],
): string[] {
  if (mode === 'full') {
    return chain.steps.map((step) => step.id)
  }
  const allowed = new Set(chain.steps.map((step) => step.id))
  return selected.filter((id) => allowed.has(id))
}

export function canApplyAssignment(mode: 'full' | 'partial', stepIds: string[]): boolean {
  return mode === 'full' || stepIds.length > 0
}

/**
 * All steps that feed into `targetStepId` along DAG edges (including the target),
 * used when the chain graph layout is available.
 */
export function backwardReachableStepIds(edges: ChainGraphEdge[], targetStepId: string): string[] {
  const rev = new Map<string, string[]>()
  for (const edge of edges) {
    const list = rev.get(edge.to) ?? []
    list.push(edge.from)
    rev.set(edge.to, list)
  }
  const seen = new Set<string>()
  const stack = [targetStepId]
  while (stack.length > 0) {
    const id = stack.pop()
    if (id === undefined || seen.has(id)) continue
    seen.add(id)
    for (const pred of rev.get(id) ?? []) {
      stack.push(pred)
    }
  }
  return [...seen]
}

/**
 * Step IDs to assign when producing through `clickedStepId`: upstream closure on the graph when
 * edges exist; otherwise the linear prefix of `chain.steps` through that step.
 */
export function stepIdsThroughChainStep(
  chain: SupplyChain,
  clickedStepId: string,
  graphEdges: ChainGraphEdge[] | null,
): string[] {
  if (graphEdges && graphEdges.length > 0) {
    return backwardReachableStepIds(graphEdges, clickedStepId)
  }
  const index = chain.steps.findIndex((step) => step.id === clickedStepId)
  if (index === -1) {
    return []
  }
  return chain.steps.slice(0, index + 1).map((step) => step.id)
}

export function assignmentModeForStepIds(chain: SupplyChain, stepIds: string[]): 'full' | 'partial' {
  if (stepIds.length !== chain.steps.length) {
    return 'partial'
  }
  const selected = new Set(stepIds)
  const allIncluded = chain.steps.every((step) => selected.has(step.id))
  return allIncluded ? 'full' : 'partial'
}

/** Primary trade/output good for UI: latest step in catalog order among assigned steps. */
export function getAssignmentPrimaryOutputGood(chain: SupplyChain, assignment: SupplyChainAssignment): string {
  const idToIndex = new Map(chain.steps.map((step, index) => [step.id, index]))
  let bestIdx = -1
  let bestGood = '—'
  for (const id of assignment.stepIds) {
    const idx = idToIndex.get(id)
    if (idx === undefined) continue
    if (idx > bestIdx) {
      bestIdx = idx
      bestGood = chain.steps[idx].outputGood
    }
  }
  return bestGood
}
