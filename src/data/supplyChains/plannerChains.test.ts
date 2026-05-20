import { describe, expect, it } from 'vitest'

import {
  CHAIN_BY_ID_WITH_OVERRIDES,
  PLANNER_SUPPLY_CHAINS,
} from './plannerChains'

describe('planner chain overrides', () => {
  it('includes newly added Latium chains from upstream data', () => {
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('latium-statuettes')).toMatchObject({
      name: 'Statuettes',
      region: 'Latium',
      tier: 'Equites',
      steps: [
        { name: 'Marble Quarry', outputGood: 'Uncut Marble' },
        { name: 'Caelator', outputGood: 'Statuettes' },
      ],
    })
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('latium-latrunculi-sets')).toMatchObject({
      name: 'Latrunculi Sets',
      region: 'Latium',
      tier: 'Patricians',
      steps: [
        { name: 'Sandarac Nursery', outputGood: 'Sandarac Wood' },
        { name: 'Gold Mine', outputGood: 'Gold Ore' },
        { name: 'Goldsmith', outputGood: 'Gold' },
        { name: 'Gilder', outputGood: 'Ornate Wood' },
        { name: 'Latrunculi Workshop', outputGood: 'Latrunculi Sets' },
      ],
    })
  })

  it('moves known Albion starter goods to Waders', () => {
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('albion-eels')?.tier).toBe('Waders')
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('albion-cockles')?.tier).toBe('Waders')
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('albion-reed-shoes')?.tier).toBe('Waders')
    expect(CHAIN_BY_ID_WITH_OVERRIDES.get('albion-tunics')?.tier).toBe('Waders')
  })

  it('hides known cross-region mismatches from planner picker', () => {
    const plannerIds = new Set(PLANNER_SUPPLY_CHAINS.map((chain) => chain.id))
    expect(plannerIds.has('latium-bird-tongues-in-aspic')).toBe(false)
    expect(plannerIds.has('latium-chariots')).toBe(false)
    expect(plannerIds.has('latium-handmirrors')).toBe(false)
    expect(plannerIds.has('albion-olive-oil')).toBe(false)
    expect(plannerIds.has('albion-togas')).toBe(false)
  })
})

