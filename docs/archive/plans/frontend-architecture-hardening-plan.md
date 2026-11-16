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
| F04 | Cross-feature internal imports and shared navigation importing the app catalog are not fully restricted by [ESLint](../../../apps/eslint.config.cjs) | App-owned composition, narrow feature interfaces, and enforceable dependency rules | AR2 |
| F05 | [Building form](../../../apps/src/features/properties/hierarchy/components/building-form.tsx) and [Floor form](../../../apps/src/features/properties/hierarchy/components/floor-form.tsx) repeat draft/reload/lifecycle mechanics | Extract feature-owned hooks while retaining explicit domain checks | AR3 |
| F06 | [Property command authorization](../../../apps/src/features/properties/property/components/property-form.tsx) revalidates the actor before [Property context](../../../apps/src/app/property-context-provider.tsx) revalidates it again | Return one fresh actor/access result for the scoped command | AR4 |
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

## 7. Bottom-up architecture analysis checkpoints

This analysis track reviews the current architecture before proposing further
refactoring. It does not change application source or override the implementation
and acceptance history above. Findings are based on the checked-out source and
current architecture guidance; later phases must recheck their own evidence.

| Phase | Analysis focus | Status | Dependency |
| --- | --- | --- | --- |
| Foundation | Runtime, tooling, entry points, global styling, and boundary enforcement | Complete (2026-10-22) | None |
| Core | Session, actor/access authority, contracts, route identity, and query identity | Complete; D-CORE-01 resolved | Foundation |
| Shared | Reusable presentation, hooks, utilities, and cross-feature mechanics | Complete; D-SHARED-01 resolved | Core |
| Infrastructure | Transport, errors, cache coordination, persistence, and test adapters | Complete; D-INFRA-01 resolved | Core, Shared |
| Application | Startup, providers, routing, shell, and cross-feature composition | Complete | Infrastructure |
| Modules | Auth, Users, Access, and Properties ownership and cohesion | Complete (2026-10-22) | Application, Shared, Infrastructure |
| Business workflows | End-to-end flows, contracts, and cross-module coupling | Complete (2026-10-22); decisions resolved | Modules |

### 7.1 Foundation checkpoint — 2026-10-22

- Reviewed repository documentation, package scripts/dependencies, TypeScript,
  Vite and ESLint configuration, app entry/startup/provider composition, and
  import-boundary enforcement.
- The checked-in architecture decision retains one React/Vite application;
  the current `apps/src` layout and enforced dependency rules are consistent
  with that decision. No Foundation-level stack or structural refactor was
  established by this pass.
- `Core` and `Shared` are analysis categories, not existing source directories.
  Do not create those directories without evidence from the later phases.
- This was a read-only review. No tests or builds were run; historical
  verification records do not establish current execution.

### 7.2 Core checkpoint — 2026-10-22

- `lib/session/session-contract.ts` separates global actor capabilities from
  Property access and exposes a `SessionPort`; `SessionProvider` supplies the
  runtime behavior. `PropertyContext` defines the consumer contract, while the
  app-level provider composes URL scope, session identity, Property reads, and
  fresh authority validation.
- `accessVersion` is used as an opaque authorization revision alongside actor
  identity in query keys and cache ownership. Property access is validated
  against both the selected Property and current actor revision. Global and
  Property-scoped authority remain distinct.
- `lib/api-contracts.ts` combines shared scalar/paging schemas with Property,
  Access, and assignment contracts. Feature APIs and UI consumers across
  Properties, Access, Users, and application composition import from it. This
  is an ownership ambiguity, not evidence of incorrect runtime behavior; the
  API-layer guide says feature API folders own response validation.
- `lib/query-keys.ts` centralizes actor/revision identity and named resource
  factories/matchers, consistent with the state-management guidance. No
  consumer-side tuple-position decoding issue was established in this pass.
- No source changes or tests were run. The current API-layer and state-management
  guides already document the authority and cache contracts; this checkpoint
  records the unresolved ownership question without duplicating those contracts.

#### Core decision D-CORE-01 — API schema/type ownership

- **Context:** A shared module currently contains both generic pagination/identity
  schemas and feature-specific Property, Access, and assignment schemas/types;
  several feature and application consumers import those definitions.
