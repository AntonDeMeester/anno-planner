# ADR-004: Map and island template adapter

## Status

Proposed

## Context

The planner currently uses uploaded regional map images and manually placed island markers. The next map evolution is to generate a session from curated island/map templates, but trade routes, assignments, owners, and insights should continue to depend on the existing `Island` records instead of a separate template-specific model.

Remote game-data sync scripts are maintainer-only and must not be part of this flow. Template work should start from in-repo curated data or user-provided local files.

## Decision

Introduce templates through an adapter boundary that outputs normal planner session records:

- A map template describes a region, optional backdrop metadata, and normalized island slots.
- An island slot has a stable template key, default name, region, percent coordinates, and optional fertility IDs.
- Applying a template creates or updates `Island` records while preserving existing island IDs when a prior island is linked to the same template key.
- The adapter returns a patch-like result: islands to upsert, optional `mapImageByRegion` values, and warnings for conflicts.
- Template metadata stays separate from `PlannerSession` until there is a concrete need to persist source provenance.

## Adapter Shape

```ts
type MapTemplate = {
  id: string;
  label: string;
  region: Region;
  backdropUrl?: string;
  islands: IslandTemplateSlot[];
};

type IslandTemplateSlot = {
  templateKey: string;
  name: string;
  x: number;
  y: number;
  fertilities?: string[];
};

type AppliedTemplate = {
  islands: Island[];
  mapImageByRegion?: Partial<MapImageByRegion>;
  warnings: string[];
};
```

## Consequences

- Existing production assignments, routes, owners, and UI components continue to use `Island.id`.
- The adapter must keep geometry in percent space so uploaded maps and generated templates share the same rendering path.
- If a template would remove or rename islands, the UI should ask before touching dependent assignments or routes.
- Template data can be tested as pure functions without requiring browser APIs or remote downloads.
