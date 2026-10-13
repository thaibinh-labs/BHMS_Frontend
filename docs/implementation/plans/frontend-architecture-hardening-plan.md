# Frontend architecture hardening — implementation plan and checklist

- Date: 2026-10-12.
- Status: In progress; AR0–AR6 local implementation and acceptance complete on 2026-10-13; actual GitHub CI gate pending.
- Baseline: `5ed85ef` (`feat(properties): streamline hierarchy UI`).
- Application: `apps`; React/Vite/TypeScript with the existing Yarn workflow.
- Delivery approach: Incremental hardening, preserving released APIs and workflows.

This plan follows the frontend architecture review. Creating this document does
not implement a refactor, repair CI, or establish release acceptance. The earlier
audit results below are baseline evidence, not evidence that these tasks are done.
AR0 has now been executed; its refreshed checks, production capture, contract-drift
notes, and limitations are recorded in the
[hardening verification record](../../evidence/frontend-architecture-hardening-verification.md).

## 1. Goal, authority, and boundaries

Make the current frontend easier to extend by repairing delivery tooling,
clarifying module ownership, consolidating demonstrated repetition, and reducing
unnecessary requests and production dependencies.

Retain the current stack and the architecture decision in
[ADR-001](../../architecture/adr-001-retain-react-vite-architecture.md).
Reuse the shared page, form, table, notification, and navigation behavior described
in the [page handbook](../../ui/page-pattern-handbook.md),
[operational UI contracts](../../ui/operational-ui-contracts.md), and
[design contract](../../DESIGN.md).

### 1.1 Sources of truth

| Source | Authority |
| --- | --- |
| Current frontend source and tests | Existing runtime behavior and regression baseline |
| Current backend endpoints and Application policies | Released HTTP behavior, authorization, and business validation |
| [Frozen OpenAPI](../../integration/contracts/openapi-2026-10-09.json) | Dated wire-contract reference; reconcile with current backend before contract-sensitive work |
| [DEC-074](../../../../BHMS_Specifications/00-foundation/decision-log.md) | Current capability, delegation, and PropertyScope authority |
| [Administration plan](administration-modules-plan.md) | Users/Access ownership and existing acceptance boundaries |
| [API integration plan](missing-api-integration-plan.md) | Property/Building/Floor workflow and live-acceptance tracking |
| [Page-system closure](../../evidence/page-system-completion-verification.md) | Delivered presentation baseline and explicitly deferred work |

### 1.2 Fixed implementation constraints

- Preserve public HTTP routes, payloads, response schemas, and business rules.
- Preserve global versus Property-scoped authorization; a Property role never grants global account authority.
- Preserve protected Owner safeguards, permission ceilings, and read-only behavior for unknown permission keys.
- Keep account and access commands independent; do not introduce a combined multi-endpoint Save.
- Preserve numeric hierarchy versions and opaque access revisions as distinct contract concepts.
- Preserve non-secret drafts on conflicts and authority failures; never automatically replay a write.
- Keep authoritative write success separate from follow-up read failure.
- Preserve Vietnamese product copy, existing tokens, responsive behavior, URL state, and accessible controls.
- Keep response validation and parent identity validation at API boundaries.
- Retain one runnable application; no framework migration, monorepo, shared package, or generic CRUD engine.
- Hosting deployment, backend restructuring, new business modules, and database changes are outside this plan.

## 2. Audit baseline and refactoring decisions

### 2.1 Verification recorded during the architecture review

The following checks ran against the baseline source earlier in this conversation
on 2026-10-12. They were not rerun merely to create this document.

| Check | Baseline result | Follow-up |
| --- | --- | --- |
| `yarn check-types` | Passed | Required after implementation changes |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | 521 tests passed across 51 files | Preserve behavioral coverage; update counts when rerun |
| `yarn lint` | Failed in `hierarchy-acceptance.test.tsx:156` | Split the multiple-assertion `waitFor` without disabling the rule |
| `yarn build` | Passed; chunk-size warning | Measure production dependency and loading improvements |
| Static runtime-import graph inspection | No cycles detected | Recheck after module moves; this does not prove architectural independence |
| React test output | Existing `act` warnings | Improve provider isolation and fix affected warning sources |
| Browser/live/deployment acceptance | Not run for this review | Execute and record the applicable gates separately |

