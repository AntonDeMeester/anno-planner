# Iteration 3 OpenSpec - Constrained Routes

## Scope

- Create directed trade routes between islands.
- Restrict route payloads to assigned chains/steps.

## Validation Rules

- Source and destination must be different islands.
- Route assignment must exist.
- Route payload steps must be subset of source assignment steps.
- Route must contain at least one step.

## UX Expectations

- Left panel route list with status.
- Overlay lines on the map for route direction.
- Inline error messages when route is invalid.