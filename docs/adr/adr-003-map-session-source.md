# ADR-003: Map session source (upload vs seed)

## Status

Accepted

## Context

Session maps are currently driven by **per-region image uploads** and **normalized island markers** (`Island` with percent coordinates). A future **seed-based** generator should be able to populate the same session without rewriting trade or assignment logic.

## Decision

Treat **upload + markers** as one implementation of a **map session source** boundary:

- Persisted truth remains `PlannerSession` islands plus `mapImageByRegion`.
- A future **seed adapter** should output the same `Island` shape (and optional backdrop metadata) and set `mapSessionOrigin` (or equivalent) when that field is added to the schema.
- UI must not assume a single global image URL; regional sheets are explicit.

## Consequences

- New map sources are added as adapters, not forks of domain types.
- Migrations must continue to reconcile older single-image sessions into `mapImageByRegion`.