Production build measurements: main JavaScript chunk **643.87 kB minified /
204.11 kB gzip**; mock-browser chunk **100.86 kB minified / 31.19 kB gzip**.
Chunk size is a loading optimization signal, not proof of user-visible latency.

### 2.2 Findings and chosen treatment

| ID | Finding and source | Chosen treatment | Package |
| --- | --- | --- | --- |
| F01 | Root setup and Next.js workflows reference deleted applications; `apps/mock-server.ts` (retired by AR1) imports missing `testing/mocks/db` | Replace obsolete delivery paths with the actual Vite/MSW workflow | AR1 |
| F02 | [Vite CI](../../../.github/workflows/react-vite-ci.yml) restricts PRs to `master`, uses `*` for push branches, and ignores contract snapshots under `docs` | Run relevant checks across branches and PR targets, including contract changes | AR1 |
| F03 | [Access common components](../../../apps/src/features/access/components/access-common.tsx) owns general query-state UI imported by Properties and Users | Move domain-neutral query-state presentation to shared components | AR2 |
| F04 | Cross-feature internal imports and shared navigation importing the app catalog are not fully restricted by [ESLint](../../../apps/.eslintrc.cjs) | App-owned composition, narrow feature interfaces, and enforceable dependency rules | AR2 |
| F05 | [Building form](../../../apps/src/features/properties/components/building-form.tsx) and [Floor form](../../../apps/src/features/properties/components/floor-form.tsx) repeat draft/reload/lifecycle mechanics | Extract feature-owned hooks while retaining explicit domain checks | AR3 |
| F06 | [Property command authorization](../../../apps/src/features/properties/components/property-form.tsx) revalidates the actor before [Property context](../../../apps/src/app/property-context-provider.tsx) revalidates it again | Return one fresh actor/access result for the scoped command | AR4 |
| F07 | Mutation refreshes use broad or positional query predicates in several features | Typed key factories and named invalidation policies | AR4 |
| F08 | [Mock startup](../../../apps/src/testing/mocks/index.ts) is controlled by parsed environment state; the production build emits mock-browser code | Compile-time development guard and artifact inspection | AR5 |
| F09 | Role/user editors and account creation combine controllers, policies, and large presentation sections | Extract focused controllers/sections and shared permission grouping calculations | AR3 |
| F10 | Legacy presentation exports and generic guidance coexist with current patterns | Retire verified unused adapters and publish current adoption guidance | AR5–AR6 |

Retain explicit API adapters, runtime Zod parsing, session generation protection,
single-flight token refresh, actor/revision cache partitioning, `useFormChanges`,
`useOperationFeedback`, and the separate route/page catalogs. File length alone
is not a removal criterion. Similar Building/Floor HTTP wrappers remain explicit
because their parent identities and validation differ.

## 3. Target ownership and internal interfaces

### 3.1 Dependency direction

```text
app: route registration, connected shell, cross-feature workspaces
  -> features: domain controllers, commands, adapters, policies, presentation
  -> shared: reusable UI, transport, session contracts, feedback, utilities

features -> shared
shared -> shared
```

Cross-feature collaboration is limited to these named interfaces:

| Consumer | Provider interface | Permitted responsibility |
| --- | --- | --- |
| Access | `features/properties/public.ts` | Authorized Property discovery/detail/access reads |
| Users onboarding | `features/access/public.ts` | Initial-assignment controls, scoped role reads, and access metadata needed by the existing onboarding workflow |
| Application workspace | Users and Access interfaces | Compose account/access panels, coordinate busy state and target revision |

These files expose named exports only. They are collaboration boundaries, not
barrels that re-export entire features. Properties must have no dependency on
Access. Authentication must have no business-feature dependency. No shared module
may import the application or a feature. Tests and mock composition may import
features explicitly without weakening production-source restrictions.

### 3.2 Concrete interface changes

