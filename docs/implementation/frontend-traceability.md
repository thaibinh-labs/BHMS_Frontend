# Frontend Traceability

## Status

I0–I2 are implemented in the current frontend source. The earlier Gate 0-only
statement is superseded. See [current integration evidence](current-api-integration.md).
Authenticated live acceptance remains blocked; mock results do not establish
backend authorization, database/audit atomicity, or session invalidation in deployment.

| Source | Frontend coverage | Evidence boundary |
|---|---|---|
| DEC-074; REQ-PERM-001–006, 009, 013 | URL Property context, separate global/context capabilities, shared navigation/route/action policy; discovery even with empty global capabilities | Parser/policy/component tests and MSW browser journeys |
| REQ-PERM-010, 014–015 | Existing member role/grants editor; Owner complete replacement; local role creation; protected/default/self/ceiling safeguards | Focused tests and mock browser; backend remains authoritative |
| REQ-PERM-012, 016 | Revision-keyed caches, cancellation, actor/access revalidation, conflict draft preservation and explicit reload | Focused race/cache/conflict tests; live release gate pending |
| Existing session contract | Bearer injection, single-flight refresh, login/logout, current actor revalidation; protected deep links preserve context | HTTP/unit and mock browser checks |
| REQ-AUDIT-* and future business modules | Unavailable; no invented audit endpoint or business data | Outside I0–I2 |
