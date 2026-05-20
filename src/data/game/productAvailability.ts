import gameDataRaw from './gameData.json'
import type { Region } from '../../domain/model'

type GameProduct = {
  name: string
  regions: string[]
}

type GameData = {
  products: GameProduct[]
}

const REGION_TO_INTERNAL: Record<Region, string> = {
  Latium: 'Roman',
  Albion: 'Celtic',
}

const gameData = gameDataRaw as GameData

const productRegionsByName = new Map<string, Set<string>>(
  gameData.products.map((product) => [product.name, new Set(product.regions)]),
)

/**
 * Product is considered available if:
 * - It is unknown in game data (do not hide uncertain entries), or
 * - It has no region restriction, or
 * - It explicitly supports the selected region.
 */
export function isProductAvailableInRegion(productName: string, region: Region): boolean {
  const regions = productRegionsByName.get(productName)
  if (!regions) {
    return true
  }
  if (regions.size === 0) {
    return true
  }
  return regions.has(REGION_TO_INTERNAL[region])
}