- **Problem:** Centralization supports consistent runtime parsing and current
  cross-feature reuse, while grouping feature-owned contracts in `lib` obscures
  which module owns changes. The source does not establish that this has caused
  a defect.
- **Options:** (A) Keep the shared contract module as the canonical home for all
  schemas/types. (B) Keep neutral primitives there and move domain schemas/types
  to their owning feature, adding only narrow supported interfaces for actual
  cross-feature consumers.
- **Recommendation:** Prefer B incrementally, but only after the Shared and
  Modules reviews map consumers and prove the needed collaboration interfaces;
  do not move or duplicate schemas during analysis.
- **Question:** Should domain-specific API schemas/types remain centrally owned,
  or should each feature own them with narrow cross-feature exports where needed?
- **Status:** Resolved on 2026-10-22. The user chose option B: domain schemas/types
  should be owned by their feature, with narrow cross-feature interfaces where
  required. Contract relocation remains future implementation work and requires
  its own scoped plan; do not change source as part of this analysis checkpoint.

### 7.3 Foundation and Core checkpoint closure

Foundation and Core discovery is recorded above. At that checkpoint, Shared was
the next review phase. The analysis preserves existing module boundaries and
records the resolved D-CORE-01 direction for later consumer mapping. No
implementation refactor is authorized by this analysis record alone.

### 7.4 Shared checkpoint — 2026-10-22

- Reviewed the shared component families, hook/util placement, consumer imports,
  module boundary rules, UI contracts, and existing page-system foundation records.
- Shared `components/ui`, layouts, data-display, and states have concrete
  consumers across application, Users, Access, and Properties. Higher-level
  primitives retain accessible presentation responsibilities; state/query
  presentation does not own fetching or authority. Existing boundary rules
  prevent production shared code from importing app/features and prevent
  presentation components from importing the API client/query coordinator.
- Generic hooks are limited and consumer-focused: disclosure is used by shared
  dialog/form components, pagination by the data-table pagination control, and
  element-size and notification-lifecycle hooks are colocated with their UI
  consumers. This follows locality; no folder move is justified by this pass.
- `OperationalFilters` is a shared component coupled to React Router and to a
  fixed set of URL keys (`q`, `propertyId`, `status`, `from`, `to`) with a
  specific page-reset rule. Repository search found no production consumer.
  This is a speculative/shared-ownership concern, not a user-visible defect.
- Query, form, and operation-feedback infrastructure calls the shared
  notification subsystem. That is an established dependency direction, but
  infrastructure and presentation ownership overlap; assess the full error and
  notification path in the Infrastructure phase before considering separation.
- Existing page-system and operational UI documents provide detailed current
  contracts. `components-and-styling.md` is explicitly marked inherited template
  guidance; prefer the current UI contracts and page handbook over its generic
  component-library suggestions.
- Recommendation: preserve the existing shared component system and avoid a
  blanket extraction/package migration. Keep domain policy with features, retain
  locality for narrowly consumed hooks, and add shared abstractions only after
  more than one concrete workflow establishes common semantics.
- No source changes, tests, or builds were run in this analysis checkpoint.

#### Shared decision D-SHARED-01 — `OperationalFilters` ownership

- **Context:** `components/data-display/operational-filters.tsx` owns selected
  query keys and manipulates React Router search parameters, but no production
  source imports the component.
- **Problem:** Its generic shared location suggests broad reuse while its URL
  behavior encodes a fixed filter contract. Retaining it without a consumer may
  preserve an unsupported abstraction; removing it before checking planned list
  workflows could discard useful intended behavior.
- **Options:** (A) Retain it as a supported shared filter contract and require
  future consumers to use its fixed query semantics. (B) Defer adoption and
  remove or redesign it only after feature/workflow analysis confirms there is
  no released or planned consumer.
- **Recommendation:** B. Do not add consumers or broaden this component during
  analysis; validate expected list filters in Modules and Business Workflows
  before deciding its implementation fate.
- **Question:** Should `OperationalFilters` remain a supported shared contract,
  or should its fate be deferred until concrete feature/workflow consumers are
  confirmed?
- **Status:** Resolved on 2026-10-22. The user chose option B: defer adoption,
  removal, or redesign until Modules and Business Workflows confirm concrete
  released or planned consumers. Do not change the component during analysis.

#### Shared follow-up for Infrastructure

