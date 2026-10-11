# Page-system PS-0 verification

Date: 2026-10-10 · Result: **PS-0 complete** · Evidence: EV-004.
Starting HEAD: `aa22151`. Changes are local and uncommitted; no PR was created.

## Baseline and outcome

The initial working tree contained only the untracked, previously requested
`page-system-plan.md`. No unrelated edits were present. Source inspection
reconfirmed current PageContainer/AccessFrame composition, separate Users/Access
editors, the role top-submit toolbar, account profile no-op behavior and Access
RHF dirty tracking. Current source, rather than earlier implementation notes,
establishes this phase's baseline.

PS-0 publishes a target contract and reconciles coverage; it does not implement
PageShell, restyle tokens, combine User tabs or move role submit. All SF/FP migration
statuses remain Not started. The original 25 SF groups are retained, with session
and provider failures made explicit and SF-26 added for shell/navigation overlays.

## Task evidence

| Task   | Completed output / evidence                                                                                                                                                                                                                                                                    |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PS-000 | Working tree and HEAD recorded above; runtime assumptions refreshed from router, catalogues, shell, startup, guards, Users/Access editors, dialogs and current docs                                                                                                                            |
| PS-001 | [Surface manifest](../ui/page-surface-inventory.md): 14 terminal app registrations, three standalone routes, guarded branches, role create/edit sentinel, all account/access/discard dialogs, shell overlays and four future pattern destinations                                                    |
| PS-002 | [Handbook](../ui/page-pattern-handbook.md) and [DESIGN.md](../DESIGN.md): visual authority, page/action/form contracts, eight content patterns, widths, headings, dedicated shells, unified workspace rules and business invariants                                                                  |
| PS-003 | [Token reference](../ui/ui-token-reference.md) explicitly separates runtime 76px header/36px gutters from target 64px/32px; [operational contracts](../ui/operational-ui-contracts.md) retain URL/table decisions and state their migration boundary                                                       |
| PS-004 | [Administration plan](../implementation/plans/administration-modules-plan.md), [UI inventory](../ui/ui-inventory.md), [integration record](../integration/current-api-integration.md) and DESIGN explicitly supersede separated-only presentation/top role-submit placement as targets; historical evidence and business ownership retained |
| PS-005 | [Typed page catalogue](../../apps/src/app/page-catalog.ts) supplies router `handle.page`; dedicated auth/recovery/redirect declarations; Users availability corrected to available; focused routing and policy checks below                                                                    |

## Code boundaries

- Router paths, lazy modules, route IDs, global versus contextual policy and query
  behavior are preserved. Role create still receives `roleId: 'new'`; no new static
  create route changes `useParams` semantics.
- Route page metadata declares pattern/shell/static fallback title/width.
  Feature rendering, document-title updates and dynamic entity identity remain
  future implementation. SF-04 exists only in migration documentation as a future
  Access tab, not an enabled tab. All migration IDs are documentation-only.
- Base paths/default titles derive from `getAppRoute(routeId)`; child segments and
  task titles remain explicit while their module prefix has the same route owner.
  The two catalogues no longer require synchronizing these shared values.
- Users catalogue availability is corrected to match its already-released screens.
  Only Users and Access are available. Audit and the six placeholders remain
  unavailable; capability checks and DEC-074 are unchanged.
- `AppRoot` is a layout parent. Startup/session/provider failures and dialogs are
  documented in the manifest instead of inventing new URL registrations.
- No CSS, shared UI rendering, API adapter, backend, specification repository,
  business payload, protected Owner preference or secret-handling code changed.

## Verification

Commands run from `apps` unless stated otherwise:

| Check                                                                                                                                                                                                                    | Result                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `yarn check-types`                                                                                                                                                                                                       | Pass. An initial new-test narrowing error was corrected; final TypeScript check is clean.                       |
| `yarn eslint src/app/page-catalog.ts src/app/router.tsx src/app/route-catalog.ts src/app/__tests__/router.test.tsx`                                                                                                      | Pass; all changed TypeScript files checked.                                                                     |
| `yarn test --run src/app/__tests__/router.test.tsx src/app/routes/app/module-entry.test.tsx src/app/__tests__/administration-integration.test.tsx src/lib/administration-contract.test.ts --maxWorkers=1 --minWorkers=1` | 4 files / 79 tests pass: 20 router, 12 module-entry, 14 administration-integration, 33 administration-contract. |
| Markdown local-link, SF/FP coverage and task-ID validation (repository root)                                                                                                                                             | Pass; manifest references and local links resolve and checklist IDs are unique.                                 |
| Prettier check on changed TypeScript and new/updated page-system design documents                                                                                                                                        | Pass. Older historical documents retain their original table formatting to avoid unrelated churn.               |
| `git diff --check` (repository root)                                                                                                                                                                                     | Pass; Git may print existing LF/CRLF conversion notices.                                                        |

The integration suite uses frontend/MSW fixtures. It includes Property role
creation/list return context and global account authorization independent of
remembered Property availability. It does not prove live backend enforcement.
Routing tests exercise actual React Router matching, including role creation
parameters, all route patterns, dedicated shell metadata and deferred availability.

No browser, Storybook, production build, live API/database or complete accessibility
audit was run for this metadata/documentation phase. Visual and workflow acceptance
belongs to later phases; no such pass is inferred from these checks.

## Catalogue ownership review follow-up

The review correction removes duplicated base paths/default titles from the page
catalogue and all migration IDs from runtime contracts and tests. `route-catalog`
owns module path/label/policy; `page-catalog` owns child segments/task titles and
presentation. Child registrations derive the module prefix as well, so a base-path
rename propagates to every registered child. The existing navigation placement
parameter (`sidebar` / `mobile`) is untouched.

A new regression test changes the module lookup to `accounts` / `Tài khoản` and
verifies that all Users paths follow it while task-specific child titles remain
explicit. After the correction, TypeScript, targeted ESLint on both changed code
files and the four focused suites pass (79 tests). No routing or authorization
behavior changed for the current catalogue values.

## Handoff

Gate PS-0 is met: all destinations are assigned; the design/behavior authority and
historical supersession are explicit; policy boundaries are retained. The next
phase is PS-1 shared foundations, beginning with semantic tokens and PageShell.
Use the [plan checklist](../implementation/plans/page-system-plan.md) as the execution tracker and refresh
the working tree before proceeding.
