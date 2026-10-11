# Property management frontend verification

Date: 2026-10-11. Scope: Property workflows from the
[missing API plan](../implementation/plans/missing-api-integration-plan.md).
Authority: frozen supplied OpenAPI, Property specification and DEC-074.
Backend and Specification repositories are unchanged.

## Delivered behavior

- Actor-scoped Property directory with server search/status/page, persistent safe
  return context, empty/no-match/out-of-range/invalid/loading/retry states.
  Header selection does not restrict discovery or globally authorized creation.
- Read-first Property facts and a P-scoped Building list. Room management/counts,
  Building editors/detail commands and Floor workflows remain pending.
- Property creation validates normalized fields, maps duplicate code errors,
  accepts the returned identifier and navigates after authoritative success.
  Uncertain write results require reconciliation; successful writes with failed
  refresh cannot be submitted again as a new create.
- Bounded Property edit keeps code immutable and accepted version isolated from
  background facts. Semantic whitespace-only changes issue no writes or toasts.
  Stale responses preserve drafts and require explicit guarded reload/discard.
- Lifecycle requires global property.create authority, reason and confirmation.
  Descendant denial preserves the attempted reason and offers structure inspection.
  Partial lifecycle responses merge into accepted facts; there is no cascade or
  account/access mutation. Optional Building structure is not required for creation.
- Commands revalidate actor/scope, prevent duplicate pending writes, preserve
  recoverable state, refresh owned actor/hierarchy queries and use shared API
  feedback once. Drafts use the shared navigation/discard guard; dialogs restore
  focus to their opener or an available page action.
- Stateful MSW handlers simulate scoped authorization, duplicates, versions,
  descendant lifecycle conflicts and committed hierarchy state. They do not prove
  backend transactions, authorization, audit atomicity or concurrency isolation.

## Verification

| Check | Result |
| --- | --- |
| `yarn test --run --maxWorkers=1 --minWorkers=1` | 464/464 tests, 46 files passed |
| Final Property workflow rerun after test-query cleanup | 9/9 passed |
| `yarn check-types` | Passed |
| `yarn lint` | Passed |
| `yarn build` | Passed; large-chunk advisory remains |
| Edge/Playwright regression selection | Initial 45/46 passed; stable-source rerun 4/4 passed, covering the failed Audit check and all three Property journeys |
| `git diff --check` | Passed |

Commands run from `apps`. Browser selection: `property-workflows`,
`application-shell`, `remaining-surfaces`, `users-workflows`, and
`access-integration`, with `PLAYWRIGHT_PORT=3011`, two workers and MSW enabled.
The follow-up selected `Property creation|Audit preserves` with one worker.
All 46 distinct selected browser scenarios have passing evidence across these
runs. The initial Audit timeout coincided with a Vite source reload while the
picker was being clicked; no forced click, assertion weakening or product-code
workaround was used. The stable rerun passed unchanged.

Focused workflow coverage includes invalid-submit focus/zero notifications,
creation navigation, read-only access, immutable-code/no-op edits, retained stale
and lifecycle-conflict drafts, partial lifecycle responses, uncertain creation,
committed-refresh failure without repeated writes, and explicit discard/reload.
The Property context suite also covers independent directory/create scope,
revoked remembered selections, invalid query/path scope and discovery beyond 100.

The browser journey exercises create/edit/deactivate/reactivate, search/list
return, first-invalid focus and absence of page overflow at 375/768/1440px.
Affected Session, Users, Access and remaining-page regressions are included.
See the [responsive record](../ui/operational-ui-contracts.md).

## Remaining acceptance

Real-backend acceptance was not run. The planning baseline lacked dedicated
BHMS_E2E credentials and an isolated dataset; no production hierarchy writes
were performed. Required live checks remain in I6. Full Building/Floor journeys,
200% zoom and final shared-control/Storybook release review remain in I3–I5.
The production build's existing large-bundle advisory is reported separately
from build success; this work does not claim bundle optimization.