Trace notifications from API/query failures and form/operation feedback to the
store and rendered viewport. Decide whether the current shared-infrastructure to
shared-presentation dependency is a deliberate application contract or warrants
a narrower notification interface; do not split it based only on folder labels.

### 7.5 Checkpoint acceptance and next phase

Shared presentation, hooks, utilities, and mechanics have been reviewed and
recorded. The user resolved D-SHARED-01. Do not change `OperationalFilters`
during analysis; reassess it in Modules and Business Workflows. Infrastructure
is the next phase after this review checkpoint.

### 7.6 Infrastructure checkpoint — 2026-10-22

- Reviewed API route construction, Axios transport/session adaptation, Problem
  Details normalization, bearer token storage, query/cache coordination,
  environment parsing, and mock/test startup boundaries.
- The API path is centralized: `api-routes.ts` builds paths, `api-client.ts`
  applies correlation/authentication headers and cancellation, and `api-error.ts`
  maps HTTP failures. Feature API modules validate successful responses before
  cache adoption. Session endpoints are excluded from automatic refresh; a
  protected request receives at most one refresh/retry, and mutations do not
  retry automatically.
- Session token persistence is explicitly implemented in
  `session/token-store.ts` using `sessionStorage`. `http-session-port.ts`
  validates token and actor responses, shares refresh work, and clears tokens
  on failed refresh/sign-out. Tokens are not used as query identity or feedback
  data. This records implementation behavior, not a conclusion that the chosen
  storage model meets any deployment-specific security requirement.
- TanStack Query policy, named query identities, `SessionCacheBoundary`, and
  request cancellation coordinate actor/revision changes. Query errors suppress
  cancelled/silent/inactive requests and reject stale actor/revision feedback.
  The MSW worker is dynamically enabled only in development before providers;
  tests use the separate `src/testing` host and handlers.
- Query, form, operation, Property-context, and session code directly imports
  notification functions/store from `components/ui/notifications`. This makes
  the notification package a cross-cutting application service as well as a
  rendered UI subsystem. Existing tests deliberately preserve a same-actor
  notification across access-revision changes and clear actor-scoped notices
  on actor switch. Therefore the state-management phrase “scoped to
  actor/revision” needs more precise documentation: cache/error emission is
  revision-aware, while retained notification lifetime is actor-scoped.
- `architecture/error-handling.md` and `development/security.md` identify
  themselves as inherited template guidance but still include obsolete file
  paths and token guidance that does not describe the current `sessionStorage`
  implementation. The current [API-layer guide](../../architecture/api-layer.md)
  and [state-management guide](../../architecture/state-management.md) are more
  accurate for runtime behavior. Recommendation: reconcile those inherited
  guides with current source before using them for future implementation; do
  not infer an auth-storage migration from documentation cleanup.
- Recommendation: keep the current notification store/rendering arrangement
  until a second renderer, non-UI consumer, or independently deployable client
  requires a separate contract. Document the direct dependency and current
  actor-versus-revision semantics; avoid introducing a port solely to satisfy
  a folder-layer ideal.
- No source changes, tests, or builds were run in this analysis checkpoint.

#### Infrastructure decision D-INFRA-01 — notification boundary

- **Context:** Cross-cutting API/query/form/session coordination imports the
  notification store and helpers from a package under `components/ui`, which
  also contains the React notification viewport.
- **Problem:** This keeps feedback implementation simple but couples
  infrastructure to a presentation-owned module path. The current SPA has one
  renderer, and the code does not establish a need for another adapter.
- **Options:** (A) Keep the current notification package as the shared app
  feedback service and document the dependency. (B) Add a neutral feedback
  contract/service that infrastructure calls, with the UI package acting as
  its renderer adapter.
- **Recommendation:** A for the current application; adopt B only when a second
  renderer or non-UI consumer creates a concrete need.
- **Question:** Should infrastructure continue using the current shared
  notification service, or should a neutral feedback boundary be introduced?
- **Status:** Resolved on 2026-10-22. The user chose option A: keep the current
  shared notification service and document its infrastructure dependency. A
  neutral feedback contract remains a future option if a second renderer or
  non-UI consumer creates a concrete need. No source change is made in this
  analysis phase.

#### Infrastructure documentation follow-up

Reconcile inherited error-handling/security guidance with the current transport,
Problem Details, session-token, and notification behavior. Keep any security
posture or server-cookie migration as a separate contract decision; source review
alone does not establish backend support or deployment policy.

