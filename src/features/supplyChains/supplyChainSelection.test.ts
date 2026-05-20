import { describe, expect, it } from 'vitest'

import type { SupplyChain, SupplyChainAssignment } from '../../domain/model'
import type { ChainGraphEdge } from './chainGraphLayout'
import {
  assignmentModeForStepIds,
  assignmentStepIds,
  backwardReachableStepIds,
  canApplyAssignment,
  filterProducibleSupplyChains,
  filterSupplyChains,
  getAssignmentPrimaryOutputGood,
  nextStepSelection,
  stepIdsThroughChainStep,
} from './supplyChainSelection'

const chains: SupplyChain[] = [
  {
    id: 'lat-bread',
    name: 'Bread',
    region: 'Latium',
    tier: 'Plebeians',
    steps: [
      { id: 'lat-bread-farm', name: 'Wheat Farm', outputGood: 'Wheat' },
      { id: 'lat-bread-bakery', name: 'Bakery', outputGood: 'Bread' },
    ],
  },
  {
    id: 'alb-beer',
    name: 'Beer',
    region: 'Albion',
    tier: 'Smiths',
    steps: [{ id: 'alb-beer-brewery', name: 'Brewery', outputGood: 'Beer' }],
  },
]

describe('supplyChainSelection helpers', () => {
  it('filters chains by selected region and tier', () => {
    expect(filterSupplyChains(chains, 'All', 'All').map((c) => c.id)).toEqual([
      'lat-bread',
      'alb-beer',
    ])
    expect(filterSupplyChains(chains, 'Latium', 'All').map((c) => c.id)).toEqual(['lat-bread'])
    expect(filterSupplyChains(chains, 'All', 'Smiths').map((c) => c.id)).toEqual(['alb-beer'])
    expect(filterSupplyChains(chains, 'Latium', 'Smiths')).toEqual([])
  })

  it('keeps only products producible in selected region', () => {
    const regionTagged: SupplyChain[] = [
      {
        id: 'latium-beer',
        name: 'Beer',
        region: 'Latium',
        tier: 'Liberti',
        steps: [{ id: 'brew', name: 'Brewery', outputGood: 'Beer' }],
      },
      {
        id: 'latium-bread',
        name: 'Bread',
        region: 'Latium',
        tier: 'Plebeians',
        steps: [{ id: 'bake', name: 'Bakery', outputGood: 'Bread' }],
      },
    ]
    expect(filterProducibleSupplyChains(regionTagged, 'Latium').map((c) => c.id)).toEqual([
      'latium-bread',
    ])
  })

  it('returns full step ids in full mode', () => {
    expect(assignmentStepIds('full', chains[0], [])).toEqual([
      'lat-bread-farm',
      'lat-bread-bakery',
    ])
  })

  it('keeps only valid selected step ids in partial mode', () => {
    expect(assignmentStepIds('partial', chains[0], ['lat-bread-bakery', 'unknown'])).toEqual([
      'lat-bread-bakery',
    ])
  })

  it('rejects empty partial assignments', () => {
    expect(canApplyAssignment('partial', [])).toBe(false)
    expect(canApplyAssignment('partial', ['lat-bread-bakery'])).toBe(true)
    expect(canApplyAssignment('full', [])).toBe(true)
  })

  it('adds and removes step ids without duplicates', () => {
    expect(nextStepSelection([], 'lat-bread-farm', true)).toEqual(['lat-bread-farm'])
    expect(nextStepSelection(['lat-bread-farm'], 'lat-bread-farm', true)).toEqual([
      'lat-bread-farm',
    ])
    expect(nextStepSelection(['lat-bread-farm'], 'lat-bread-farm', false)).toEqual([])
  })

  it('walks predecessors on graph edges', () => {
    const edges: ChainGraphEdge[] = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
    ]
    expect(backwardReachableStepIds(edges, 'c').sort()).toEqual(['a', 'b', 'c'])
    expect(backwardReachableStepIds(edges, 'b').sort()).toEqual(['a', 'b'])
  })

  it('uses linear prefix when there is no graph', () => {
    expect(stepIdsThroughChainStep(chains[0], 'lat-bread-farm', null)).toEqual(['lat-bread-farm'])
    expect(stepIdsThroughChainStep(chains[0], 'lat-bread-bakery', null)).toEqual([
      'lat-bread-farm',
      'lat-bread-bakery',
    ])
  })

  it('derives assignment mode from step coverage', () => {
    expect(assignmentModeForStepIds(chains[0], ['lat-bread-farm', 'lat-bread-bakery'])).toBe('full')
    expect(assignmentModeForStepIds(chains[0], ['lat-bread-bakery'])).toBe('partial')
  })

  it('resolves primary output good from assigned steps', () => {
    const beerChain: SupplyChain = {
      id: 'beer',
      name: 'Beer',
      region: 'Albion',
      tier: 'Smiths',
      steps: [
        { id: 'farm', name: 'Farm', outputGood: 'Barley' },
        { id: 'malt', name: 'Malthouse', outputGood: 'Malt' },
        { id: 'brew', name: 'Brewery', outputGood: 'Beer' },
      ],
    }
    const partialMalt: SupplyChainAssignment = {
      id: 'x',
      islandId: 'i',
      chainId: 'beer',
      mode: 'partial',
      stepIds: ['farm', 'malt'],
    }
    expect(getAssignmentPrimaryOutputGood(beerChain, partialMalt)).toBe('Malt')
  })
})
