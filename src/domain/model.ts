import { z } from "zod";

export const REGION_OPTIONS = ["Albion", "Latium"] as const;
export type Region = (typeof REGION_OPTIONS)[number];

export const TIER_OPTIONS = [
  "Liberti",
  "Plebeians",
  "Equites",
  "Patricians",
  "Waders",
  "Smiths",
  "Aldermen",
  "Mercators",
  "Nobles",
  "Infrastructure",
] as const;
export type PopulationTier = (typeof TIER_OPTIONS)[number];

export const mapImageByRegionSchema = z.object({
  Latium: z.string().nullable(),
  Albion: z.string().nullable(),
});

export type MapImageByRegion = z.infer<typeof mapImageByRegionSchema>;

export const supplyChainStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  outputGood: z.string(),
});

export type SupplyChainStep = z.infer<typeof supplyChainStepSchema>;

export const supplyChainSchema = z.object({
  id: z.string(),
  name: z.string(),
  region: z.enum(REGION_OPTIONS),
  tier: z.enum(TIER_OPTIONS),
  steps: z.array(supplyChainStepSchema).min(1),
});

export type SupplyChain = z.infer<typeof supplyChainSchema>;

export const playerSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  color: z.string().min(1),
  type: z.enum(["human", "ai", "custom"]),
});

export type Player = z.infer<typeof playerSchema>;

export const DEFAULT_PLAYERS: Player[] = [
  { id: "player-self", name: "Player", color: "#c9a227", type: "human" },
  { id: "ai-a", name: "AI 1", color: "#78a0dc", type: "ai" },
  { id: "ai-b", name: "AI 2", color: "#c86f6f", type: "ai" },
  { id: "ai-c", name: "AI 3", color: "#7fbf7f", type: "ai" },
];

export const islandSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  region: z.enum(REGION_OPTIONS),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  fertilities: z.array(z.string()).default([]),
  ownerId: z.string().nullable().optional(),
});

export type Island = z.infer<typeof islandSchema>;

export const assignmentSchema = z
  .object({
    id: z.string(),
    islandId: z.string(),
    chainId: z.string(),
    mode: z.enum(["full", "partial"]),
    stepIds: z.array(z.string()),
  })
  .superRefine((assignment, ctx) => {
    if (assignment.mode === "partial" && assignment.stepIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stepIds"],
        message: "Partial assignments must include at least one step.",
      });
    }
  });

export type SupplyChainAssignment = z.infer<typeof assignmentSchema>;

/** Maximum distinct cargo goods (by name) per route — pickups drive distinctness (see constrained-trade-routes spec). */
export const MAX_DISTINCT_ROUTE_GOODS = 6 as const;

export const routePickupFertilitySchema = z.object({
  good: z.string().min(1),
  source: z.literal("fertility"),
});

export const routePickupAssignmentSchema = z.object({
  good: z.string().min(1),
  source: z.literal("assignment"),
  assignmentId: z.string(),
  stepId: z.string(),
});

export const routePickupSchema = z.discriminatedUnion("source", [routePickupFertilitySchema, routePickupAssignmentSchema]);

export type RoutePickup = z.infer<typeof routePickupSchema>;

/** One cargo line: pick up at the leg origin, drop the same good at the leg destination. */
export const routeCargoLineSchema = z.object({
  pickup: routePickupSchema,
});

export type RouteCargoLine = z.infer<typeof routeCargoLineSchema>;

export const routeLegSchema = z
  .object({
    fromIslandId: z.string(),
    toIslandId: z.string(),
    cargoLines: z.array(routeCargoLineSchema),
  })
  .superRefine((leg, ctx) => {
    if (leg.fromIslandId === leg.toIslandId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toIslandId"],
        message: "A leg must connect two different islands.",
      });
    }
  });

export type RouteLeg = z.infer<typeof routeLegSchema>;

export const tradeRouteSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  legs: z.array(routeLegSchema).min(1),
});

export type TradeRoute = z.infer<typeof tradeRouteSchema>;

/** Pre–multi-leg route shape (migration only). */
export const legacyTradeRouteSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  fromIslandId: z.string(),
  toIslandId: z.string(),
  assignmentId: z.string(),
  stepIds: z.array(z.string()).min(1),
});

export type LegacyTradeRoute = z.infer<typeof legacyTradeRouteSchema>;

export const plannerSessionSchema = z.object({
  version: z.literal(3),
  mapImageByRegion: mapImageByRegionSchema,
  players: z.array(playerSchema).default(DEFAULT_PLAYERS),
  islands: z.array(islandSchema),
  assignments: z.array(assignmentSchema),
  routes: z.array(tradeRouteSchema),
});

export type PlannerSession = z.infer<typeof plannerSessionSchema>;

export const defaultPlannerSession: PlannerSession = {
  version: 3,
  mapImageByRegion: {
    Latium: null,
    Albion: null,
  },
  players: DEFAULT_PLAYERS,
  islands: [],
  assignments: [],
  routes: [],
};
