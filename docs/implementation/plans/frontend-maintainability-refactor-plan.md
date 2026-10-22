# Frontend maintainability refactor — implementation checklist

- Review date: 2026-10-21; latest execution: 2026-10-22.
- Status: R0–R7 and final acceptance locally complete; actual GitHub CI pending.
- Baseline: `bcaca131536add13087d8bd488ff348bd2bf9076`, branch `main`, clean working tree.
- Runtime: Node 24.16.0; Yarn Classic 1.22.22; runnable application `apps`.
- Approach: incremental refactoring of the existing React/Vite application.
- Current execution scope: R7 only; implementation and local acceptance complete. R0/R1 were delivered in `c83c767`, R2 in `1ba6d83`, R3 in `fdae69d`, R4 in `fda59bd`, R5 in `e8af537`, R6 in `e4029dc`.

This follows the [earlier architecture-hardening plan](frontend-architecture-hardening-plan.md).
Preserve its completed tasks and historical evidence, including its separate pending
GitHub CI gate. Track this follow-up in the
[maintainability verification record](../../evidence/frontend-maintainability-refactor-verification.md).

## 1. Goal, baseline, and constraints

Reduce duplicated authority coordination, correct demonstrated helper/tooling defects,
and clarify feature ownership without adding a framework or generic CRUD engine.
Current frontend source defines behavior; released backend contracts and DEC-074
define business rules and authority. Dated contract snapshots are supporting evidence.

The architecture review recorded typecheck/lint/build/artifact passes, 33 boundary
checks, and 537 tests across 56 files. Those are prior-review results, not a fresh
pre-change run for this execution. The evidence record distinguishes them from
implementation validation. Existing warnings include React `act(...)` and outdated
Browserslist data.

### Fixed constraints

- Preserve released HTTP routes, payloads, business rules, and authorization policy.
- Preserve global versus Property-scoped authority and protected Owner safeguards.
- Keep numeric hierarchy versions distinct from opaque access revisions.
- Preserve Vietnamese product copy, tokens, accessibility, drafts, and URL behavior.
- Preserve non-secret drafts after conflicts and failed authority checks.
- Keep committed writes successful when follow-up reads fail; recovery never repeats them.
- Retain feature boundaries, narrow collaboration interfaces, and shared primitives.
- Exclude framework migration, new business modules, backend/deployment changes, and broad dependency upgrades.

## 2. Sequence and internal interfaces

Execute in order; separate correctness changes, file moves, and controller extraction
into reviewable batches. A checklist item requires implementation and relevant evidence.

| Phase | Outcome | Dependency | Status |
| --- | --- | --- | --- |
| R0 | Baseline and tracking | None | Complete |
| R1 | Authority and response identity | R0 | Locally complete |
| R2 | Correct shared pagination | R1 | Locally complete |
| R3 | Working component generator | R2 | Locally complete |
| R4 | Controller/presentation ownership | R3 | Locally complete |
| R5 | Single Property route interpretation | R4 | Locally complete |
| R6 | Typed query keys and matching | R5 | Locally complete |
| R7 | Tooling, documentation, final acceptance | R6 | Locally complete |

Internal decisions:

- HTTP interfaces remain unchanged.
- Keep `PropertyContext.revalidateAuthority()` and compatibility `revalidate()`.
  Scoped Access editors use the existing authority result with the additive
  `errorScope: 'caller'` option; global editors freshly verify global authority.
  Authority reads adopt validated results only. Default calls and explicit context
  reload retain context-wide errors; editor failures stay editor-owned.
- Pagination uses one ordered sequence of numbers and ellipsis markers.
- Selected Property route contexts use a typed `target`, replacing `future`.
- Query keys preserve runtime tuples and actor/revision prefixes; strengthen types/matchers.
- Controller extraction preserves route-facing components and their props.
- Existing lint/typecheck commands aggregate application and maintained tooling checks.

## 3. Implementation checklist

### R0 — Baseline and regression boundaries

- [x] **R0-01** Record branch, HEAD, working tree, Node, and Yarn before implementation.
- [x] **R0-02** Reconfirm findings in source and distinguish already delivered hardening from remaining work.
- [x] **R0-03** Create this follow-up plan and link it from the documentation index.
- [x] **R0-04** Create a dated evidence record with per-phase results and acceptance boundaries.
- [x] **R0-05** Separate prior-review warnings, fresh failures, and current verification.
- [x] **R0-06** Reuse existing workflow coverage and identify missing identity/race/request-count regressions.

**Exit:** every included finding maps to a phase and acceptance evidence.

### R1 — Consistent authority validation

Properties owns response identity; Property context coordinates scoped authority;
Access retains editor capability and grant-ceiling policy.

