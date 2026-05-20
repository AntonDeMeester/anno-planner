import gameDataRaw from "../../data/game/gameData.json";
import type { SupplyChain } from "../../domain/model";

type Factory = {
  guid: number;
  name: string;
  regions: string[];
  inputs: { productGuid: number; productName: string; amount: number }[];
  outputs: { productGuid: number; productName: string; amount: number }[];
};

type GameData = {
  factories: Factory[];
};

const gameData = gameDataRaw as GameData;

const REGION_TO_INTERNAL: Record<SupplyChain["region"], string> = {
  Latium: "Roman",
  Albion: "Celtic",
};

const factoryByNameRegion = new Map<string, Factory>();
const factoryByName = new Map<string, Factory>();
for (const factory of gameData.factories) {
  factoryByName.set(factory.name, factory);
  for (const region of factory.regions) {
    factoryByNameRegion.set(`${factory.name}\u0001${region}`, factory);
  }
}

export type ChainGraphNode = {
  stepId: string;
  name: string;
  outputGood: string;
  col: number;
  row: number;
};

export type ChainGraphEdge = {
  from: string;
  to: string;
};

export type ChainGraphLayout = {
  nodes: ChainGraphNode[];
  edges: ChainGraphEdge[];
  cols: number;
  /** Effective number of row slots (including fractional positions). */
  rowExtent: number;
};

function findFactory(stepName: string, regionInternalId: string): Factory | undefined {
  return factoryByNameRegion.get(`${stepName}\u0001${regionInternalId}`) ?? factoryByName.get(stepName);
}

/**
 * Build a layered DAG layout for a supply chain using the upstream factory
 * input/output metadata. Returns `null` if the chain has no resolvable edges
 * (callers can then fall back to a flat horizontal layout).
 */
export function buildChainGraph(chain: SupplyChain): ChainGraphLayout | null {
  if (chain.steps.length === 0) {
    return null;
  }

  const regionInternalId = REGION_TO_INTERNAL[chain.region];
  const stepByOutput = new Map<string, string>();
  for (const step of chain.steps) {
    if (!stepByOutput.has(step.outputGood)) {
      stepByOutput.set(step.outputGood, step.id);
    }
  }

  const incoming = new Map<string, Set<string>>();
  const outgoing = new Map<string, Set<string>>();
  for (const step of chain.steps) {
    incoming.set(step.id, new Set());
    outgoing.set(step.id, new Set());
  }

  let edgeCount = 0;
  for (const step of chain.steps) {
    const factory = findFactory(step.name, regionInternalId);
    if (!factory) continue;
    for (const input of factory.inputs) {
      const fromId = stepByOutput.get(input.productName);
      if (!fromId || fromId === step.id) continue;
      const inSet = incoming.get(step.id);
      const outSet = outgoing.get(fromId);
      if (!inSet || !outSet) continue;
      if (!inSet.has(fromId)) {
        inSet.add(fromId);
        outSet.add(step.id);
        edgeCount += 1;
      }
    }
  }

  if (edgeCount === 0) {
    return null;
  }

  const depthCache = new Map<string, number>();
  const computeDepth = (id: string, stack: Set<string>): number => {
    const cached = depthCache.get(id);
    if (cached !== undefined) return cached;
    if (stack.has(id)) return 0;
    stack.add(id);
    const parents = incoming.get(id);
    let depth = 0;
    if (parents && parents.size > 0) {
      let max = 0;
      for (const parent of parents) {
        const d = computeDepth(parent, stack) + 1;
        if (d > max) max = d;
      }
      depth = max;
    }
    stack.delete(id);
    depthCache.set(id, depth);
    return depth;
  };

  chain.steps.forEach((step) => {
    computeDepth(step.id, new Set());
  });

  // Pre-compute the size of each node's reachable input subtree so that
  // when a node has multiple producers we visit the largest branch first
  // (this keeps siblings stacked together and side branches separate).
  const subtreeSize = new Map<string, number>();
  const computeSubtreeSize = (id: string, stack: Set<string>): number => {
    const cached = subtreeSize.get(id);
    if (cached !== undefined) return cached;
    if (stack.has(id)) return 1;
    stack.add(id);
    let total = 1;
    const parents = incoming.get(id);
    if (parents) {
      for (const parent of parents) {
        total += computeSubtreeSize(parent, stack);
      }
    }
    stack.delete(id);
    subtreeSize.set(id, total);
    return total;
  };
  chain.steps.forEach((step) => computeSubtreeSize(step.id, new Set()));

  // DFS from sinks (steps with no outgoing edges) toward sources. Leaf
  // producers get sequential integer rows; intermediate factories sit at
  // the centroid of their producers, giving a centred, branch-aware layout.
  const rowByStep = new Map<string, number>();
  const visited = new Set<string>();
  let leafCounter = 0;

  const visit = (id: string): void => {
    if (visited.has(id)) return;
    visited.add(id);
    const parents = Array.from(incoming.get(id) ?? []);
    parents.sort((a, b) => (subtreeSize.get(b) ?? 0) - (subtreeSize.get(a) ?? 0));
    for (const parent of parents) visit(parent);
    if (parents.length === 0) {
      rowByStep.set(id, leafCounter);
      leafCounter += 1;
    } else {
      let sum = 0;
      for (const parent of parents) sum += rowByStep.get(parent) ?? 0;
      rowByStep.set(id, sum / parents.length);
    }
  };

  const sinks = chain.steps.filter((step) => (outgoing.get(step.id)?.size ?? 0) === 0);
  // Visit sinks in chain order for a deterministic layout
  sinks.forEach((step) => visit(step.id));
  // Pick up any disconnected nodes
  chain.steps.forEach((step) => visit(step.id));

  let cols = 0;
  let rowExtent = 0;
  const nodes: ChainGraphNode[] = [];
  for (const step of chain.steps) {
    const col = depthCache.get(step.id) ?? 0;
    const row = rowByStep.get(step.id) ?? 0;
    if (col + 1 > cols) cols = col + 1;
    if (row > rowExtent) rowExtent = row;
    nodes.push({ stepId: step.id, name: step.name, outputGood: step.outputGood, col, row });
  }

  const edges: ChainGraphEdge[] = [];
  for (const [from, tos] of outgoing) {
    for (const to of tos) {
      edges.push({ from, to });
    }
  }

  return { nodes, edges, cols, rowExtent };
}