### 7.7 Checkpoint acceptance and next phase

Infrastructure discovery is recorded above. The next phase is Application:
startup, providers, routing, shell, and cross-feature composition. It should
preserve the API/session/query boundaries and trace notification rendering
through provider composition. D-INFRA-01 resolves the current notification
boundary; no refactor is authorized by this analysis record alone.

### 7.8 Application checkpoint — 2026-10-22

- Reviewed startup gating, provider order, router creation/lazy loading, route
  and page catalogs, shell/navigation, administration guards, and the app-owned
  Users/Access workspace composition.
- Startup waits for development mock initialization before mounting providers.
  QueryClient is created inside the provider tree; session/cache boundaries are
  nested under the required QueryClient and Session contexts. The application
  root composes unsaved-change protection, Property context, shell, and route
  outlet in one explicit place.
- Routing keeps separate owners for navigation/authorization metadata
  (`route-catalog.ts`), terminal page contracts (`page-catalog.ts`), and lazy
  module loading (`router.tsx`). Existing router tests check registration
  coverage, unique paths, catalog alignment, and lazy loaders. The registries
  require coordinated edits, but no mismatch was established; retaining their
  distinct responsibilities is preferable to merging them into a generic route
  registry.
- App-owned `AdministrationRoute` applies shared route policy and Property
  context state. The `UserWorkspace` composes Users and Access while preserving
  separate commands, mounted drafts, shared revision, and sibling busy guards.
  These are concrete application workflows and conform to the documented rule
  that cross-feature composition belongs in `app`.
- Shell-level sign-out and own-password dialog orchestration remain in the app
  shell/root; feature implementations remain behind their existing route
  loaders. Placeholder route availability remains explicit and does not imply
  an API/backend capability.
- Recommendation: preserve the current composition ownership and catalog split.
  Keep the existing completeness checks when adding routes/pages/loaders; avoid
  extracting another routing abstraction without a demonstrated coordination
  problem.
- No source changes, tests, or builds were run in this analysis checkpoint.

### 7.9 Checkpoint acceptance and next phase

Application composition has been reviewed and recorded. The next phase is
Modules: analyze Auth, Users, Access, and Properties separately for ownership,
cohesion, internal duplication, and the resolved Core contract ownership
direction. Recheck the previously deferred `OperationalFilters` against actual
module and workflow consumers. No implementation refactor is authorized by
this analysis record alone.

### 7.10 Modules checkpoint — 2026-10-22

- Reviewed Auth, Users, Access, Properties, and the Audit placeholder against
  the existing module ownership guide, administration plan, API integration
  plan, and production import graph.
- The production feature dependency graph follows the documented narrow edges:
  Users onboarding consumes `features/access/onboarding.ts`; Access consumes
  the read-only `features/properties/access-reads.ts`; no other cross-feature
  production import was found in `apps/src/features` or `apps/src/app` beyond
  app composition. `users.test.ts` imports the Access adapter only for test
  setup, which the boundary guide explicitly treats as a verification exception.
- Users and Access intentionally have separate list adapters for the same
  released `/api/v1/users` shape: `usersApi.list` powers the global account
  directory, while `accessApi.users` supports standalone/delegated Access
  routes and Property-scoped members. The administration plan and module
  boundary guide document this distinction; consolidating them would risk
  merging separate workflows and is not recommended absent a shared contract
  need.
- A concrete Core-to-feature ownership mismatch remains: `features/users/api/users.ts`
  owns account schemas, but imports `assignmentSchema` and `accessPageSchema`
  from `lib/api-contracts.ts`. Access also imports the shared access contract
  schemas/types there. This conflicts with the resolved D-CORE-01 direction
  that domain API schemas/types be feature-owned with narrow cross-feature
  interfaces. The approved direction is to plan a bounded schema relocation:
  Access owns Access contracts; Users owns account contracts and consumes only
  a narrow Access onboarding/access contract where needed; the global list
  response and assignment representation must each retain one owner without
  creating a broad feature barrel. Exact relocation and compatibility scope
  should be defined in an implementation plan before source changes.
- Properties has a clear internal split: transport/response handling is in
  `api`, Property hierarchy request/response validation in
  `api/hierarchy-contracts.ts`, workflow controllers/recovery in `hooks`, and
  presentation in `components`. Its Access collaboration exports only reads;
  Property commands remain Property-owned. No evidence supports another
  abstraction or feature split in this checkpoint.
