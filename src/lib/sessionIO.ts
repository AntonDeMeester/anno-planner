import { z } from "zod";

import { sanitizeSessionFertilities } from "../data/fertilities/catalog";
import {
  assignmentSchema,
  DEFAULT_PLAYERS,
  defaultPlannerSession,
  islandSchema,
  legacyTradeRouteSchema,
  mapImageByRegionSchema,
  plannerSessionSchema,
  tradeRouteSchema,
  type Island,
  type PlannerSession,
  type TradeRoute,
} from "../domain/model";
import { withSortedIslands } from "./islandOrder";
import { legacyTradeRouteToTradeRoute } from "./migrateLegacyTradeRoute";
import { migrateRouteLegFromUnknown } from "./migrateRouteLeg";

const legacyPlannerSessionV1Schema = z.object({
  version: z.literal(1),
  mapImageUrl: z.string().nullable(),
  islands: z.array(islandSchema),
  assignments: z.array(assignmentSchema),
  routes: z.array(z.unknown()),
});

/** When the full v2 schema fails (often bad assignments/routes), still recover islands + maps. */
const plannerSessionV2CoreSchema = z.object({
  version: z.literal(2),
  mapImageByRegion: mapImageByRegionSchema,
  islands: z.array(islandSchema),
  assignments: z.array(z.unknown()),
  routes: z.array(z.unknown()),
});

const plannerSessionV2Schema = z.object({
  version: z.literal(2),
  mapImageByRegion: mapImageByRegionSchema,
  islands: z.array(islandSchema),
  assignments: z.array(assignmentSchema),
  routes: z.array(tradeRouteSchema),
});

const tradeRouteShellSchema = z.object({
  id: z.string(),
  name: z.string(),
  legs: z.array(z.unknown()),
});

/** Multi-hop routes saved with deprecated `pickups` / `dropoffs` per leg. */
function normalizeTradeRouteLoose(raw: unknown): TradeRoute | null {
  const shell = tradeRouteShellSchema.safeParse(raw);
  if (!shell.success) {
    return null;
  }
  const legs = shell.data.legs.map(migrateRouteLegFromUnknown).filter((l): l is NonNullable<typeof l> => l !== null);
  if (legs.length === 0) {
    return null;
  }
  const candidate: TradeRoute = {
    id: shell.data.id,
    name: shell.data.name,
    legs,
  };
  const check = tradeRouteSchema.safeParse(candidate);
  return check.success ? check.data : null;
}

function normalizeRouteEntry(raw: unknown, assignments: PlannerSession["assignments"]): TradeRoute | null {
  const modern = tradeRouteSchema.safeParse(raw);
  if (modern.success) {
    return modern.data;
  }
  const legacy = legacyTradeRouteSchema.safeParse(raw);
  if (legacy.success) {
    return legacyTradeRouteToTradeRoute(legacy.data, assignments);
  }
  return normalizeTradeRouteLoose(raw);
}

/** Older builds stored Zustand persist as `{ state: { session }, version }`. */
function unwrapPersistEnvelope(input: unknown): unknown {
  if (!input || typeof input !== "object") {
    return input;
  }
  const root = input as Record<string, unknown>;
  const inner = root.state;
  if (inner && typeof inner === "object" && "session" in (inner as object)) {
    return (inner as { session: unknown }).session;
  }
  return input;
}

export function serializeSession(session: PlannerSession): string {
  return JSON.stringify(session, null, 2);
}

export function parseSession(input: string): PlannerSession {
  const parsedUnknown: unknown = JSON.parse(input);
  return migrateSession(parsedUnknown);
}

/** `blob:` URLs are session-only and must not be treated as persisted map backdrops. */
function sanitizePersistedMapUrl(url: string | null): string | null {
  if (url == null) {
    return null;
  }
  return url.startsWith("blob:") ? null : url;
}

function sanitizePersistedMapImages(session: PlannerSession): PlannerSession {
  return {
    ...session,
    mapImageByRegion: {
      Latium: sanitizePersistedMapUrl(session.mapImageByRegion.Latium),
      Albion: sanitizePersistedMapUrl(session.mapImageByRegion.Albion),
    },
  };
}

function withIslandOwnerDefaults(islands: Island[]): Island[] {
  return islands.map((island) => ({ ...island, ownerId: island.ownerId ?? null }));
}

function migrateV2Session(session: z.infer<typeof plannerSessionV2Schema>): PlannerSession {
  return {
    version: 3,
    mapImageByRegion: session.mapImageByRegion,
    players: DEFAULT_PLAYERS,
    islands: withIslandOwnerDefaults(session.islands),
    assignments: session.assignments,
    routes: session.routes,
  };
}

function salvageV2SessionLoose(normalized: unknown): PlannerSession | null {
  const core = plannerSessionV2CoreSchema.safeParse(normalized);
  if (!core.success) {
    return null;
  }

  const assignments = core.data.assignments
    .map((raw) => assignmentSchema.safeParse(raw))
    .filter((r) => r.success)
    .map((r) => r.data);
  const routes = core.data.routes.map((raw) => normalizeRouteEntry(raw, assignments)).filter((r): r is TradeRoute => r !== null);

  const droppedAssignments = core.data.assignments.length - assignments.length;
  const droppedRoutes = core.data.routes.length - routes.length;
  if (droppedAssignments > 0 || droppedRoutes > 0) {
    console.warn("anno-planner: session had invalid assignments or routes; they were dropped so your islands could be kept.", {
      droppedAssignments,
      droppedRoutes,
    });
  }

  const session: PlannerSession = {
    version: 3,
    mapImageByRegion: core.data.mapImageByRegion,
    players: DEFAULT_PLAYERS,
    islands: withIslandOwnerDefaults(core.data.islands),
    assignments,
    routes,
  };
  return withSortedIslands(sanitizeSessionFertilities(sanitizePersistedMapImages(session)));
}

export function migrateSession(input: unknown): PlannerSession {
  const normalized = unwrapPersistEnvelope(input);

  const v2 = plannerSessionSchema.safeParse(normalized);
  if (v2.success) {
    return withSortedIslands(
      sanitizeSessionFertilities(sanitizePersistedMapImages({ ...v2.data, islands: withIslandOwnerDefaults(v2.data.islands) })),
    );
  }

  const legacyV2 = plannerSessionV2Schema.safeParse(normalized);
  if (legacyV2.success) {
    return withSortedIslands(sanitizeSessionFertilities(sanitizePersistedMapImages(migrateV2Session(legacyV2.data))));
  }

  const salvaged = salvageV2SessionLoose(normalized);
  if (salvaged) {
    return salvaged;
  }

  const v1 = legacyPlannerSessionV1Schema.safeParse(normalized);
  if (v1.success) {
    const url = sanitizePersistedMapUrl(v1.data.mapImageUrl);
    const assignments = v1.data.assignments;
    const routes = v1.data.routes.map((raw) => normalizeRouteEntry(raw, assignments)).filter((r): r is TradeRoute => r !== null);
    return withSortedIslands(
      sanitizeSessionFertilities({
        version: 3,
        mapImageByRegion: {
          Latium: url,
          Albion: url,
        },
        players: DEFAULT_PLAYERS,
        islands: withIslandOwnerDefaults(v1.data.islands),
        assignments,
        routes,
      }),
    );
  }

  console.warn("anno-planner: could not parse saved session; starting empty.");
  return defaultPlannerSession;
}
