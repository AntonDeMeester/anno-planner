#!/usr/bin/env node
/**
 * Extracts all production chains from the anno-mods/anno-117-calculator
 * params.js file and generates:
 *   - src/data/supplyChains/chains.ts   (typed SupplyChain array)
 *   - src/data/game/gameData.json        (full factory/product/region data)
 *
 * Usage (opt-in — fetches the public internet):
 *   export ALLOW_REMOTE_GAME_DATA_SYNC=1
 *   node scripts/extract-chains.mjs
 *
 * Or run the full asset + data sync:
 *   export ALLOW_REMOTE_GAME_DATA_SYNC=1
 *   bash scripts/sync-game-data.sh
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

if (process.env.ALLOW_REMOTE_GAME_DATA_SYNC !== '1') {
  console.error(
    '[extract-chains] Refusing to fetch: set ALLOW_REMOTE_GAME_DATA_SYNC=1\n' +
      '  (or run: bash scripts/sync-game-data.sh with that env var exported)',
  )
  process.exit(1)
}

const PARAMS_URL =
  'https://raw.githubusercontent.com/anno-mods/anno-117-calculator/main/js/params.js'

// ── Fetch & parse ──

console.log('Fetching params.js...')
const response = await fetch(PARAMS_URL)
if (!response.ok) throw new Error(`Failed to fetch params.js: ${response.status}`)
const raw = (await response.text()).replace(
  'if(window.params == null)window.params=',
  '',
)
const params = JSON.parse(raw)
console.log(
  `  Loaded: ${params.factories.length} factories, ${params.products.length} products`,
)

// ── Build lookups ──

const productMap = Object.fromEntries(
  params.products.map((p) => [
    p.guid,
    {
      guid: p.guid,
      name: p.locaText?.english || p.name,
      iconPath: p.iconPath,
      regions: p.associatedRegions || [],
      isAbstract: p.isAbstract,
      isConstructionMaterial: p.isConstructionMaterial || false,
    },
  ]),
)

const needMap = Object.fromEntries(
  params.needs.map((n) => [
    n.guid,
    { needProduct: n.needProduct, name: n.name, isBuilding: n.isBuilding },
  ]),
)

const popLevelMap = Object.fromEntries(
  params.populationLevels.map((pl) => [
    pl.guid,
    { name: pl.locaText?.english || pl.name, regions: pl.associatedRegions },
  ]),
)

const workforceMap = Object.fromEntries(
  params.workforce.map((w) => [w.guid, w.locaText?.english || w.name]),
)

const factoryByOutputSimple = {}
for (const f of params.factories) {
  for (const out of f.outputs) {
    ;(factoryByOutputSimple[out.product] ??= []).push(f)
  }
}

const REGION_DISPLAY = { Roman: 'Latium', Celtic: 'Albion' }
const TIER_ORDER_BY_REGION = {
  Roman: ['Liberti', 'Plebeians', 'Equites', 'Patricians'],
  Celtic: ['Waders', 'Smiths', 'Aldermen', 'Mercators', 'Nobles'],
}

function supportsRegion(associatedRegions = [], regionId) {
  return associatedRegions.length === 0 || associatedRegions.includes(regionId)
}

function tierRank(regionId, tierName) {
  const order = TIER_ORDER_BY_REGION[regionId] || []
  const rank = order.indexOf(tierName)
  return rank === -1 ? Number.MAX_SAFE_INTEGER : rank
}

// ── Build chain steps recursively ──

function buildSteps(factory, regionId, visited = new Set()) {
  if (visited.has(factory.guid)) return []
  visited.add(factory.guid)

  const steps = []

  for (const inp of factory.inputs) {
    const candidates = factoryByOutputSimple[inp.product] || []
    const regionFactory = candidates.find((c) => supportsRegion(c.associatedRegions, regionId))
    if (regionFactory) {
      steps.push(...buildSteps(regionFactory, regionId, new Set(visited)))
    }
  }

  const outputProduct = factory.outputs[0]?.product
  const prod = productMap[outputProduct]
  steps.push({
    factoryGuid: factory.guid,
    factoryName: factory.locaText?.english || factory.name,
    outputGood: prod?.name || 'Unknown',
    outputGuid: outputProduct,
    cycleTime: factory.cycleTime,
    inputs: factory.inputs.map((i) => ({
      productGuid: i.product,
      productName: productMap[i.product]?.name || String(i.product),
      amount: i.amount,
    })),
    outputs: factory.outputs.map((o) => ({
      productGuid: o.product,
      productName: productMap[o.product]?.name || String(o.product),
      amount: o.amount,
    })),
  })

  return steps
}

// ── Collect chains from population needs ──

const chainCandidates = new Map()

for (const res of params.residenceBuildings) {
  const regions = res.associatedRegions || []
  const tierName = popLevelMap[res.populationLevel]?.name || 'Unknown'

  for (const nl of res.needsList) {
    const need = needMap[nl.need]
    if (!need || need.isBuilding) continue

    const productGuid = need.needProduct
    const prod = productMap[productGuid]
    if (!prod) continue

    for (const regionId of regions) {
      const chainKey = `${productGuid}:${regionId}`
      const rank = tierRank(regionId, tierName)
      const previous = chainCandidates.get(chainKey)
      if (!previous || rank < previous.rank) {
        chainCandidates.set(chainKey, {
          productGuid,
          productName: prod.name,
          regionId,
          tier: tierName,
          rank,
        })
      }
    }
  }
}

const chains = []
const seenChains = new Set()
for (const candidate of chainCandidates.values()) {
  const chainKey = `${candidate.productGuid}:${candidate.regionId}`
  if (seenChains.has(chainKey)) continue
  seenChains.add(chainKey)

  const candidates = factoryByOutputSimple[candidate.productGuid] || []
  const factory = candidates.find((c) => supportsRegion(c.associatedRegions, candidate.regionId))
  if (!factory) continue

  const steps = buildSteps(factory, candidate.regionId)
  const slugRegion = REGION_DISPLAY[candidate.regionId] || candidate.regionId
  const slugName = candidate.productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')

  chains.push({
    id: `${slugRegion.toLowerCase()}-${slugName}`,
    name: candidate.productName,
    region: slugRegion,
    tier: candidate.tier,
    steps,
  })
}

// ── Add infrastructure chains ──

const INFRA_PRODUCTS = [
  'Timber', 'Tiles', 'Concrete', 'Marble', 'Mosaics',
  'Rope', 'Sails', 'Weapons', 'Armour', 'Horses', 'Granite',
]

for (const prodName of INFRA_PRODUCTS) {
  const p = params.products.find((pr) => pr.locaText?.english === prodName)
  if (!p) continue

  const candidates = factoryByOutputSimple[p.guid] || []
  for (const factory of candidates) {
    for (const regionId of factory.associatedRegions || []) {
      if (seenChains.has(`${p.guid}:${regionId}`)) continue
      seenChains.add(`${p.guid}:${regionId}`)

      const steps = buildSteps(factory, regionId)
      const slugRegion = REGION_DISPLAY[regionId] || regionId
      const slugName = prodName.toLowerCase().replace(/[^a-z0-9]+/g, '-')

      chains.push({
        id: `${slugRegion.toLowerCase()}-${slugName}`,
        name: prodName,
        region: slugRegion,
        tier: 'Infrastructure',
        steps,
      })
    }
  }
}

// ── Sort ──

const TIER_ORDER = [
  'Waders', 'Smiths', 'Aldermen', 'Mercators', 'Nobles',
  'Liberti', 'Plebeians', 'Equites', 'Patricians', 'Infrastructure',
]

chains.sort((a, b) => {
  if (a.region !== b.region) return a.region.localeCompare(b.region)
  const ta = TIER_ORDER.indexOf(a.tier)
  const tb = TIER_ORDER.indexOf(b.tier)
  if (ta !== tb) return ta - tb
  return a.name.localeCompare(b.name)
})

// ── Write chains.ts ──

function toStepId(chainId, factoryName, seen) {
  let id =
    chainId +
    '-' +
    factoryName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+$/, '')
  if (seen[id]) {
    seen[id]++
    id = `${id}-${seen[id]}`
  } else {
    seen[id] = 1
  }
  return id
}

let ts = `import type { SupplyChain } from '../../domain/model'\n\n`
ts += `/**\n * All Anno 117: Pax Romana production chains.\n`
ts += ` * Auto-generated by scripts/extract-chains.mjs\n`
ts += ` * Source: anno-mods/anno-117-calculator (MIT). Game data © Ubisoft.\n */\n`
ts += `export const SUPPLY_CHAINS: SupplyChain[] = [\n`

for (const chain of chains) {
  const seen = {}
  ts += `  {\n`
  ts += `    id: '${chain.id}',\n`
  ts += `    name: '${chain.name.replace(/'/g, "\\'")}',\n`
  ts += `    region: '${chain.region}',\n`
  ts += `    tier: '${chain.tier}',\n`
  ts += `    steps: [\n`
  for (const step of chain.steps) {
    const stepId = toStepId(chain.id, step.factoryName, seen)
    const name = step.factoryName.replace(/'/g, "\\'")
    const good = step.outputGood.replace(/'/g, "\\'")
    ts += `      { id: '${stepId}', name: '${name}', outputGood: '${good}' },\n`
  }
  ts += `    ],\n`
  ts += `  },\n`
}
ts += `]\n`

const chainsPath = join(ROOT, 'src/data/supplyChains/chains.ts')
mkdirSync(dirname(chainsPath), { recursive: true })
writeFileSync(chainsPath, ts)
console.log(`\n✓ Written ${chains.length} chains → ${chainsPath}`)

// ── Write game/gameData.json ──

const gameData = {
  _meta: {
    source: 'anno-mods/anno-117-calculator',
    sourceUrl: 'https://github.com/anno-mods/anno-117-calculator',
    license: 'MIT (code), Game assets © Ubisoft',
    extractedAt: new Date().toISOString(),
    game: 'Anno 117: Pax Romana',
  },
  regions: params.regions
    .filter((r) => r.id !== 'Meta')
    .map((r) => ({
      id: r.id,
      name: r.locaText?.english || r.name,
      guid: r.guid,
    })),
  populationTiers: params.populationLevels.map((pl) => ({
    guid: pl.guid,
    name: pl.locaText?.english || pl.name,
    internalName: pl.name,
    regions: pl.associatedRegions || [],
  })),
  products: params.products
    .filter((p) => !p.isAbstract)
    .map((p) => ({
      guid: p.guid,
      name: p.locaText?.english || p.name,
      regions: p.associatedRegions || [],
      isConstructionMaterial: p.isConstructionMaterial || false,
    })),
  factories: params.factories.map((f) => ({
    guid: f.guid,
    name: f.locaText?.english || f.name,
    internalName: f.name,
    regions: f.associatedRegions || [],
    cycleTime: f.cycleTime,
    needsFuel: f.needsFuelInput || false,
    inputs: f.inputs.map((i) => ({
      productGuid: i.product,
      productName: productMap[i.product]?.name || String(i.product),
      amount: i.amount,
    })),
    outputs: f.outputs.map((o) => ({
      productGuid: o.product,
      productName: productMap[o.product]?.name || String(o.product),
      amount: o.amount,
    })),
    maintenance: f.maintenances.map((m) => ({
      productGuid: m.product,
      productName:
        productMap[m.product]?.name || workforceMap[m.product] || String(m.product),
      amount: m.amount,
    })),
  })),
}

const jsonPath = join(ROOT, 'src/data/game/gameData.json')
mkdirSync(dirname(jsonPath), { recursive: true })
writeFileSync(jsonPath, JSON.stringify(gameData, null, 2))
console.log(`✓ Written game data → ${jsonPath}`)

// ── Summary ──

const byTier = {}
for (const c of chains) {
  const key = `${c.region} / ${c.tier}`
  byTier[key] = (byTier[key] || 0) + 1
}
console.log('\nChains by region / tier:')
for (const [k, v] of Object.entries(byTier).sort()) {
  console.log(`  ${k}: ${v}`)
}