- Auth currently contains the login form and focused test; session lifecycle
  and tokens remain in `lib/session` as recorded in earlier checkpoints.
  `features/audit/components/audit-unavailable.tsx` is intentionally a
  placeholder. The administration plan confirms that no released Audit read
  contract is available, so do not invent a transport adapter or workflow.
- Production searches found no consumer of `OperationalFilters` in `features`
  or `app`. This confirms no current production module consumer; its fate stays
  deferred until Business Workflows and planned/released filter contracts are
  checked, per D-SHARED-01.
- Recommendation: preserve current feature boundaries and application
  composition. Carry forward the D-CORE-01 schema ownership as a concrete
  future implementation slice; do not combine Users and Access adapters or
  generalize feature APIs. Keep Audit unavailable until a read contract is
  approved.
- No source changes, tests, or builds were run in this analysis checkpoint.

### 7.11 Checkpoint acceptance and next phase

Modules analysis is recorded. No additional architecture or business decision
was required to complete this source review. The final planned analysis phase is
Business Workflows: trace representative end-to-end workflows across routes,
authority, query/cache identity, feature collaboration, drafts, writes,
recovery, and feedback; verify planned consumers of `OperationalFilters`; and
reconcile findings against existing specifications and evidence without
duplicating them. No implementation refactor is authorized by this analysis
record alone.

### 7.12 Business Workflows checkpoint — 2026-10-22

- Traced representative account administration, account/access composition,
  Property hierarchy, and deferred Audit paths against route guards, feature
  adapters, query identity, draft/recovery controllers, and existing workflow
  plans. The existing administration and API-integration plans remain the
  detailed workflow sources; this checkpoint records only architectural
  reconciliation and gaps.
- Users detail loads the account under actor/account identity, holds both
  Account and Access panels mounted across tabs, coordinates the shared target
  revision and sibling busy state, and commits account writes separately from
  access writes. Route scope and return context are preserved. This matches
  the documented workflow and avoids a cross-feature combined write.
- Property hierarchy lists include actor, Property/parent and filter inputs in
  query identity; feature-owned hooks validate URL filters and preserve unrelated
  route state. Search/filter changes reset paging. Forms accept new values only
  through explicit reload or committed writes; recovery refreshes reads without
  replaying a committed create. This is a coherent workflow-specific
  implementation and does not establish a need for a generic filter hook.
- `OperationalFilters` has no production consumer. Property workflows instead
  use `features/properties/hooks/use-hierarchy-filters.ts` and a local
  presentation component, with IME-aware debounced search and `q/status/page`
  semantics. Audit's future workflow plan describes actor, Property, action,
  resource, outcome, time-range, and workflow-reference filters, but expressly
  defers that workflow until an approved read contract exists. The component's
  current `q/propertyId/status/from/to` contract is therefore not yet a
  confirmed fit. Keep D-SHARED-01 deferred until the Audit contract is defined;
  then either adapt a proven compatible consumer or retire/rebuild the
  abstraction based on that contract.
- A discrepancy requires a user decision before implementation: the
  administration plan says A01 is shared by Users and the global Access target
  list with one cache identity and adapter. Current source has `usersApi.list`
  plus `usersKeys.list` in Users, and `accessApi.users(null, ...)` plus
  `accessKeys.users(..., null, ...)` in Access. Both call `/api/v1/users`, but
  parse through `accessPageSchema`; their cache keys differ. The module-boundary
  guide separately says Access retains its directory adapter. This review
  confirms the divergence but cannot establish whether source or historical
  guidance reflects the intended settled contract.
- No evidence in the reviewed flows justifies a generic workflow engine,
  combined Users/Access mutation, cross-feature state store, or broad shared
  query abstraction. Keep existing feature workflow ownership and app-level
  composition. Carry the D-CORE-01 schema relocation as a separate bounded
  implementation slice after the adapter ownership question is resolved.
- No source changes, tests, or builds were run in this analysis checkpoint.

#### Business workflow decision D-BW-01 — shared A01 list adapter and cache

- **Context:** The administration plan, section 7.1 of
  `missing-api-integration-plan.md`, specifies one A01 adapter/cache identity
  for the global Users and Access target lists. `module-boundaries.md` says
  Access retains its adapter, and current source implements separate adapters
  and query keys for both consumers of `/api/v1/users`.
