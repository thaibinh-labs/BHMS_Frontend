# Foundation A3–A5 Verification

**Status:** Complete — 2026-09-23

## A3 — Session abstraction and UI authorization

- The generic `react-query-auth` dependency has been removed. Features use the BHMS `SessionPort` / `CurrentActor` contract instead.
- `CurrentActor` includes ID, display name, fixed role, capabilities, assigned property IDs, active status, and field-visibility permissions.
- `can(capability)` and `hasPropertyScope(propertyId)` are capability/scope helpers; feature-facing route and navigation logic does not branch on role names.
- Owner, Manager, and Cashier fixtures are memory-only adapters. Contract-shaped MSW handlers model the intended session API for browser mock development.
- No token persistence policy has been introduced.

## A4 — HTTP client and error conventions

- Axios is isolated behind the BHMS HTTP client. It supplies JSON acceptance, a generated correlation ID, optional bearer injection through a session access seam, cancellation passthrough, and normalized response data.
- `application/problem+json` maps to validation, authentication required, forbidden, not found, duplicate/lifecycle conflict, concurrency conflict, and unexpected error kinds.
- The shared TanStack Query convention retries once with no retry delay. Future feature API modules must own their query keys and invalidation policies.

## A5 — Platform verification

- Provider startup, safe startup failure/retry, error-boundary recovery, route metadata, unavailable/forbidden route states, breadcrumbs, and query retry are covered by Vitest.
- Owner, Manager, and Cashier fixture navigation visibility is covered by Vitest.
- ProblemDetails mappings cover 400 validation, 401, 403, 404, both 409 classes, and 500.

## Verification performed

- `yarn check-types` — passed.
- `yarn lint` — passed.
- `yarn test --run` — passed (14 test files, 29 tests).

## Evidence boundary

Session endpoints and actors are **mock-backed only**. No matching live backend endpoint, browser token policy, or real integration test has been verified in this gate.
