# Floor management verification

Date: 2026-10-11. Scope: FL-01–FL-04 / M11–M16 in the
[delivery plan](../implementation/plans/missing-api-integration-plan.md).

Building detail now owns a scoped Floor list with server search/status/page,
textual status, nullable display order and eligible creation. Floor create/detail,
name/order editing and lifecycle dialogs preserve immutable Property/Building/code
identity. API reads and writes validate both parent identifiers before caching.
Parent summaries are read through the authorized Property and Building endpoints.

Blank order sends null; valid integers/string integers normalize to 0–2147483647.
Semantic comparison uses the same order schema, so equivalent integer text cannot
produce a no-op write. Lists retain backend normalized-code ordering. Editing an
inactive Floor remains valid under active ancestors. Reactivation requires active
Property/Building; deactivation follows the current backend policy without
inventing Room guards or cascading to other records.

Stateful mock/focused checks cover invalid numeric values with zero writes/toasts,
nullable clearing, immutable identity, explicit stale reload/discard, lifecycle
confirmation and both transitions, inactive ancestors, duplicate code scoped to
Building, cross-branch response rejection and numeric wire strings.

Validation: focused hierarchy/Property/context/schema/navigation tests, TypeScript,
focused ESLint and `git diff --check`. 38/38 focused tests across six files passed; type and lint checks passed.
Frontend browser and cross-module release checks follow separately. Live backend,
audit, database concurrency and Room-dependent acceptance are not established.