- **Problem:** Keeping two adapters/keys duplicates contract parsing and
  prevents the documented shared cache identity. Converging them changes the
  module ownership contract and must preserve Access's Property-scoped member
  list, which is a distinct operation/scope.
- **Options:** (A) Share the global A01 adapter and cache identity between
  Users and Access while keeping Property members Access-owned. (B) Keep
  separate global adapters and cache identities, then update the implementation
  plan to match intentional ownership.
- **Recommendation:** A, because it matches the operation-coverage plan and
  avoids duplicate representations for the same global read; keep the
  Property-scoped member adapter distinct. Verify global authorization and
  query invalidation semantics in the implementation slice.
- **Question:** Should the global Users and Access target lists share the A01
  adapter/cache identity, with Property member reads remaining Access-owned?
- **Status:** Resolved on 2026-10-22. The user chose A: share the global A01
  adapter/cache identity between Users and Access; Property-scoped member reads
  remain Access-owned. Implement this only after confirming the narrow feature
  collaboration surface and preserving actor/scope-aware invalidation.

#### Business workflow decision D-BW-02 — future `OperationalFilters` disposition

- **Context:** The component has no production consumer. Property workflows
  own a distinct `q/status/page` contract; a future Audit plan describes richer
  filtering but has no approved/released read endpoint or settled URL contract.
- **Problem:** Keeping the component indefinitely preserves an unused
  abstraction; removing it now may discard a potentially reusable primitive
  before Audit's contract exists. Its current keys do not establish that it
  meets the future Audit scope or validation requirements.
- **Options:** (A) Keep deferring the component's fate until an Audit read
  contract defines compatible filter semantics. (B) Remove the unused
  component/helpers now and build a new consumer-specific filter if a future
  released workflow requires it.
- **Recommendation:** A, to avoid speculating about the future Audit URL/API
  contract. Do not use the current component as Audit contract evidence.
- **Question:** Should `OperationalFilters` remain deferred until the Audit
  read contract is approved, or should the unused abstraction be retired now?
- **Status:** Resolved on 2026-10-22. The user chose A: keep the component's
  fate deferred until an Audit read contract establishes compatible filter
  semantics. Do not adopt it for Audit before then.

### 7.13 Analysis completion checkpoint

All planned bottom-up analysis phases are now complete: Foundation, Core,
Shared, Infrastructure, Application, Modules, and Business Workflows. The
decisions above are resolved and incorporated into the roadmap below. No source
refactor has been performed or is authorized by this analysis record alone.

### 7.14 Refactoring roadmap — proposed implementation slices

This roadmap follows confirmed decisions and keeps source changes incremental.
Each slice requires its own implementation authorization/checkpoint; this plan
does not itself authorize source edits.

| Slice | Scope and outcome | Dependencies / guardrails | Status | Acceptance evidence |
| --- | --- | --- | --- | --- |
| R1 — Contract ownership map | Inventory every import from `lib/api-contracts.ts`; classify neutral primitives versus Property, Access, and Users contracts; define narrow feature collaboration exports and an import migration map. Update ownership docs only after the map is reviewed. | D-CORE-01; D-BW-01; D-R1-01. Keep generic UUID/integer/page/list primitives in shared infrastructure. Do not duplicate runtime schemas or change API behavior. | Complete (read-only inventory; decisions recorded) | Complete consumer inventory; boundary-compatible dependency map; no source moved in this slice. |
| R2 — Feature-owned API contracts | Move Property contracts to Properties, Access/assignment contracts to Access, and account request/response contracts to Users. Keep neutral scalar/paging and query-identity input types in `lib`; define a narrow Property-context consumer projection there, mapped from feature API documents by app composition. Expose assignment and global directory read contracts through narrow Access collaboration interfaces required by Users. | R1. Preserve schema validation, exported inferred types, error privacy, field semantics, and all released HTTP payloads/statuses. Keep Audit unavailable. | Implemented; validation not run | Source reference and boundary review completed; run focused type/build checks, affected adapter/component tests, and boundary validation in a separately approved verification step. |
| R3 — Shared global A01 read | Make Users and global Access target lists call one A01 adapter and use one actor/input cache identity. Keep Property-scoped A08 member reads as Access-owned and separately keyed. Update invalidation and documentation to reflect the confirmed ownership. | R2 and D-BW-01. Do not conflate global users with Property membership; preserve capability guards, page/search inputs, cancellation, return context, and list display contract. | Implemented; validation not run | Source reference review completed; run focused tests proving both screens reuse A01 cache data and refresh correctly after relevant mutations, confirm Property member keys/results remain distinct, and run boundary check in a separately approved verification step. |
| R4 — Documentation and inherited guidance reconciliation | Align `module-boundaries.md`, API/state guides, project structure, and inherited error/security guides with the implemented ownership and current runtime behavior. Keep the Audit filter contract explicitly deferred until a released read API defines query semantics. | R2–R3; no security/storage migration inferred from stale docs. | Implemented; documentation validation not run | Source-to-doc review completed; run documentation checks and verify relative links in a separately approved validation step. |
| R5 — Final architecture acceptance | Review resulting dependency graph, query ownership, feature collaboration, and affected end-to-end account/access workflows. Record actual verification and unresolved rollout gates in the existing evidence system. | R1–R4 complete; preserve separate authenticated live/backend gates. | Static review complete; executable verification pending | Source review completed. Type, lint/boundary, unit/integration, build, browser, documentation-link, authenticated live, CI, and hosting gates were not run in this phase. Select and run appropriate local gates before treating implementation acceptance as complete. |