- [x] **R1-01** Validate the requested Property identity in `getPropertyAccess` using existing identity parsing.
- [x] **R1-02** Reject mismatched responses as invalid contract data before cache adoption.
- [x] **R1-03** Replace independent scoped Access actor/access reads with `context.revalidateAuthority()`.
- [x] **R1-04** Retain explicit fresh global-authority checks for global Access workflows.
- [x] **R1-05** Require an active actor and matching actor identity in both paths.
- [x] **R1-06** Reject actor, Property, scope-kind, and authorization-revision changes during validation.
- [x] **R1-07** Preserve authority return semantics for global actors within selected Properties.
- [x] **R1-08** Keep capability, protected Owner, and grant-ceiling policy in Access.
- [x] **R1-09** Preserve single-owner feedback, mounted drafts, and explicit recovery.
- [x] **R1-10** Cover wrong Property identity, replaced/inactive actors, scope switches, revision mismatch, and capability loss.
- [x] **R1-11** Verify one explicit actor read per stable authority pass; invalid/no-op submissions make no authority reads or writes.

**Exit:** wrong-Property data cannot enter the requested cache; obsolete authority
cannot enable writes; Property authority cannot enable global Users administration;
no duplicate notifications or automatic mutation retries. Editor authority failures
must preserve mounted drafts. Context reload retains its existing error surface.

### R2 — Shared pagination

- [x] **R2-01** Produce and render one ordered page/ellipsis sequence.
- [x] **R2-02** Preserve existing page normalization and minimum display-count behavior.
- [x] **R2-03** Include first, last, and current pages exactly once.
- [x] **R2-04** Insert ellipses only between omitted ranges.
- [x] **R2-05** Preserve consumer navigation, callbacks, labels, and disabled previous/next behavior.
- [x] **R2-06** Remove obsolete ellipsis flags after migrating the consumer.
- [x] **R2-07** Test calculations, active-page accessibility, and rendered boundary behavior.

Default ten-page expectations: page 1 → `1, 2, 3, 4, …, 10`; page 5 →
`1, …, 4, 5, 6, …, 10`; page 10 → `1, …, 7, 8, 9, 10`.

**Exit:** exactly one active page; small totals have no ellipses; first/middle/last
cases and previous/next callbacks are correct above the display threshold.

### R3 — Component generation

- [x] **R3-01** Correct the generator's explicit `.cjs` module reference.
- [x] **R3-02** Remove unused imports/parameters and lint-invalid empty scaffolding.
- [x] **R3-03** Preserve shared-component and feature-component destinations.
- [x] **R3-04** Align component, export, and Storybook templates with current conventions.
- [x] **R3-05** Add a noninteractive smoke check using installed generator tooling and a temporary directory.
- [x] **R3-06** Exercise shared and feature destinations.
- [x] **R3-07** Typecheck/lint rendered output using the existing toolchain.
- [x] **R3-08** Clean temporary output on success/failure; never leave it in application source.

**Exit:** generation loads and produces usable components without manual lint/type repairs.

### R4 — Controller and presentation ownership

- [x] **R4-01** Move `useAccessScope`, `useCapabilities`, `useMutationFeedback`, and `useEditorAuthority` to focused Access hooks.
- [x] **R4-02** Move `applyServerErrors` to an Access form utility.
- [x] **R4-03** Keep permission controls, confirmation dialogs, and recovery presentation in components.
- [x] **R4-04** Remove controller dependencies on mixed component modules for authority/query coordination.
- [x] **R4-05** Preserve the named onboarding collaboration exports.
- [x] **R4-06** Remove superseded definitions/re-exports after consumer migration.
- [x] **R4-07** Extract feature-owned `useBuildingForm` first.
- [x] **R4-08** Extract `useFloorForm` with the same responsibility boundaries.
- [x] **R4-09** Move draft coordination, submit/reload, parent reads, cache adoption, and navigation handlers into controllers.
- [x] **R4-10** Keep field JSX, dialog framing, and page composition in components.
- [x] **R4-11** Reuse hierarchy draft/command, semantic changes, and shared recovery primitives.
- [x] **R4-12** Preserve explicit parent activity, Floor order, lifecycle, endpoint, and version differences.
- [x] **R4-13** Preserve Property-form and Users-workspace behavior; exclude another form-system migration.
- [x] **R4-14** Extend existing workflow tests only for uncovered behavior.

**Exit:** background reads preserve drafts; invalid/no-op forms send zero writes;
busy forms block duplicates/dismissal; conflicts and refresh failures remain
recoverable; focus restoration and return navigation remain intact.

### R5 — Property route interpretation

- [x] **R5-01** Add selected-route targets for Property detail, Building create/detail, and Floor create/detail.
- [x] **R5-02** Return named Property/Building/Floor identifiers from the parser.
- [x] **R5-03** Remove duplicate pathname splitting and numeric segment indexes from dispatch.
- [x] **R5-04** Replace `future` with the typed target throughout consumers.
- [x] **R5-05** Preserve detached directory/create, missing-scope canonicalization, and contradictory-scope rejection.
- [x] **R5-06** Preserve nested returns and immediate-parent list/filter restoration.
- [x] **R5-07** Replace router converter `any` with an explicit lazy-route module type.
- [x] **R5-08** Replace nested loader selection conditionals with a typed map and explicit dynamic imports.
- [x] **R5-09** Test every Property surface, invalid identifiers, contradictory scope, and deep links.

