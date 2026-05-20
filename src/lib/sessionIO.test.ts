import { describe, expect, it } from "vitest";

import { DEFAULT_PLAYERS, type PlannerSession } from "../domain/model";

import { migrateSession, parseSession, serializeSession } from "./sessionIO";

describe("migrateSession", () => {
  it("strips fertility ids that are not valid for the island region", () => {
    const dirty: PlannerSession = {
      version: 3,
      mapImageByRegion: { Latium: null, Albion: null },
      players: DEFAULT_PLAYERS,
      islands: [
        {
          id: "a",
          name: "Alpha",
          region: "Latium",
          x: 10,
          y: 20,
          fertilities: ["lt-grapes", "ab-coal", "not-a-catalog-id"],
        },
      ],
      assignments: [],
      routes: [],
    };

    const migrated = migrateSession(dirty);
    expect(migrated.islands[0].fertilities).toEqual(["product-2070"]);
  });

  it("migrates v1 sessions and sanitizes fertilities", () => {
    const v1 = {
      version: 1 as const,
      mapImageUrl: "https://example.com/map.png",
      islands: [
        {
          id: "1",
          name: "Port",
          region: "Albion" as const,
          x: 5,
          y: 5,
          fertilities: ["legacy-text", "ab-coal"],
        },
      ],
      assignments: [],
      routes: [],
    };

    const migrated = migrateSession(v1);
    expect(migrated.version).toBe(3);
    expect(migrated.mapImageByRegion.Latium).toBe("https://example.com/map.png");
    expect(migrated.islands[0].fertilities).toEqual([]);
  });

  it("migrates v2 sessions to v3 owner/player fields", () => {
    const v2 = {
      version: 2 as const,
      mapImageByRegion: { Latium: null, Albion: null },
      islands: [
        {
          id: "a",
          name: "Alpha",
          region: "Latium" as const,
          x: 10,
          y: 20,
          fertilities: [] as string[],
        },
      ],
      assignments: [],
      routes: [],
    };

    const migrated = migrateSession(v2);

    expect(migrated.version).toBe(3);
    expect(migrated.players.map((player) => player.name)).toContain("Player");
    expect(migrated.islands[0].ownerId).toBeNull();
  });

  it("keeps islands when an assignment fails strict validation (invalid partial)", () => {
    const badPartial = {
      id: "asg-1",
      islandId: "keep-me",
      chainId: "any",
      mode: "partial" as const,
      stepIds: [] as string[],
    };
    const dirty = {
      version: 2 as const,
      mapImageByRegion: { Latium: null, Albion: null },
      islands: [
        {
          id: "keep-me",
          name: "Dublin",
          region: "Albion" as const,
          x: 40,
          y: 50,
          fertilities: [] as string[],
        },
      ],
      assignments: [badPartial],
      routes: [],
    };

    const migrated = migrateSession(dirty);
    expect(migrated.islands).toHaveLength(1);
    expect(migrated.islands[0].id).toBe("keep-me");
    expect(migrated.assignments).toEqual([]);
  });

  it("clears blob: map URLs on load (they cannot survive a reload)", () => {
    const withBlob: PlannerSession = {
      version: 3,
      mapImageByRegion: {
        Latium: "blob:http://localhost/legacy",
        Albion: "data:image/png;base64,xxx",
      },
      players: DEFAULT_PLAYERS,
      islands: [],
      assignments: [],
      routes: [],
    };

    const migrated = migrateSession(withBlob);
    expect(migrated.mapImageByRegion.Latium).toBeNull();
    expect(migrated.mapImageByRegion.Albion).toBe("data:image/png;base64,xxx");
  });
});

describe("parseSession / serializeSession", () => {
  it("round-trips JSON with fertility sanitization", () => {
    const dirty: PlannerSession = {
      version: 3,
      mapImageByRegion: { Latium: null, Albion: null },
      players: DEFAULT_PLAYERS,
      islands: [
        {
          id: "a",
          name: "Alpha",
          region: "Latium",
          x: 10,
          y: 20,
          fertilities: ["lt-grapes", "bogus"],
        },
      ],
      assignments: [],
      routes: [],
    };

    const roundTrip = parseSession(serializeSession(dirty));
    expect(roundTrip.islands[0].fertilities).toEqual(["product-2070"]);
  });
});
