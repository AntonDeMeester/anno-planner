# ADR-001: Frontend Stack

## Status

Accepted

## Decision

Use React + TypeScript + Vite as the baseline SPA stack.

## Rationale

- Fast local feedback loop with Vite.
- Strong ecosystem support for complex interactive UI and visualization.
- TypeScript improves maintainability for domain-heavy planning logic.

## Consequences

- No backend assumptions in architecture.
- All data access is local (in-memory plus persisted browser storage).
- Runtime input validation is required for import/export safety.