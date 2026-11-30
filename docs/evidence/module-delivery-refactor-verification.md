# Module delivery refactor verification

Date: 2026-11-29. Scope: frontend branch `refactor/module-delivery`, commits `bec9aae` to
the docs commit that adds this file. Plan:
[module delivery refactor](../implementation/plans/module-delivery-refactor-plan.md).
No screen, copy or API behavior was meant to change.

## Changes

| Area | Change | Commit |
| --- | --- | --- |
| Contract checks | `describeOpenApiContract` (`testing/openapi-contract.ts`) checks every module's operations, request schemas and response schemas against `docs/integration/contracts/openapi-2026-11-29.json` | `bec9aae` |
| Writes | `lib/write-command.ts` holds the authority re-check, the duplicate-submit guard, uncertain-create locking, the 429 countdown and the refresh after a commit; the Tenant, Contract, Users and Property hooks use it | `5fa3e1f`, `aa3a3ab` |
| Dependencies | Tenants and Properties no longer import Contracts; the app passes Contract sections into Tenant detail and Room detail | `1cebe20` |
| Routing | Page paths live in `config/paths.ts`; Tenants, Contracts, Users and Audit have one route module per page. Properties keeps its dispatcher (ADR-008) | `b8b8996` |
| Locale | Only `common`, `app`, `auth` and `validation` ship in the entry chunk; module namespaces load with their routes | `b855d4a` |
| Tests | The seven workflow test files over 500 lines became 30 files; page cases sit beside their page | `0b04bde` |

## Verification

Commands ran from `apps` against synthetic MSW fixtures. Each group was checked once at its
end; the results below are from the last run of each check.

| Check | Result |
| --- | --- |
| `yarn check-types`, `yarn lint`, Prettier on changed files | Pass |
| `yarn check-boundaries` | Pass, 53 probes (49 before; four added for the one-way dependencies) |
| OpenAPI contract tests | Pass for administration, rooms, tenants, contracts and audit |
| `yarn test:ci` | 1,391 of 1,391 passed in 179 s |
| `yarn build`, `yarn check-production` | Pass, 108 files (68 before page-level routing) |
| Mock Playwright: localization, Tenant, Users, Audit, Property, Room workspace, shell and remaining surfaces | Two runs: 87 of 92, then 91 of 92 passed. A different test failed each time, and each passed when re-run alone |
| Live Playwright specs | Not run: they need a provisioned dataset and the `BHMS_E2E_*` values |

## Measurements

| Measure | Before | After |
| --- | --- | --- |
| Entry chunk (`index-*.js`) | 289.4 kB, 102.4 kB gzip | 178.6 kB, 61.8 kB gzip |
| Largest workflow test file | 1,572 lines | 470 lines |
| `yarn test:ci` time | 162 s | 179 s |

The entry chunk was measured from `yarn build` on `b8b8996` and on `b855d4a`. The suite is
slower because 30 smaller files each set up their own test environment.

## Open findings

- The mock Playwright runs fail at random under load, a different test each run. The cause
  was not investigated; module pages and namespaces now load on first visit, which may make
  the first navigation slower on the development server.
- `application-shell` "manager can view business placeholders" failed on the commit before
  page-level routing: the fixed Manager role now shows the Audit link the spec expects to be
  hidden. It passed in the later runs above; the spec was not changed.
- No unit case was removed for Playwright overlap; that needs a case-by-case comparison.
- `lib/react-query.test.ts`, `components/ui/notifications/__tests__/notification-lifetime.test.tsx`
  and `testing/mocks/tenant-handlers.test.ts` are still over 500 lines.
- An English session also fetches the Vietnamese catalog of each module namespace, because
  Vietnamese stays the fallback language.
