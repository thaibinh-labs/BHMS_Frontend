# ADR-004 — Feature-Local Command Hooks for New Module Writes

**Status:** Accepted
**Date:** 2026-11-07

## Context

The app has two mutation styles. Properties uses `use-property-command`
(`features/properties/shared/hooks/use-property-command.ts`), built on
`useOperationFeedback`, which rechecks authority before each write and handles blocked,
stale and uncertain outcomes. Access uses `useMutation` with `use-mutation-feedback`.
New modules need one documented choice.

## Decision

New modules add a feature-local `use-<name>-command` hook modeled on `use-property-command`
and built on `useOperationFeedback`. It rechecks authority before each write. When a write's
outcome is unknown, the form stays locked, as in the Users create flow. Modules don't import
the Properties hook. Access keeps `useMutation` with `use-mutation-feedback`.

## Consequences

- Each module owns a small command hook rather than sharing one across features.
- Existing code isn't migrated just for consistency.
- Create commands send an `Idempotency-Key` and reuse it when the outcome is unknown.
