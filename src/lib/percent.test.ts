import { describe, expect, it } from 'vitest'

import { clampPercent } from './percent'

describe('clampPercent', () => {
  it('clamps below zero to zero', () => {
    expect(clampPercent(-5)).toBe(0)
  })

  it('clamps above 100 to 100', () => {
    expect(clampPercent(150)).toBe(100)
  })

  it('leaves in-range values unchanged', () => {
    expect(clampPercent(33.3)).toBe(33.3)
  })
})
