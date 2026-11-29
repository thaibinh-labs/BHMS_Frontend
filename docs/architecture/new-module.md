# New module standard

Use this checklist for Tenant/Occupancy, Contract/Deposit, Meter/Service,
Invoice/Payment/Debt and Dashboard/Reports. Each rule points at the shared piece
that already exists, so a new module copies the pattern instead of inventing one.

- **Folder:** `features/<name>/{api,components,hooks,lib}`. No domain code in
  `lib/` or `config/`.
- **Routes:** API paths in `lib/api-routes.ts`. Page paths go in `appPagePaths` in
  `config/paths.ts`, and links are built with `appHref`. Register each page in
  `app/page-catalog.ts` with its own file under `app/routes/app/<module>/`. A module
  whose pages need one Property adds a `layout.tsx` on `PropertyScopedLayout` and lists
  it in the router's `moduleLayouts`. Don't parse `pathname` with regular expressions
  in features.
- **API:** only through `lib/api-client.ts`. Call `api.get<unknown>` and parse
  with Zod in `api/`. Use `lossless: true` for every money or quantity field.
  Creates go through `sendCreate` from `lib/idempotency.ts`, so a retry after an
  unknown outcome can't create twice.
- **Query keys:** `features/<name>/api/<name>-keys.ts`, built with
  `actorQueryKey(actor, { module: '<name>', resource, propertyId }, ...params)`
  after adding the name to `QueryDescriptor['module']`. Refresh with
  `moduleRefreshPolicy`; Property switches already match through
  `propertyQueryPolicy`. Never read keys by position
  ([ADR-007](adr-007-scoped-query-keys-for-new-modules.md)).
- **Mutations:** a feature-local `use-<name>-command` built on `useWriteCommand`
  from `lib/write-command.ts`, as `use-contract-command` does. Pass the module's
  refresh policy and the failure kinds the form shows in place; give each `run` an
  `AuthorityRule` and `{ idempotent: true }` for creates sent with `sendCreate`, so an
  unknown outcome locks the form until `resend`
  ([ADR-004](adr-004-feature-local-command-hooks.md)).
- **Errors:** throw and branch only on `ApiError`. Use `createApiError` and
  `isApiError`; no `as ApiError`, no `throw {` literals and no empty `catch`.
- **Permissions:** typed `CapabilityKey` values only. Set `requiredCapabilities`
  in the route catalog, use `usePropertyContext().can(...)` in screens, and keep
  each shared rule in one helper, like `canCreateProperty`. Client checks are for
  the experience only; the backend decides.
- **Route guard:** switch the catalog entry to `available`, so the router applies
  `CatalogGuard`. Don't write a page-level guard.
- **Return links:** use `parseAppPath` from `lib/safe-url.ts` with the module's
  own allowlist.
- **Forms:** follow [forms.md](forms.md): RHF and Zod through
  `components/ui/form`, server field errors mapped with an explicit map, UI-kit
  controls only.
- **i18n:** every string in `lib/i18n/locales/{vi,en}/<module>.json`. Add the
  namespace to `moduleNamespaces` and `Catalogs` in `lib/i18n/resources.ts` and to
  the router's `moduleNamespaces` map for every route that renders it. Put values
  into the message with interpolation or `<Trans>`; lint rejects joining with `+`.
- **States:** `QueryState`, `EmptyState` and the forbidden state from
  `components/states`. Use either `isPending` or `isLoading` consistently within
  the module.
- **Tests:** contract parsing tests; a command-hook test covering blocked, stale,
  authority change and unknown outcome; a key and policy test showing a Property
  switch cancels the module's queries; a route-guard test; and one MSW e2e happy
  path with a 403 case.
- **Evidence:** dated results in `docs/evidence/<name>-verification.md`, keeping
  mock, browser and live runs separate.

Once Tenant ships, add a Plop domain generator built from Tenant's real files.
Don't build it earlier: a generator written before a real module would encode
guesses.