**Exit:** one URL interpretation owner; existing URLs and route/page catalog responsibilities remain unchanged.

### R6 — Query-key contracts

- [x] **R6-01** Define readonly tuple types for current hierarchy, Users, and Access resources.
- [x] **R6-02** Replace unknown list inputs with existing typed input contracts.
- [x] **R6-03** Add explicit Access factories for users, user detail, member detail, and roles.
- [x] **R6-04** Migrate production callers away from variadic scoped keys.
- [x] **R6-05** Add resource matchers that safely reject unrelated/malformed keys.
- [x] **R6-06** Remove direct positional decoding from refresh-policy consumers, including index 6.
- [x] **R6-07** Centralize tuple interpretation in typed key/matching infrastructure.
- [x] **R6-08** Preserve tuple values, resource names, actor/revision partitioning, and parent identities.
- [x] **R6-09** Preserve conservative actor-wide refresh for authority-changing operations.
- [x] **R6-10** Preserve ordinary profile/hierarchy refresh dependency sets.
- [x] **R6-11** Test matching across actors, revisions, resources, Properties, Buildings, and target users.
- [x] **R6-12** Retain cancellation, feedback aggregation, and secret exclusion.

**Exit:** stronger compile-time guarantees without cache-identity or refresh-behavior changes.

### R7 — Tooling, documentation, and acceptance

- [x] **R7-01** Add tooling typechecking for maintained E2E, Playwright, Vite, and Storybook sources.
- [x] **R7-02** Exclude generated builds, reports, dependencies, and raw templates.
- [x] **R7-03** Add application/tooling scripts; aggregate them under existing `check-types`.
- [x] **R7-04** Lint maintained E2E, configuration, scripts, and generator implementation.
- [x] **R7-05** Scope RTL/Vitest and Playwright lint rules to their respective consumers.
- [x] **R7-06** Retain production architecture restrictions.
- [x] **R7-07** Aggregate required checks under existing `lint`.
- [x] **R7-08** Add `check-generator` to CLI CI.
- [x] **R7-09** Confirm the dormant lint-staged configuration has no consumer, then remove configuration/dependency.
- [x] **R7-10** Remove obsolete Husky/Bash guidance and document actual local/CI commands.
- [x] **R7-11** Update ownership, routing, authority, query-key, and testing guidance.
- [x] **R7-12** Fix introduced warnings; record remaining baseline warnings.
- [x] **R7-13** Validate links, task IDs, removed-import searches, and whitespace.
- [x] **R7-14** Record local and actual GitHub CI results separately.

**Exit:** maintained code participates in explicit checks and documentation matches delivery.

## 4. Verification

Run focused tests after each phase. From the repository root, final combined gates are:

```powershell
yarn check-types
yarn lint
yarn --cwd apps check-boundaries
yarn --cwd apps check-generator
yarn test:ci
yarn build
yarn --cwd apps check-production
git diff --check
```

`check-generator` is introduced in R3; do not treat its current absence as an R0/R1 failure.

Final browser/component acceptance:

- [x] **V-01** Run the full existing mock Playwright suite.
- [x] **V-02** Run existing Storybook browser checks.
- [x] **V-03** Cover pagination above its display threshold.
- [x] **V-04** Cover scoped/global Access, role/member editing, and Users onboarding.
- [x] **V-05** Cover Building/Floor create/edit/lifecycle/conflict/refresh-failure recovery.
- [x] **V-06** Verify deep links, filters, returns, keyboard focus, and busy dismissal guards.
- [x] **V-07** Record actual counts, warnings, and blockers; do not reuse historical counts.

Use unused ports and existing configurations. R0/R1 acceptance runs affected Access
mock browser journeys plus the local type/lint/boundary/test/build/artifact gates.
The full final mock browser/Storybook gate passed locally; actual GitHub CI remains pending.
R2 acceptance uses focused calculation/render tests, the full serial suite, and
Storybook browser checks including ten-page first/middle/last and keyboard/reflow
scenarios at 375/1280 px. Phase evidence does not close the final whole-plan gate.
Live backend writes and hosted acceptance remain outside this plan.

## 5. Completion rules

- [x] **C-01** Every task has implementation/verification evidence.
- [x] **C-02** Authority, pagination, and generator defects have regressions.
- [x] **C-03** Feature boundaries and collaboration interfaces remain enforced.
- [x] **C-04** No unintended API, policy, cache-tuple, or workflow changes.
- [x] **C-05** Combined local gates pass.
- [x] **C-06** Browser and Storybook evidence is recorded.
- [x] **C-07** Actual GitHub CI is verified or explicitly pending.
- [x] **C-08** Unrelated edits are preserved.
- [x] **C-09** Documentation reflects final ownership and commands.
- [x] **C-10** Remaining warnings/deferred acceptance have explicit boundaries.

Mark a phase locally complete after its own applicable acceptance passes. Mark the
whole plan locally complete only after R0–R7 and final acceptance pass. Full completion
also requires actual GitHub CI execution.
