# Building management verification

Date: 2026-10-11. Scope: BL-01–BL-04 / M05–M10 in the
[delivery plan](../implementation/plans/missing-api-integration-plan.md).

Delivered Property-scoped Building list/detail/create/edit/lifecycle workflows.
Adapters validate returned entity and Property identity. Codes and parents are
immutable; create/edit require active Property, inactive Buildings remain editable,
and reactivation requires an active parent. Deactivation checks server conflicts
without cascading. Child forms return only to their containing list and preserve
its filters/page. Floor management remains an explicit preparation state here.

Commands reuse Property feedback/field controls and draft guards; hierarchy query
invalidation is actor/parent scoped. Full authoritative Building responses seed
only their matching detail keys. Unknown outcomes, stale drafts and refresh
failures keep explicit recovery without automatic replay.

Validation: focused hierarchy/Property/context/schema/navigation tests, TypeScript,
focused ESLint and `git diff --check`. 30/30 tests across five focused files passed; type and lint checks passed.
The stateful mock suite checks local validation, duplicate recovery and uniqueness
within P, inactive parent restrictions, inactive Building editing, both lifecycle
transitions, stale reload/discard, active Floor denial and cross-P identity rejection.

Mocks do not establish real backend authorization, atomic audit or database
concurrency. Full frontend browser/release verification follows after Floor
workflows; authenticated live acceptance remains pending.
