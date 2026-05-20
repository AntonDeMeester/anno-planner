/** Normalized map coordinates: 0–100% of the map board. */
export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value))
}
