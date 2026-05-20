# Iteration 0 OpenSpec - Foundation

## Context

Anno 117 Planner is a frontend-only SPA used to plan islands, supply chain ownership, and valid trade routes before building layouts in-game.

## Objectives

- Establish a stable v1 domain model for islands, assignments, routes, and dataset references.
- Define a local-first persistence strategy with portable import/export.
- Establish UI direction inspired by the in-game trade route screen.

## Decisions

- Stack: React + TypeScript + Vite.
- State management: Zustand.
- Runtime schema validation: Zod for imported/persisted payloads.
- Persistence: localStorage autosave plus explicit JSON export/import.
- Visual direction: map-first composition with a left command panel and muted, game-inspired palette.

## Acceptance Criteria

1. Domain schemas parse and validate persisted session payloads.
2. Session state supports migration via `version`.
3. The app loads with map, island markers, assignment controls, and route controls in a single shell.
4. Users can export the current session JSON and import it back.
5. Route creation is blocked unless the selected payload exists in island assignments.

## Non-Functional Targets

- App start under 1s on warm load for typical sessions.
- Marker drag interactions remain responsive at 60fps for up to 50 islands.
- Route validation feedback appears in under 50ms for typical sessions.