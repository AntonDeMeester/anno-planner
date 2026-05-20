import { fertilityIdByLabel } from '../../data/fertilities/catalog'
import type { Region, SupplyChain } from '../../domain/model'

/**
 * Returns step ids whose output requires a fertility that's missing on the selected island.
 * If a step output has no matching fertility entry for the region, it's treated as non-fertility.
 */
export function missingFertilityStepIds(
  chain: SupplyChain,
  region: Region,
  selectedFertilityIds: string[],
): Set<string> {
  const selected = new Set(selectedFertilityIds)
  const missing = new Set<string>()

  for (const step of chain.steps) {
    const requiredFertilityId = fertilityIdByLabel(region, step.outputGood)
    if (!requiredFertilityId) {
      continue
    }
    if (!selected.has(requiredFertilityId)) {
      missing.add(step.id)
    }
  }

  return missing
}

