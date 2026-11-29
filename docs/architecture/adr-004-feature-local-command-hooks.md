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

## Update (2026-11-29)

Owner decision of 2026-11-29. The Tenant and Contract hooks had copied the same mechanics
from `use-property-command`. Those mechanics were the duplicate-submit guard, the phase, the
authority re-check, the uncertain-create rule, the 429 countdown and the refresh wiring.
`useMutation` and `use-mutation-feedback` no longer exist.

- `lib/write-command.ts` now owns those mechanics:
  - `useWriteCommand` runs one write at a time;
  - `useAuthorityCheck` re-reads global or Property authority and throws a 403 `ApiError`;
  - `useRetryCountdown` handles the 429 wait.
- `isUncertainOutcome` in `lib/idempotency.ts` is the one rule for when a create may have
  happened.
- Feature-local hooks remain and keep only policy: capability and scope, refresh set, quiet
  failure kinds and outcome shape. The Contract and Tenant hooks are built on
  `useWriteCommand`.
- `use-property-command` and the Users create and form hooks keep their own run loops,
  because they also own field-error mapping and staged failures. They share the authority
  check and the countdown.
- Modules still don't import each other's command hooks.
