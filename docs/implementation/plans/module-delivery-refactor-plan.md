# Module delivery refactor: implementation plan

| Metadata | Value |
| --- | --- |
| Type | plan |
| Status | delivered 2026-11-29; directions approved by the owner on 2026-11-29 ("Decisions") |
| Owner | Binh Vo |
| Authority | [new module standard](../../architecture/new-module.md), [module boundaries](../../architecture/module-boundaries.md), [ADR-004](../../architecture/adr-004-feature-local-command-hooks.md) |
| Last reviewed | 2026-11-29 (trace of the Tenant and Contract deliveries) |

Meter/Service, Invoice/Payment/Debt and Dashboard/Reports are still placeholders. Tenant and
Contract show what each new module costs today. This plan removes the repeated parts of that
cost before the next module starts, without changing any screen or API behavior.

## Findings

Evidence: the Tenant delivery (`3102c4d`–`25a0696`) and the Contract delivery (`785b5fe`,
101 files, about 14,000 added lines).

| Stage | Today | Problem |
| --- | --- | --- |
| API contract | Routes in `lib/api-routes.ts`, handwritten Zod in `<name>-contracts.ts` | Only administration operations are checked against the OpenAPI snapshot (`lib/administration-contract.test.ts`). Rooms, Tenants, Contracts, Deposits and Audit are excluded, and their schema tests use handwritten fixtures, so backend drift is not caught |
| Writes | Nine `use-*-command` hooks | Each copies the same mechanics: the duplicate-submit guard, the phase state, the authority re-check through `revalidateAuthority`, `isUncertain` (three copies, one in `lib/idempotency.ts`), the `retryAt` countdown (four copies) and the `useOperationFeedback` and invalidation wiring. Contract alone has 312 lines |
| Routing | `route-catalog`, `page-catalog`, `appRouteModules` in `router.tsx`, and one dispatcher per module | A path is written three times: in the catalog, in `useMatch('/app/tenants/new')` in the dispatcher and in `<name>-links.ts`, against the rule in `new-module.md`. The "choose a Property" and "invalid id" branches are copied between `tenants.tsx` and `contracts.tsx`. `users.tsx` wraps itself in `AdministrationRoute` although `CatalogGuard` already guards it. All pages of a module share one chunk |
| Feature dependencies | Allowlist in `architecture-boundaries.cjs` | Tenants↔Contracts and Properties↔Contracts import each other (`contract-reads.ts` one way, `tenant-reads.ts` and `room-reads.ts` the other) |
| i18n | `lib/i18n/resources.ts` imports every namespace of both languages | 157 KB of locale JSON sits in the entry chunk (`index`, 297 KB), and each module adds about 40 KB |
| Tests | Workflow tests in `src/app/__tests__` | Audit has 1,572 lines and Contract 1,429. The suite times out above 50% of the cores, and every module adds another file this size |
| Docs | `new-module.md`, ADR-004, `module-boundaries.md`, `CLAUDE.md` | They still describe Access `useMutation` and `use-mutation-feedback`, which no longer exist, and "four placeholder modules", where three remain |

Kept as they are: the actor and revision scoped query keys, Zod parsing at the API boundary,
`sendCreate` idempotency, lint-enforced boundaries, `CatalogGuard`, vendor chunks and the CSP.

## Decisions

Owner decisions of 2026-11-29:

1. **API contract:** keep the handwritten Zod schemas (they carry lossless money parsing, trimming
   and localized messages) and check every module's routes and schemas against the OpenAPI
   snapshot. Code generation is not adopted.
2. **Writes:** move the shared write mechanics into `lib`. Module hooks keep only their policy:
   capability, scope, refresh set and outcome mapping. This amends ADR-004.
3. **Routing:** each page registration has its own lazy page. A shared layout handles the
   Property scope and invalid identifiers. Links are built from the catalog paths.
4. **Also in scope:** loading locale namespaces per module, one-way feature dependencies, and
   splitting the large workflow tests.

## Groups

Each group is one or more commits on `refactor/module-delivery`. Tests run once at the end of
each group.

### 1. Contract checks for every module

Delivered 2026-11-29.

- `src/testing/openapi-contract.ts` holds the checks: `describeOpenApiContract`,
  `operationOwner` and `withStatus`. `lib/administration-contract.test.ts` uses it.
- Rooms, Tenants, Contracts (with Deposits) and Audit each have `api/<name>-openapi.test.ts`.
  Request schemas must send every required field and nothing undeclared. Response schemas must
  read only declared fields and may insist only on required ones. Nested components are
  followed from the snapshot, and preprocessed or wrapped schemas are unwrapped.
- `operationOwner` assigns each snapshot path to one module by its segments. A path no module
  claims falls to administration, so a new backend route fails until a module claims it.
- Result: no drift against `openapi-2026-11-29.json`. A test with injected undeclared, unsent
  and nested fields fails as expected.
- The `shortcut:` for `POST /users/refresh` stays until the backend declares its 200 response
  (backend finding B1). Query parameters and enum values are not compared.

### 2. Shared write mechanics

Delivered 2026-11-29.

