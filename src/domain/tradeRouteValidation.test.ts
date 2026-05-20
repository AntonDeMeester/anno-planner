import { describe, expect, it } from 'vitest'

import type { RouteCargoLine, RoutePickup, SupplyChain, TradeRoute } from './model'
import { MAX_DISTINCT_ROUTE_GOODS } from './model'
import { validateTradeRoute } from './tradeRouteValidation'

const testChain: SupplyChain = {
  id: 'test-chain',
  name: 'Test chain',
  region: 'Latium',
  tier: 'Liberti',
  steps: [
    { id: 'step-a', name: 'Farm', outputGood: 'Grain' },
    { id: 'step-b', name: 'Mill', outputGood: 'Flour' },
  ],
}

const deps = {
  chainById: new Map<string, SupplyChain>([['test-chain', testChain]]),
}

function line(pickup: RoutePickup): RouteCargoLine {
  return { pickup }
}

describe('validateTradeRoute', () => {
  it('rejects same-island legs', () => {
    const route: TradeRoute = {
      id: 'r1',
      name: 'Broken',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i1',
          cargoLines: [
            line({
              good: 'Grain',
              source: 'assignment',
              assignmentId: 'a1',
              stepId: 'step-a',
            }),
          ],
        },
      ],
    }
    const session = {
      islands: [
        { id: 'i1', name: 'A', region: 'Latium' as const, x: 1, y: 2, fertilities: [] },
      ],
      assignments: [
        {
          id: 'a1',
          islandId: 'i1',
          chainId: 'test-chain',
          mode: 'partial' as const,
          stepIds: ['step-a'],
        },
      ],
    }
    const result = validateTradeRoute(route, session, deps)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('different')
    }
  })

  it('allows fertility cargo when the island lists that fertility', () => {
    const route: TradeRoute = {
      id: 'r1',
      name: 'Resin',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i2',
          cargoLines: [line({ good: 'Resin', source: 'fertility' })],
        },
      ],
    }
    const session = {
      islands: [
        {
          id: 'i1',
          name: 'A',
          region: 'Latium' as const,
          x: 1,
          y: 2,
          fertilities: ['product-31695'],
        },
        { id: 'i2', name: 'B', region: 'Latium' as const, x: 3, y: 4, fertilities: [] },
      ],
      assignments: [],
    }
    expect(validateTradeRoute(route, session, deps)).toEqual({ ok: true })
  })

  it('rejects assignment cargo when step output does not match good', () => {
    const route: TradeRoute = {
      id: 'r1',
      name: 'Wrong good',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i2',
          cargoLines: [
            line({
              good: 'Flour',
              source: 'assignment',
              assignmentId: 'a1',
              stepId: 'step-a',
            }),
          ],
        },
      ],
    }
    const session = {
      islands: [
        { id: 'i1', name: 'A', region: 'Latium' as const, x: 1, y: 2, fertilities: [] },
        { id: 'i2', name: 'B', region: 'Latium' as const, x: 3, y: 4, fertilities: [] },
      ],
      assignments: [
        {
          id: 'a1',
          islandId: 'i1',
          chainId: 'test-chain',
          mode: 'partial' as const,
          stepIds: ['step-a'],
        },
      ],
    }
    const result = validateTradeRoute(route, session, deps)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('output')
    }
  })

  it('rejects route with no cargo lines', () => {
    const route: TradeRoute = {
      id: 'r1',
      name: 'Empty',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i2',
          cargoLines: [],
        },
      ],
    }
    const session = {
      islands: [
        { id: 'i1', name: 'A', region: 'Latium' as const, x: 1, y: 2, fertilities: [] },
        { id: 'i2', name: 'B', region: 'Latium' as const, x: 3, y: 4, fertilities: [] },
      ],
      assignments: [],
    }
    const result = validateTradeRoute(route, session, deps)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.toLowerCase()).toMatch(/cargo|pick/)
    }
  })

  it('accepts multi-leg routes when each leg has valid cargo lines', () => {
    const route: TradeRoute = {
      id: 'r1',
      name: 'Two hops',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i2',
          cargoLines: [
            line({
              good: 'Grain',
              source: 'assignment',
              assignmentId: 'a1',
              stepId: 'step-a',
            }),
          ],
        },
        {
          fromIslandId: 'i2',
          toIslandId: 'i3',
          cargoLines: [
            line({
              good: 'Grain',
              source: 'assignment',
              assignmentId: 'a2',
              stepId: 'step-a',
            }),
          ],
        },
      ],
    }
    const session = {
      islands: [
        { id: 'i1', name: 'A', region: 'Latium' as const, x: 1, y: 2, fertilities: [] },
        { id: 'i2', name: 'B', region: 'Latium' as const, x: 3, y: 4, fertilities: [] },
        { id: 'i3', name: 'C', region: 'Latium' as const, x: 5, y: 6, fertilities: [] },
      ],
      assignments: [
        {
          id: 'a1',
          islandId: 'i1',
          chainId: 'test-chain',
          mode: 'partial' as const,
          stepIds: ['step-a'],
        },
        {
          id: 'a2',
          islandId: 'i2',
          chainId: 'test-chain',
          mode: 'partial' as const,
          stepIds: ['step-a'],
        },
      ],
    }
    expect(validateTradeRoute(route, session, deps)).toEqual({ ok: true })
  })

  it(`rejects more than ${MAX_DISTINCT_ROUTE_GOODS} distinct goods`, () => {
    const pairs: { id: string; label: string }[] = [
      { id: 'product-31695', label: 'Resin' },
      { id: 'product-2072', label: 'Olives' },
      { id: 'product-2063', label: 'Flax' },
      { id: 'product-2112', label: 'Oysters' },
      { id: 'product-2070', label: 'Grapes' },
      { id: 'product-3158', label: 'Murex Snails' },
      { id: 'product-2089', label: 'Mackerel' },
    ]
    const route: TradeRoute = {
      id: 'r1',
      name: 'Too many',
      legs: [
        {
          fromIslandId: 'i1',
          toIslandId: 'i2',
          cargoLines: pairs.map(({ label }) => line({ good: label, source: 'fertility' })),
        },
      ],
    }
    const session = {
      islands: [
        {
          id: 'i1',
          name: 'A',
          region: 'Latium' as const,
          x: 1,
          y: 2,
          fertilities: pairs.map((p) => p.id),
        },
        { id: 'i2', name: 'B', region: 'Latium' as const, x: 3, y: 4, fertilities: [] },
      ],
      assignments: [],
    }
    const result = validateTradeRoute(route, session, deps)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('6')
    }
  })
})