R1's read-only import map is complete and the Property-access owner is resolved
below. R2 source changes were authorized and implemented on 2026-10-22. R2
preserved released requests and responses and left A01 adapter/cache consolidation
for the separately tracked R3 slice, now implemented below. Validation has not
been run; no test, type, build, or lint result is claimed here.

R3 source changes were authorized on 2026-10-22. The global Users list and
global Access list now share the Access-owned A01 adapter and the `users` query
identity keyed by actor revision and list input. Property-scoped member reads
remain Access-owned with their existing Property-scoped adapter and keys.
Validation has not been run; no test, type, build, or lint result is claimed.

R4 documentation changes were authorized on 2026-10-22. Current API and state
guides now reflect R2/R3 ownership and shared cache identity. The inherited error
and security guides now describe existing frontend behavior rather than template
recommendations. The `OperationalFilters` story is explicitly not an Audit filter
contract; Audit filtering remains deferred. No security/storage or business API
behavior changed. Automated documentation validation has not been run.

#### R5 static architecture acceptance review — 2026-10-22

Source and documentation review completed against R2 commit `d93d47c`, R3 commit
`26a4bfe`, and R4 commit `af40a04`:

- **Feature boundaries:** Production cross-feature access remains limited to the
  configured collaboration surfaces. Users reaches Access onboarding and global
  directory contracts/adapter through narrow files; Access reaches Property
  discovery through `properties/access-reads.ts`. The app composes feature reads
  for Property context. No broad feature barrel or reverse Properties-to-Access
  dependency was introduced in the reviewed changes.
- **Contract ownership:** Shared API contracts retain neutral primitives and
  list/query identity inputs. Property and Access response schemas live under
  their owners; Users account request/response schemas remain with Users. The
  shared Property context uses its consumer projection.
- **Global and scoped reads:** Users and global Access call the same
  `listGlobalUsers` A01 adapter and use the same actor/revision/list-input key.
  Profile refresh matching recognizes that shared `users` resource; actor-wide
  Access/account refresh remains scoped to the acting actor. Property member
  reads retain the Access adapter and Property-specific key.
- **Workflow/API compatibility:** The reviewed source changes retain the A01
  route, list parameters, cancellation signal, response projection, route
  composition, Property member read path, and existing mutation ownership. This
  is a source review only; it does not establish runtime or released-backend
  behavior.
- **Audit and rollout:** Audit remains an unavailable placeholder with no released
  read API. `OperationalFilters` remains a Storybook-only example and is not an
  Audit contract. No business API or token-storage decision was changed.

Executable acceptance remains outstanding. No tests, type checks, lint/boundary
checks, builds, browser runs, documentation-link checks, authenticated live
integration, GitHub CI, or hosting checks were run for R2–R5. In particular,
source review cannot confirm the merged TypeScript graph or that both mounted
views actually reuse one runtime cache entry. Keep those claims pending until the
corresponding gates are explicitly selected and run; retain live/backend, CI, and
hosting gates as separate evidence.