- `lib/write-command.ts` adds three hooks:
  - `useAuthorityCheck` replaces six copies of the authority re-check.
  - `useRetryCountdown` replaces four copies of the 429 countdown.
  - `useWriteCommand` provides the duplicate-submit guard, the phase, uncertain-create
    locking with `resend`, quiet failure kinds, `exclude` for records that are no longer
    readable, and `repeatable` writes.
- `lib/idempotency.ts` exports `isUncertainOutcome`; the two module copies are gone.
- The Contract and Tenant create and write hooks are rebuilt on `useWriteCommand`.
  `use-tenant-write` keeps only the Tenant authority rule and the refresh exclusion.
- `use-property-command`, `use-user-create-command` and `useUserCommand` keep their run loops,
  because they own field-error mapping and staged failures. They use the shared authority
  check and countdown.
- `lib/write-command.test.tsx` covers:
  - a duplicate submit;
  - a lost capability, another Property, or no access before the write;
  - an uncertain create that locks and resends the same work;
  - a retryable server failure of a versioned write;
  - the 429 countdown;
  - quiet failures;
  - a refresh failure after a committed write;
  - repeatable writes with an excluded refresh.
- The Properties check still reads the selected Property without matching `scope.propertyId`,
  as before; this is marked as a `shortcut:` in the hook.
- ADR-004, `new-module.md`, `module-boundaries.md` and `CLAUDE.md` are updated.

### 3. One-way feature dependencies

Delivered 2026-11-29.

- Dependencies follow Properties ← Tenants ← Contracts. `contract-reads.ts` and the
  `tenants:contracts` and `properties:contracts` allowlist entries are removed.
- The Tenant Contracts tab moved to `contracts/components/tenant-contracts-tab.tsx`. It now
  uses the Contract status values instead of a copied list. The Tenant reads it needs,
  `useTenantContracts`, stay in Tenants and are exposed through `tenant-reads.ts`. The Tenant
  header still uses the same hook, so the header and the tab share one query each.
- `TenantDetail` takes a `contractsTab` slot.
- Room detail reads a `RoomRelatedProvider` context, because it also renders inside the
  workspace drawer three components down.
- The Tenant and Property routes fill both slots.
- Four new boundary probes: Contracts may read Tenant and Room reads; Tenants and Properties
  may not import Contracts.
- The tab still uses `tenants:` message keys, because it renders only on the Tenant page.

### 4. Page-level routing

Delivered 2026-11-29 for Tenants, Contracts, Users and Audit
([ADR-008](../../architecture/adr-008-page-level-routing.md)).

- Paths and links:
  - `config/paths.ts` holds `appPagePaths` and `appHref`. Features may import `config`;
    they may not import the `app` catalogs, so the paths moved there.
  - The route catalog, the page catalog and the Tenant, Contract and Users link helpers read
    from it.
  - The Users tab check uses `matchPath` instead of a regular expression.
- Pages and layouts:
  - Each page registration has its own loader. The `tenants.tsx`, `contracts.tsx`,
    `users.tsx`, `audit.tsx` and `audit-layout.tsx` dispatchers are replaced by one file per
    page under `app/routes/app/<module>/`.
  - `PropertyScopedLayout` holds the "choose a Property" and invalid-id states for Tenants
    and Contracts.
  - Users and Audit no longer wrap themselves in a second `AdministrationRoute` inside
    `CatalogGuard`.
- Properties keeps its dispatcher. `propertyRouteContext` also serves the switcher, the
  Property context and return links. This is marked as a `shortcut:` in the page catalog,
  and `property-links.ts` still writes its own paths.
- Tests: the router tests check that every page lazy-loads its own module, that page paths
  sit under their module path and that `appHref` builds links. The manual test routers
  mount the new page files under `CatalogGuard`.
- Verification of 2026-11-29:
  - `yarn test:ci`: 1,388 of 1,389 passed. The first open of the Contract detail in
    `contract-workflows` is now a cold import of its own page module, so that assertion
    waits up to 5 s.
  - Build and `check-production` pass, with 98 files instead of 68.
  - Mock Playwright for Tenants, Users, Audit, the shell, the remaining surfaces and
    administration: 88 of 89 passed.
  - The failure, `application-shell` "manager can view business placeholders", also fails
    on the commit before this group. The fixed Manager role now shows the Audit link that
    the spec expects to be hidden.

### 5. Locale namespaces per module

- `resources.ts` keeps type-only imports, so `MessageKey` is unchanged. At runtime, `common`,
  `app`, `auth` and `validation` load with the app. Module namespaces load with a small
  i18next backend that calls `import()` with the language and namespace, so no dependency is
  added.
- Each route declares its namespaces. The route's `lazy` loads them before the page renders,
  so no text renders before its namespace has loaded.
- Only the active language loads. `resources.test.ts` already requires `en` and `vi` to have the
  same keys, so falling back to Vietnamese never needs a second request.
- Test setup loads every namespace synchronously.
- Done when no module namespace is in the entry chunk. Record the entry-chunk size before and
  after.

Delivered 2026-11-29.