| Interface | Implementation decision |
| --- | --- |
| Shared `QueryState` | Preserve its current pending/error/retry/notification-only behavior and props; relocate it to `components/states/query-state.tsx` |
| User directory API | Add `usersApi.list` using the existing global users endpoint and response schema; keep Property membership reads owned by Access |
| Unified user workspace | Move orchestration to `app/workspaces/user-workspace.tsx`; keep account reads/controllers in Users and access commands/controllers in Access |
| Connected shell | Move `AppShell`, `SidebarNav`, and `MobileNav` to `app/shell`; keep domain-neutral page/layout primitives shared |
| Root paths | Keep shared root/login builders in `config/paths`; remove its unused dashboard alias and app-catalog import |
| Query keys | Move `actorQueryKey` to `lib/query-keys.ts`; add feature factories while preserving existing tuple shapes |
| Fresh Property authority | Add `PropertyContext.revalidateAuthority()` returning `{ actor: CurrentActor, access: PropertyAccess \| null }`; preserve `revalidate()` as a delegating compatibility method |
| Hierarchy workflows | Extract feature-owned command, filter, and revisioned-draft hooks; schemas, projections, parent checks, and endpoints remain feature supplied |

Fresh authority is valid only for the captured actor and selected Property.
Reject the operation if either changes while reads are pending or if the returned
access revision does not match the fresh actor. Do not cache an authority result
for reuse by a later write.

## 4. Delivery sequence and tracking rules

| Package | Objective | Dependencies | Status |
| --- | --- | --- | --- |
| AR0 | Reconfirm implementation baseline | None | Done |
| AR1 | Repair delivery tooling and required checks | AR0 | Done |
| AR2 | Clarify ownership and enforce boundaries | AR1 | Done |
| AR3 | Consolidate repeated form/editor mechanics | AR2 | Done |
| AR4 | Coordinate authority and cache refresh | AR3 | Done |
| AR5 | Separate production artifacts and retire legacy adapters | AR4 | Done |
| AR6 | Complete acceptance and adoption guidance | AR1–AR5 | Local acceptance complete; CI pending |

Use one reviewable change per coherent subpackage. Do not combine directory moves,
authority behavior changes, and bundle changes in one diff. A task is complete
only when implementation and its acceptance evidence are recorded. Use
`Not started`, `In progress`, `Blocked`, or `Done`; record excluded work separately.
Preserve unrelated working-tree changes throughout implementation.

### AR0 — Reconfirm baseline and scope

- [x] **AR-001** Record branch, HEAD, working-tree state, Node/Yarn versions, and the applicable repository instructions before editing.
- [x] **AR-002** Recheck findings F01–F10 against current source; identify any intervening implementation or contract changes.
- [x] **AR-003** Run type, lint, serial unit/integration, and application-build checks; record failures separately from warnings.
- [x] **AR-004** Record current production assets and initial login/authenticated-route requests before changing loading boundaries.
- [x] **AR-005** Create `docs/evidence/frontend-architecture-hardening-verification.md` with dated baseline, per-package results, blockers, and browser/live/deployment boundaries; link it from this plan and the documentation index.

**Exit:** the implementer has a current baseline and can distinguish pre-existing
failures from regressions. A known lint failure does not block the AR1 repair.

**Completed 2026-10-12:** type/build passed, 521 tests passed across 51 files, and
the known single lint failure remains for AR-106. Production login/shell/Users
requests and artifact hashes are captured with intercepted synthetic reads and
deliberate external-font blocking. All F01–F10 remain applicable. Concurrent local
Audit API/specification work is recorded for contract reconciliation; it does not
expand this plan. See the [AR0 evidence](../../evidence/frontend-architecture-hardening-verification.md).

### AR1 — Repair delivery tooling