#### R1 contract ownership inventory — source snapshot 2026-10-22

Production files importing `lib/api-contracts.ts` are grouped below. Test and
MSW fixture imports are intentionally separated because they are verification
composition, not production dependency requirements.

| Consumer group | Current consumers | Contracts currently pulled from `lib` | Target ownership / note |
| --- | --- | --- | --- |
| Neutral utilities | `lib/query-keys.ts`; route and navigation parsers in `app/routes/app/users.tsx`, `features/properties/lib/property-navigation.ts` | `ListInput`, `HierarchyListInput`, `uuidSchema` | Keep UUID and typed list-input/query-key identity primitives in `lib` so shared query mechanics do not import a feature. Feature APIs still own wire-response and request validation. |
| Property workflows | `features/properties/api/{properties,hierarchy-contracts}.ts`, `components/{property-detail,property-form,property-list}.tsx`, `hooks/use-property-command.ts` | Property response/page, hierarchy API inputs, shared primitives | Properties owns Property, Building, Floor and hierarchy API contracts. |
| Application Property context | `app/property-context-provider.tsx`, `lib/property-context.tsx` | `Property`, `PropertyAccess`, `uuidSchema` | App composes the selected Property and effective access. The context should expose a narrow consumer projection from `lib`, mapped by app composition from feature-owned API documents; do not make shared context import a feature or define a second runtime response schema. Exact authority API owner is pending D-R1-01. |
| Access workflows | `features/access/api/access.ts`, hooks, editor/list components, and Access policy/form libraries | Access user/role/capability, assignment, PropertyAccess, list and write contracts; shared primitives | Access owns Access API schemas and inferred domain types, except the cross-feature Property-access contract pending D-R1-01. |
| Users workflows | `features/users/api/users.ts`, `components/user-list.tsx`, `components/onboarding-assignment.tsx` | Account schemas plus Access assignment/user-list/role types and list input | Users owns account request/response contracts. Use the narrow Access surface for assignment and the shared A01 list contract; no broad Access barrel. |
| Verification composition | `apps/src/testing/mocks/access-{fixtures,handlers}.ts` and excluded tests | Access fixtures and response/request shapes | Update only as part of the owning contract migration; production rules do not justify importing testing fixtures. |

The shared contract module currently contains neutral primitives together with
Property, Access, and account-adjacent contracts. The scan also confirms
application composition consumes feature response types directly in Property
context. No files or imports were changed during this inventory.

#### R1 decision D-R1-01 — Property access response ownership

- **Context:** `features/properties/api/properties.ts` parses the response from
  `GET /api/v1/properties/{propertyId}/access` with `propertyAccessSchema` from
  `lib/api-contracts.ts`, then exports `getPropertyAccess` through
  `features/properties/access-reads.ts`. The application Property-context
  provider consumes that function and the `PropertyAccess` type. The response
  carries role, grants, effective capabilities, access revision, and global
  access state, so it is an Access authority document even though its HTTP path
  is Property-nested.
- **Problem:** Feature-owned schemas/types require a clear owner. Keeping the
  contract under Properties preserves the existing narrow import direction but
  assigns Access authority semantics to the Properties feature. Moving it to
  Access clarifies domain ownership but requires app composition to consume an
  Access authority-read surface while Properties retains only Property identity
  and discovery reads.
- **Options:** (A) Access owns the schema, type, and adapter for the Property
  access authority endpoint; app composes that read with Properties reads.
  Properties' `access-reads.ts` remains limited to Property discovery/detail.
  (B) Properties owns this cross-feature read contract as the documented
  collaboration boundary and exports its schema/type with the adapter; Access
  continues consuming that narrow surface.
- **Recommendation:** A, because the payload and endpoint define effective
  Access authority; preserve Properties as the owner of Property identity and
  discovery. Keep the app as the composition point and avoid importing
  application code from either feature.
- **Question:** Should Access own the Property access authority schema/type and
  adapter, with the app composing it alongside Properties reads, or should
  Properties retain ownership as the existing narrow collaboration surface?
- **Status:** Resolved on 2026-10-22. The user chose A: Access owns the
  Property-access authority schema/type and adapter; the app composes it with
  Properties reads. Properties' collaboration surface remains for Property
  discovery/detail. Preserve this ownership in R2; do not make shared context
  import a feature.