- `resources.ts` exports `coreResources` (the four shell namespaces), `moduleNamespaces` and
  the `Catalogs` type. `MessageKey` is unchanged.
- `lib/i18n/instance.ts` adds a backend over `import.meta.glob` of the module catalogs and
  `loadNamespaces`, which rejects when a namespace failed so the route shows its error state.
  `createAppI18n` starts from the catalogs the app has loaded.
- The router's `moduleNamespaces` map loads Property, Tenant and Contract text together, since
  those pages embed each other's sections; Users and Audit load their own namespace with
  `access`. The own-password dialog loads `users` with its chunk.
- Validation keys are checked with `appI18n.exists` instead of the static catalog.
- Test setup adds every catalog of both languages; `testing/locale-catalogs.ts` reads them.
- Differences from the plan:
  - Vietnamese stays the fallback language, so an English session also fetches the Vietnamese
    catalog of each namespace it loads.
  - `access` (1.2 kB per language) is merged into the entry chunk by the existing
    `experimentalMinChunkSize: 3500`; it still loads through the backend. Every other module
    catalog is its own chunk.
- Entry chunk: 289.4 kB (102.4 kB gzip) before, 178.6 kB (61.8 kB gzip) after. The build
  has 108 files instead of 98.

### 6. Split the large workflow tests

- Files in `src/app/__tests__` over 500 lines move their single-page cases beside the page as
  `<page>.test.tsx`. Cross-page flows such as scope switches and return links stay in
  `app/__tests__`. A case that a mock Playwright spec already covers is removed from the unit
  suite.
- The coverage thresholds in `vite.config.ts` stay as they are.
- Done when no unit test file is over 500 lines. Record the `yarn test:ci` time before and after.

Delivered 2026-11-29.

- The seven files over 500 lines in `src/app/__tests__` (Audit, Contract, Tenant, Users,
  Room workspace, Room quick operations and Building/Floor editing) became 30 files. Every
  case kept its body; `yarn test:ci` still runs 1,391 tests.
- Each module's shared setup moved to `src/app/__tests__/<module>-harness.tsx`. Vitest
  loads modules per test file, so importing a harness registers its hooks for that file.
- Single-page cases sit beside their page as `app/routes/app/<module>/<page>.test.tsx`; a page
  with more than 500 lines of cases is split by topic as `<page>-<topic>.test.tsx`. Property
  pages still share one dispatcher, so their cases stay in `app/__tests__`, split by topic.
  Cross-page flows stay in `app/__tests__` under their old file names.
- `setupWorkflowTests` (`app/__tests__/workflow-setup.ts`) imports a module's pages before its
  tests and gives workflow files a 15 s test timeout. A case that used to run after others
  warmed the imports can now be first in its file, and the Tenant edit flow alone takes over
  3 s. The 5 s wait added to the Contract list case for a cold import is removed.
- Differences from the plan:
  - No case was removed for Playwright overlap. That needs a case-by-case comparison with
    the mock specs and stays open.
  - `lib/react-query.test.ts`, `components/ui/notifications/__tests__/notification-lifetime.test.tsx`
    and `testing/mocks/tenant-handlers.test.ts` are still over 500 lines. They are not
    workflow tests and were out of this group's scope.
- `yarn test:ci` time: 162 s before, 179 s after. More files means more per-file
  environment setup.

### 7. Docs

- Rewrite `new-module.md` as the step list after this refactor:
  1. Add the routes and the module's OpenAPI test.
  2. Add the schemas.
  3. Add the keys.
  4. Add the command hooks on `useWriteCommand`.
  5. Add the page registrations and their loaders.
  6. Add the namespaces.
  7. Add the mock handlers.
  8. Add the tests.
- Update `module-boundaries.md` (dependency direction, routing ownership, stale Access lines),
  ADR-004, the frontend `CLAUDE.md` and `docs/README.md`.
- Add an ADR for page-level routing and namespace loading.
- Add `docs/evidence/module-delivery-refactor-verification.md`.

Delivered 2026-11-29.

- `new-module.md` is the eight-step list, followed by the rules that apply to every step.
- `module-boundaries.md` lists the Tenants, Contracts and Audit owners, drops the stale
  Access lines and points to `new-module.md` instead of repeating a checklist.
- ADR-008 covers page-level routing and locale namespaces. ADR-004 was updated with the
  shared write mechanics.
- [Verification record](../../evidence/module-delivery-refactor-verification.md).

## Not in scope

- OpenAPI code generation, a TanStack Router migration and a Plop domain generator. The
  generator can be built from the refactored Tenant and Contract modules later.
- Moving MSW handlers to generated mocks.
- Any screen, copy or API behavior change.

## Risks

- Page-level routing changes when page state resets. Today each dispatcher keys pages by
  Property and record ID. The layout must keep those keys, and the router tests must cover a
  Property switch on each module.
- Loading namespaces with the route can show a loading state on the first visit to a module.
  The route's `lazy` already waits for its chunk, so the namespace loads in parallel with it.
- The Properties route has the most scope rules, so it migrates last and can stay on its
  dispatcher if its layout cannot express canonicalization. In that case the reason is recorded
  in the ADR.