- [x] **AR-101** Remove root `prepare`; add `setup` as `yarn --cwd apps install --frozen-lockfile` and forward `dev`, `build`, `check-types`, `lint`, and `test:ci` through `yarn --cwd apps <command>`. Do not use an install lifecycle hook for application setup.
- [x] **AR-102** Make `apps/yarn.lock` authoritative; remove the obsolete root lockfile after confirming the root facade has no dependencies. Use `yarn --cwd apps install --frozen-lockfile` from the root.
- [x] **AR-103** Pin Node `24.16.0` in a root `.node-version` consumed by CI and document Yarn `1.22.22`, the locally verified baseline. Remove the inert application Husky `prepare` hook if the implementation baseline still has no tracked hook configuration; do not add a new hook policy or unrelated package upgrades.
- [x] **AR-104** Remove the two Next.js workflow files and all references to their deleted application directories.
- [x] **AR-105** Add `test:ci` as `vitest run --maxWorkers=1 --minWorkers=1`; retain the existing interactive test command for development.
- [x] **AR-106** Split the lint-failing hierarchy acceptance wait into meaningful assertions; preserve both behavior checks and retain the ESLint rule.
- [x] **AR-107** Make `test-e2e` invoke Playwright directly; remove `run-mock-server` and the obsolete `mock-server.ts` entry point. Browser MSW remains the mock E2E mechanism.
- [x] **AR-108** Remove dependencies/configuration used only by the retired mock-server path after searching source, stories, generators, and tooling, including obsolete `APP_URL`/`APP_MOCK_API_PORT` settings and examples. Retain dependencies with a current consumer.
- [x] **AR-109** Use `Desktop Chrome` with bundled Chromium in the default mock Playwright configuration and install `chromium --with-deps` in CI. Keep the separate live configuration and credentials boundary.
- [x] **AR-110** Remove push/PR branch restrictions. Run application checks for `apps/**`, `.github/workflows/**`, root setup/version files, and `docs/integration/contracts/**` changes.
- [x] **AR-111** Use frozen installs and explicit non-watch test commands in CI; copy environment examples instead of moving tracked examples.
- [x] **AR-112** Upload reports from `apps/playwright-report/` and results from `apps/test-results/`; remove obsolete mock database artifact paths.
- [x] **AR-113** Reconcile Storybook addon configuration with installed/direct dependencies; remove duplicate Docs/Actions registrations supplied by Essentials and unused logging configuration; retain required accessibility/interaction support.
- [x] **AR-114** Verify installation and the required checks from a clean checkout without relying on the current machine's global PM2 process or untracked configuration.

**Exit:** root/application setup and CI reference only supported paths; mocked E2E
uses one mock mechanism; type, lint, serial tests, build, and affected Storybook
configuration checks pass. GitHub execution must be recorded separately from
local inspection of workflow YAML.

**Completed 2026-10-12:** all AR1 delivery tasks implemented; clean setup and the listed exit checks passed. The broader mock browser suite passed 107/108; the unresolved Chromium tooltip-focus check is retained as an AR6 acceptance gap. GitHub CI was not executed. The plan and its index entry are excluded from commits at the user's request. See the [AR1 evidence](../../evidence/frontend-architecture-hardening-verification.md#7-ar1--delivery-tooling-implementation).

### AR2 — Clarify module ownership

- [x] **AR-201** Relocate `QueryState` to shared states, export it there, and update all consumers; remove its Access-owned definition rather than leaving two implementations.
- [x] **AR-202** Move the connected shell/navigation to `app/shell`; update application composition, stories, and tests. Shared layout exports must no longer re-export connected application code.
- [x] **AR-203** Remove the unused dashboard alias from `config/paths` and its app-catalog import. Preserve root/login URLs and route/page catalog responsibilities.
- [x] **AR-204** Add the narrow Property interface with the existing discovery/detail/access read functions; route Access imports through it.
- [x] **AR-205** Add the narrow Access onboarding interface for existing controls, role reads, and metadata; replace Users imports of Access component internals.
- [x] **AR-206** Add `usersApi.list`, update the global Users directory, and remove its dependency on `accessApi.users(null, ...)`; preserve the endpoint, paging, and response validation.
- [x] **AR-207** Extract the unified user workspace to the application layer and update Users route composition. Preserve both mounted drafts, inactive-panel inertness, sibling-busy blocking, and shared target-revision coordination.
- [x] **AR-208** Keep standalone/legacy Access routes and delegated member workflows working through the existing navigation behavior; do not create duplicate global user workspaces.
- [x] **AR-209** Extend ESLint restrictions to production shared folders and cross-feature imports; allow only the documented interface directions and explicit test/mock composition.
- [x] **AR-210** Add focused enforcement checks covering prohibited alias and relative imports; verify legal application composition and collaboration interfaces remain allowed.
- [x] **AR-211** Recheck runtime import cycles and production feature dependencies. Properties must have no Access imports; shared/config modules must have no app imports.

