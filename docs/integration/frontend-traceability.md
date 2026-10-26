# Frontend Traceability

## Status

D0/D1 administration foundations are implemented as of 2026-10-09. See the
[implementation and verification record](../evidence/administration-foundation-verification.md)
for contract coverage, global versus Property authority, unavailable states, and
the original D3 backlog. D2 Users workflows are implemented; see the
[Users verification record](../evidence/administration-users-verification.md). This updates
navigation/account-adapter coverage beyond I0–I2.

D3 Access completion uses the migrated page system; see [D3 verification](../evidence/administration-access-verification.md)
for AC-01–AC-08 mapping, current tests and evidence limits. Protected Owner is
read-only under the provisional release default. Audit A0-A4 provide scoped
history, explicit filters, metadata, actor lookup, event inspection and contextual links.
See [Audit evidence](../evidence/audit-api-integration-verification.md).

I0–I2 are implemented in the current frontend source. The earlier Gate 0-only
statement is superseded. See [current integration evidence](current-api-integration.md).
Authenticated live acceptance remains blocked; mock results do not establish
backend authorization, database/audit atomicity, or session invalidation in deployment.

| Source | Frontend coverage | Evidence boundary |
|---|---|---|
| DEC-074; REQ-PERM-001–006, 009, 013 | URL Property context, separate global/context capabilities, shared navigation/route/action policy; discovery even with empty global capabilities | Parser/policy/component tests and MSW browser journeys |
| REQ-PERM-010, 014–015 | Existing member role/grants editor; Owner complete replacement; local role creation; protected/default/self/ceiling safeguards | Focused tests and mock browser; backend remains authoritative |
| REQ-PERM-012, 016 | Revision-keyed caches, cancellation, actor/access revalidation, conflict draft preservation and editor reopening/page refresh | Focused race/cache/conflict tests; live release gate pending |
| Existing session contract | Bearer injection, single-flight refresh, login/logout, current actor revalidation; protected deep links preserve context | HTTP/unit and mock browser checks |
| Administration plan US-01–US-06; A01/U01–U07 | Global account list/detail, guided creation, revision-safe profile, explicit lifecycle/reset, account-menu own password | Focused component/API and MSW browser checks; live Identity/audit/concurrency not established |
| Administration plan AC-01–AC-08; A01–A13 | Global replacement, scoped member/role workflows, local role filters, impact previews, inline-only feedback, semantic revisions, unknown-key blocking and protected Owner read-only UI | Source, unit and synthetic browser checks; live/backend D4/D5 gates remain separate |
| REQ-AUDIT-006/007; WF-AUDIT-002 | A0-A5 scoped summaries, filters, actors, cursors, event inspection and contextual links | 773 unit tests and 121 mock browser tests pass; live authorization/masking remains blocked at A6 pending isolated fixtures |
| Deferred future business modules | Existing unavailable surfaces; no invented APIs or business data | Outside current released workflows |
