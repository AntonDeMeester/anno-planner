import type { PopulationTier, SupplyChain } from '../../domain/model'
import { SUPPLY_CHAINS } from './chains'

type ChainOverride = {
  tier?: PopulationTier
  hidden?: boolean
}

/**
 * Curated planner overrides for tiering / visibility.
 * These correct known mismatches in the generated catalog.
 */
const CHAIN_OVERRIDES: Partial<Record<string, ChainOverride>> = {
  // Should be Waders (not Mercators) in Albion.
  'albion-cockles': { tier: 'Waders' },
  'albion-eels': { tier: 'Waders' },
  'albion-reed-shoes': { tier: 'Waders' },
  'albion-tunics': { tier: 'Waders' },

  // Cross-region need mismatches: hide from planner list.
  'latium-bird-tongues-in-aspic': { hidden: true },
  'latium-chariots': { hidden: true },
  'latium-handmirrors': { hidden: true },
  'albion-olive-oil': { hidden: true },
  'albion-togas': { hidden: true },
}

export const SUPPLY_CHAINS_WITH_OVERRIDES: SupplyChain[] = SUPPLY_CHAINS.map((chain) => {
  const override = CHAIN_OVERRIDES[chain.id]
  return {
    ...chain,
    tier: override?.tier ?? chain.tier,
  }
})

export const PLANNER_SUPPLY_CHAINS: SupplyChain[] = SUPPLY_CHAINS_WITH_OVERRIDES.filter(
  (chain) => !CHAIN_OVERRIDES[chain.id]?.hidden,
)

export const CHAIN_BY_ID_WITH_OVERRIDES = new Map(
  SUPPLY_CHAINS_WITH_OVERRIDES.map((chain) => [chain.id, chain]),
)