**Exit:** feature collaboration is explicit, shared UI is domain-neutral, and the
lint gate prevents the audited dependency leaks from being reintroduced.

**Completed 2026-10-12:** shared QueryState, app-owned shell/workspace, narrow collaboration interfaces, Users directory ownership, and lint enforcement are implemented. Static graph: 181 files, 575 runtime edges, zero cycles, three approved cross-feature imports. Check results and browser-run limits are recorded in [AR2 evidence](../../evidence/frontend-architecture-hardening-verification.md#8-ar2--module-ownership-and-enforcement). The plan remains uncommitted.

### AR3 — Consolidate form and editor mechanics

- [x] **AR-301** Move `usePropertyCommand` from the Property form component file into a Properties hook; keep its command/feedback behavior unchanged in this extraction.
- [x] **AR-302** Move `useHierarchyFilters` into a Properties hook and filter presentation into a focused component. Preserve the 350 ms debounce, IME handling, invalid URL behavior, page reset, and Back/Forward synchronization.
- [x] **AR-303** Extract Building/Floor draft state, accepted snapshot, explicit reload adoption, reason/confirmation reset, and committed-creation state into a typed hierarchy hook.
- [x] **AR-304** Migrate Building first, then Floor. Keep Floor order conversion, parent Building validation, Property activity checks, immutable codes, and resource versions explicit.
- [x] **AR-305** Reuse the existing hierarchy dialog/body/footer and recovery components. Preserve focus restoration, busy dismissal blocking, and post-commit recovery without a second command.
- [x] **AR-306** Consolidate controlled input label/error/description wiring through one accessible field primitive with unique IDs; keep domain-specific error wording in each feature.
- [x] **AR-307** Reuse field-path normalization and first-invalid focus mechanics while preserving RHF and controlled-form adapters. Invalid submissions must remain inline-only where the current workflow requires it.
- [x] **AR-308** Extract permission grouping/label calculations into Access-owned pure helpers; retain the separate role matrix and picker interactions, inherited grants, locked keys, ceilings, and unknown-key handling.
- [x] **AR-309** Extract role/user editor controllers and coherent sections from their large component files. Keep schemas, policy functions, and command ownership outside domain-neutral UI.
- [x] **AR-310** Extract account-creation step sections and assignment presentation; preserve one atomic create request, secret clearing, duplicate lookup, and uncertain-outcome recovery.
- [x] **AR-311** Add focused behavior tests where extracted logic has no existing coverage; update existing workflow tests instead of adding tests that only mirror hook internals.

**Exit:** repeated mechanics have one owner. Feature-specific policies remain
readable, and behavior is unchanged across create/edit/lifecycle and dialog/page
entry points. No arbitrary line-count target is required.

**Completed 2026-10-12:** AR-301–311 implemented with unchanged domain checks,
revision/draft/recovery behavior, and focused ownership. Type/lint/build/Storybook
passed; 528 tests and 33 boundary checks passed. The affected browser run passed
66/67 initially; after correcting a test-only tab synchronization race, three
isolated repetitions and the complete 13-case workspace file passed. The other
54 affected cases passed in the initial run. See the
[AR3 evidence](../../evidence/frontend-architecture-hardening-verification.md#9-ar3--form-and-editor-mechanics).
AR3 committed as 4115498; the plan and its index entry remain excluded.

### AR4 — Coordinate authority and query refresh

- [x] **AR-401** Move the actor key builder to shared query infrastructure and add typed factories for Users, Access, and hierarchy resources; preserve existing tuple ordering during migration.
- [x] **AR-402** Replace positional resource predicates with named feature predicates; ensure actor/revision/resource/parent matching is explicit.
- [x] **AR-403** Add `PropertyContext.revalidateAuthority()` using one actor read followed by the selected Property access read. Make existing `revalidate()` delegate to it and retain its return type.
- [x] **AR-404** Guard authority adoption against actor changes, Property switches, and actor/access revision mismatch during pending reads; rejected authority cannot enable a write or update the current scope.
- [x] **AR-405** Use the returned fresh authority in scoped Property commands instead of calling `revalidateActor()` first. Global Property commands retain fresh actor checks for global `property.create`.
- [x] **AR-406** Preserve capability requirements: Property update and Building/Floor commands require scoped `property.manage`; Property creation/lifecycle require global `property.create`.
- [x] **AR-407** Define named refresh policies for ordinary profile and hierarchy changes, constrained to the acting actor and affected records/lists/parents. Continue fresh authority verification after relevant mutations.
- [x] **AR-408** Retain conservative actor-wide refresh for access-changing operations, role changes, lifecycle/account mutations affecting authorization, and onboarding; do not narrow these from endpoint names alone.
- [x] **AR-409** Retain `withQueryFeedbackOwner`, all-settled refresh coordination, cancellation handling, and committed-success semantics; a follow-up read failure produces one warning and no write replay.
- [x] **AR-410** Add request-count assertions proving one explicit actor revalidation in a stable scoped-command authorization pass, excluding independent revision-change reconciliation. Confirm invalid/no-op submits trigger no authorization reads or writes.
- [x] **AR-411** Confirm old actor/revision reads are cancelled/removed, unrelated actors are not invalidated, and tokens/credential command inputs never enter query or mutation caches.

**Exit:** stable scoped commands no longer perform the known sequential duplicate
actor read; query ownership is explicit; session isolation and recovery tests pass.
Do not introduce automatic mutation retries or persistent authority snapshots.

### AR5 — Tighten production artifacts and remove proven leftovers

- [x] **AR-501** Apply a compile-time `import.meta.env.DEV` guard around mock initialization; the production artifact must never start browser MSW, even if the parsed mocking flag is true.
- [x] **AR-502** Verify development/test mocking still works. Keep Storybook/mock testing separate from the production application artifact.
- [x] **AR-503** Inspect production output to confirm mock browser handlers, fixture actors, and demo credentials are excluded; remove the mock service-worker asset from the production output while retaining it for development.
- [x] **AR-504** Lazy-load the authenticated application root using the router's existing lazy-module convention; preserve protected-route behavior, error boundaries, and startup recovery.
- [x] **AR-505** Lazy-load the own-password dialog when opened; preserve loading/error recovery and account-menu focus restoration.
- [x] **AR-506** Measure entry dependency totals and request waterfalls for login and the authenticated shell; compare with AR0. Keep improvements only when route loading is reduced without new recovery regressions.
- [x] **AR-507** Record initial-route minified/gzip totals and the largest chunk. Require a reduction from AR0 and explain any remaining 500 kB warning; do not hide warnings or split vendor files solely to move below the threshold.
- [x] **AR-508** Retire `PageContainer` and its `Breadcrumb4` adapter after migrating the remaining stories/tests; remove their exports and replace migration restrictions with the final supported API rule.
- [x] **AR-509** Remove `SectionCard` and legacy query helper types only after confirming no source, story, test, generator, or documented supported consumer remains; retain helpers with legitimate consumers.
- [x] **AR-510** Update stories and references for every moved/removed API; avoid adding speculative future components or enabling unavailable modules.

**Exit:** production excludes mock code/assets, initial-route loading improves
against the recorded baseline, and removed compatibility APIs have no remaining
supported consumers.

### AR6 — Acceptance, documentation, and handoff

- [x] **AR-601** Update application overview, project structure, API/state guidance, and test/deployment guidance to match implemented ownership and commands; retain historical evidence as historical.
- [x] **AR-602** Publish a concise new-module checklist: contract ownership, route/page registration, query keys, authority checks, draft/feedback behavior, accessible states, and appropriate acceptance tests.
- [x] **AR-603** Document root-hosted SPA deployment: build-time public API URL, HTTPS/CORS prerequisites, `index.html` fallback, immutable hashed assets, non-immutable HTML, and release verification. Do not claim a hosting deployment was performed.
- [x] **AR-604** Run the final type/lint/serial unit-integration/build gates against the combined result and record exact commands, runtime versions, durations, and warnings.
- [x] **AR-605** Run affected mock browser journeys and shared-component Storybook acceptance; record actual passed/failed/skipped counts and environmental blockers.
- [x] **AR-606** Remove `act` warnings introduced by the refactor; use minimal providers for pure component tests and application providers for workflows. Record unrelated remaining warnings explicitly.
- [x] **AR-607** Validate Markdown links, task IDs, removal/import searches, and `git diff --check`; confirm unrelated changes were preserved.
- [x] **AR-608** Complete the evidence table below, update package statuses, and identify live acceptance or hosted deployment still owned by another plan. Mark this plan Done only when all included tasks and applicable acceptance gates pass.

## 5. Verification matrix and commands

### 5.1 Required behavioral acceptance

| ID | Scenario | Expected evidence |
| --- | --- | --- |
| AT-01 | Clean setup and root forwarding | Frozen install and forwarded commands succeed without deleted directories or mock-server processes |
| AT-02 | CI triggering | A branch containing `/`, a PR to the active target, and contract-only changes select the required checks; actual CI result is recorded |
| AT-03 | Feature/shared boundaries | Allowed composition passes; prohibited alias/relative imports fail the enforcement checks |
| AT-04 | Unified account/access workspace | Both drafts survive tab changes; inactive controls are inert; independent saves share target revision and sibling-busy protection |
| AT-05 | Invalid/no-op submissions | Inline errors focus the first invalid field; invalid/no-op submission sends zero commands and no unwanted notification |
| AT-06 | Duplicate submit and dialog dismissal | One write while pending; dismissal blocked; authoritative completion releases the busy state |
| AT-07 | Stale versions and background reads | Draft/revision preserved, no automatic replay, explicit reload adopts authoritative data |
| AT-08 | Authority loss and scope races | Forbidden/revoked/switched scopes cannot submit; late reads cannot overwrite current authority |
| AT-09 | Global versus Property authority | Delegated users cannot perform global account/Property creation commands; scoped management retains its intended capabilities |
| AT-10 | Committed write and failed refresh | One committed write, one warning, recovery reads only; no duplicated success/error notification |
| AT-11 | Parent validation and hierarchy identity | Floor/Building responses and commands remain tied to the correct parents; inactive-parent restrictions and immutable codes remain intact |
| AT-12 | Permission preservation | Protected Owner, inherited/overlapping grants, ceilings, and unknown returned permission identifiers retain current safeguards |
| AT-13 | URL/filter/navigation behavior | Debounce/IME, invalid filters, paging, Back/Forward, nested parent links, and return targets remain correct |
| AT-14 | Credentials and session changes | Password/creation secrets are cleared according to workflow and absent from cache/feedback; old actor/revision reads do not survive identity changes |
| AT-15 | Production loading | No mocks/fixtures/service-worker asset; login and authenticated routes load with correct lazy recovery and reduced initial dependency totals |
| AT-16 | Shared presentation | Keyboard focus, sticky actions, responsive navigation, dialog restoration, and page semantics pass affected browser/Storybook scenarios |

### 5.2 Commands

Run application commands from `apps`. The `test:ci` command and simplified
`test-e2e` script below become available after AR1; use explicit Vitest commands
for AR0. Reuse installed dependencies for ordinary changes; clean-install
verification uses a separate disposable checkout without deleting user files.

```powershell
yarn install --frozen-lockfile
yarn check-types
yarn lint
yarn vitest run --maxWorkers=1 --minWorkers=1
yarn build
```

Mock browser and Storybook gates after AR1:

```powershell
yarn playwright install chromium --with-deps
yarn test-e2e --reporter=line
yarn build-storybook
yarn playwright test --config playwright.storybook.config.ts --reporter=line
```

At intermediate packages, run the relevant existing suites first: session/cache,
Users/Access workflows, hierarchy acceptance, shared presentation, and navigation.
Run the full basic gate at package closure; repeat broader tests only after new
changes or unresolved failures justify it. Update affected browser expectations
for the selected Chromium project without weakening assertions.

Live acceptance remains tracked by the
[live integration guide](../../integration/live-integration-testing.md) and
the existing integration/administration plans. Run it only with dedicated
credentials, a controlled dataset, and explicit write scope. Mock acceptance
cannot establish real backend authorization, audit atomicity, or database behavior.

## 6. Risks, completion, and evidence record

| Risk | Implementation control |
| --- | --- |
| Removing duplicate authority reads weakens freshness or introduces scope races | Fresh actor/access result, captured-scope validation, revision checks, and AT-08/09/14 |
| Narrow invalidation leaves an authorization-dependent surface stale | Narrow ordinary data changes only; retain conservative access-changing refresh until its complete dependency set is verified |
| Shared form extraction resets drafts or repeats committed writes | Preserve explicit accepted snapshots and separate command completion from refresh recovery; AT-05–10 |
| Module moves introduce cycles or accidental eager dependencies | Small extraction commits, enforced interfaces, cycle checks, and entry dependency comparison |
| Lazy imports weaken error recovery or focus behavior | Preserve route boundaries and dialog recovery; exercise loading/failure/close states in browser tests |
| Tooling cleanup removes a transitive but supported consumer | Search production source, tests, stories, generators, scripts, and documentation before removal |
| A local pass is reported as CI/live/deployment acceptance | Separate evidence categories and mark unexecuted gates as pending |

### 6.1 Package evidence

Fill this table during implementation. Do not copy the initial audit's 521-test
result into a post-refactor acceptance row without rerunning the checks.

| Package | Commit/change reference | Checks and results | Remaining issues | Status |
| --- | --- | --- | --- | --- |
| AR0 | `5ed85ef` source; [AR0 evidence](../../evidence/frontend-architecture-hardening-verification.md) | Type/build passed; 521 tests/51 files passed; three production route captures | Known lint failure and warnings recorded; no AR0 blocker | Done |
| AR1 | Delivery tooling implementation; see verification record | Clean frozen setup, type/lint/build, 521 tests, Storybook build and 13 browser checks passed | Mock suite 107/108; unresolved Chromium tooltip-focus check; GitHub not run | Done |
| AR2 | `427913d`; see AR2 evidence | Type/lint/build/Storybook pass; 523 tests; 33 boundary checks; 13 Storybook browser checks | Full mock run 105/108; all three timed-out cases passed isolated recheck; GitHub/live not run | Done |
| AR3 | `4115498`; see AR3 evidence | Type/lint/build/Storybook passed; 528 tests; 33 boundary checks; 13 Storybook cases; affected browser cases verified across initial and synchronized workspace runs | Known warnings retained; GitHub/live not run | Done |
| AR4 | `bdf1a4a`; authority/cache implementation | 534 tests; 33 boundaries; type/lint/build passed; workspace 13/13 and final hierarchy 5/5 browser checks | GitHub/live/hosting not run | Done |
| AR5 | `8c7a6ca`; production isolation/lazy loading/legacy retirement | 537 tests; 33 boundaries; type/lint/build pass; 19 mock and 13 Storybook cases; production byte and recovery probes | Authenticated gzip overhead recorded; GitHub/live/hosting not run | Done |
| AR6 | Separate implementation commit; see verification section 12 | 537 unit tests, 33 boundary checks, 108 mock browsers, 13 Storybook browsers; type/lint/build/artifact/doc checks passed | Actual GitHub CI execution pending; live/hosting outside this plan | Local acceptance complete; CI pending |

### 6.2 Definition of completion

All AR0–AR6 tasks are implemented with evidence; required local checks and affected
mock browser/Storybook gates pass; applicable CI execution is recorded; boundary,
draft, authority, and production-artifact acceptance is demonstrated. A missing
environment is a blocker for that gate, not a pass. Any scope reduction must be
explicitly approved and recorded before closing this plan.

Completion certifies the included frontend hardening work. It does not close
pending authenticated live acceptance in other plans, certify an actual hosting
deployment, or enable business capabilities without released contracts.

### 6.3 Supporting technical references

- [GitHub workflow filter syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#filter-pattern-cheat-sheet): branch patterns and repository-relative paths.
- [TanStack Query invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation): targeted stale marking and active-query refetch.
- [TanStack Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation): preserve query signals through the transport boundary.
- [Vite environment constants](https://vite.dev/guide/env-and-mode): compile-time development/production branches and public build-time variables.
- [Playwright browser installation](https://playwright.dev/docs/browsers): bundled Chromium versus separately installed branded channels.
