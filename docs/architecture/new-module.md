# New module standard

Use these steps for Meter/Service, Invoice/Payment/Debt and Dashboard/Reports. Each step
points at the shared piece that already exists, so a new module copies the Tenant and
Contract pattern instead of inventing one. The code lives in
`features/<name>/{api,components,hooks,lib}`; no domain code goes in `lib/` or `config/`.

## Steps

1. **Routes and the OpenAPI test.** Add the API paths to `lib/api-routes.ts`. Add the
   module to `ContractModule` and give its path segment an owner in `operationOwner`
   (`testing/openapi-contract.ts`), then
   add `features/<name>/api/<name>-openapi.test.ts` with `describeOpenApiContract`. The
   test lists every operation the module calls and the schema it sends or reads, and fails
   when the backend document drifts. See [api-layer.md](api-layer.md#contract-checks).
2. **Schemas.** Write the Zod schemas in `api/<name>-contracts.ts` and the adapter in
   `api/<name>.ts`. Call `lib/api-client.ts` only through the adapter and parse every
   response. Use `lossless: true` for every money or quantity field. Creates go through
   `sendCreate` from `lib/idempotency.ts`, so a retry after an unknown outcome can't create
   twice.
3. **Query keys.** Add the module name to `QueryDescriptor['module']`, then build
   `api/<name>-keys.ts` with `actorQueryKey(actor, { module: '<name>', resource,
   propertyId }, ...params)` and the module's refresh policies on `moduleRefreshPolicy`.
   Property switches already match through `propertyQueryPolicy`. Never read keys by
   position ([ADR-007](adr-007-scoped-query-keys-for-new-modules.md)).
4. **Command hooks.** Add a feature-local `hooks/use-<name>-command.ts` on `useWriteCommand`
   from `lib/write-command.ts`, as `use-contract-command` does. Pass the refresh policy and
   the failure kinds the form shows in place. Give each `run` an `AuthorityRule`, and
   `{ idempotent: true }` for creates sent with `sendCreate`, so an unknown outcome locks
   the form until `resend` ([ADR-004](adr-004-feature-local-command-hooks.md)).
5. **Pages and their loaders.**
   - Add the page paths to `appPagePaths` in `config/paths.ts`, and build every link with
     `appHref`. Don't parse `pathname` with regular expressions in features.
   - Add one file per page under `app/routes/app/<module>/` and register each in
     `app/page-catalog.ts` with its own loader.
   - If the pages need one Property, add a `layout.tsx` on `PropertyScopedLayout` and list
     it in the router's `moduleLayouts`.
   - Switch the module's entry in `app/route-catalog.ts` to `available`, with its
     `requiredCapabilities`, so the router applies `CatalogGuard`. Don't write a
     page-level guard.
   - See [ADR-008](adr-008-page-level-routing.md).
6. **Namespaces.** Put every string in `lib/i18n/locales/{vi,en}/<name>.json`. Add the
   namespace to `moduleNamespaces` and `Catalogs` in `lib/i18n/resources.ts`, and to the
   router's `moduleNamespaces` map for every route that renders it. Put values into the
   message with interpolation or `<Trans>`; lint rejects joining with `+`.
7. **Mock handlers.** Add `testing/mocks/<name>-handlers.ts` with fixtures that follow the
   backend contract and a reset function, and register it in `testing/mocks/handlers.ts`.
8. **Tests.**
   - Contract parsing tests next to the schemas.
   - A command-hook test covering blocked, stale, authority change and unknown outcome.
   - A key and policy test showing a Property switch cancels the module's queries.
   - Page tests beside each page as `<page>.test.tsx`, sharing the module's setup through
     `app/__tests__/<name>-harness.tsx` with `setupWorkflowTests('<route id>')`. Flows
     across pages go in `app/__tests__`.
   - One mock Playwright happy path with a 403 case.
   - See [testing-strategy.md](../development/testing-strategy.md).

## Rules on every step

- **Errors:** throw and branch only on `ApiError`. Use `createApiError` and `isApiError`;
  no `as ApiError`, no `throw {` literals and no empty `catch`.
- **Permissions:** typed `CapabilityKey` values only. Use `usePropertyContext().can(...)` in
  screens, and keep each shared rule in one helper, like `canCreateProperty`. Client checks
  are for the experience only; the backend decides.
- **Dependencies:** a module never imports one that comes after it in the backend order.
  When an earlier module's page shows a later module's records, the app supplies them
  ([module-boundaries.md](module-boundaries.md)).
- **Return links:** use `parseAppPath` from `lib/safe-url.ts` with the module's own
  allowlist.
- **Forms:** follow [forms.md](forms.md): RHF and Zod through `components/ui/form`, server
  field errors mapped with an explicit map, UI-kit controls only.
- **States:** `QueryState`, `EmptyState` and the forbidden state from `components/states`.
  Use either `isPending` or `isLoading` consistently within the module.
- **Evidence:** dated results in `docs/evidence/<name>-verification.md`, keeping mock,
  browser and live runs separate.

A Plop domain generator can be built from the Tenant and Contract modules once a third
module has followed these steps by hand.
