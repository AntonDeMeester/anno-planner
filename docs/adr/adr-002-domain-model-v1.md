# ADR-002: Domain Model v1

## Status

Accepted

## Entities

- `Island`: map coordinates, region, fertility set.
- `SupplyChainDefinition`: canonical static dataset entry (region, tier, steps).
- `SupplyChainAssignment`: binds full/partial chain steps to one island.
- `TradeRoute`: directed link between islands carrying assignment-backed steps.
- `PlannerSession`: root persisted document with schema version.

## Key Constraints

- A route can only reference assignment-backed steps.
- Partial assignments must define at least one selected step.
- Assignment region must match chain region.

## Migration Policy

- Persisted root document includes `version`.
- Future versions migrate forward before hydration.