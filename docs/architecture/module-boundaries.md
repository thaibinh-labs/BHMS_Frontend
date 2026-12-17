# Frontend module boundaries

The application owns route composition and workflows that combine features.
Shared components present data supplied by their consumers. Features own business
workflows, API adapters, validation, and feature-specific controls.

| Owner                       | Responsibility                                                                                                                                                       | Source                                                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Application shell           | Connected navigation, session actions, and shell presentation                                                                                                        | [`app/shell`](../../apps/src/app/shell/app-shell.tsx)                                                                            |
| Application Users workspace | Compose Account and Access panels; coordinate target revision, mounted drafts, tab navigation, and sibling busy state                                                | [`user-workspace.tsx`](../../apps/src/app/users/user-workspace.tsx)                                                              |
| Shared states               | Render pending/error/retry state without querying data or owning authority; `QueryList` adds refresh status, invalid input and empty results for lists               | [`QueryState`](../../apps/src/components/states/query-state.tsx), [`QueryList`](../../apps/src/components/states/query-list.tsx) |
| Users                       | Global account directory (optionally filtered by Property), account commands, the fixed role list, and the Owner flag and (Property, role) assignments of an account | [`usersApi`](../../apps/src/features/users/api/users.ts)                                                                         |
| Access                      | The current actor's Property authority read and capability labels                                                                                                    | [`accessApi`](../../apps/src/features/access/api/access.ts)                                                                      |
| Properties                  | Property hierarchy reads and commands                                                                                                                                | [`properties API`](../../apps/src/features/properties/api/properties.ts)                                                         |
| Tenants                     | Tenant profiles, Property links and attachments                                                                                                                      | [`tenantsApi`](../../apps/src/features/tenants/api/tenants.ts)                                                                   |
| Contracts                   | Contracts, participants, deposits, files and activation                                                                                                              | [`contractsApi`](../../apps/src/features/contracts/api/contracts.ts)                                                             |
| Invoices                    | Invoices, payments and Debt                                                                                                                                          | [`invoicesApi`](../../apps/src/features/invoices/api/invoices.ts)                                                                |
| Audit                       | Audit history, event detail and investigation state                                                                                                                  | [`auditApi`](../../apps/src/features/audit/api/audit.ts)                                                                         |

Only these cross-feature directions are permitted:

| Consumer     | Provider interface                                                                               | Available operations                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Audit, Users | [`access/permission-presentation.ts`](../../apps/src/features/access/permission-presentation.ts) | Read-only capability/module labels, local capability metadata and `PermissionDetails`; no authorization or API reads |
| Users        | [`properties/access-reads.ts`](../../apps/src/features/properties/access-reads.ts)               | `getProperties`, `getProperty`, `propertyKeys` for the Property picker                                               |
| Contracts    | [`tenants/tenant-reads.ts`](../../apps/src/features/tenants/tenant-reads.ts)                     | `searchTenants`, `tenantCreateHref`, `useTenantContracts` (the Tenant's Contract roles and stays)                    |
| Contracts    | [`properties/room-reads.ts`](../../apps/src/features/properties/room-reads.ts)                   | `listRooms` for the Room picker                                                                                      |
| Billing      | [`properties/room-reads.ts`](../../apps/src/features/properties/room-reads.ts)                   | `listRooms` for the Room of a new Meter                                                                              |
| Invoices     | [`contracts/contract-reads.ts`](../../apps/src/features/contracts/contract-reads.ts)             | `searchContracts` for the active Contracts of a month's drafts                                                       |

Dependencies follow the backend module order, Properties ← Tenants ← Contracts ← Billing ← Invoices: a
module
never imports one that comes after it. When an earlier module's page shows a later module's
records, the app supplies them:

- `TenantDetail` takes `contractsTab`, and `ContractDetail` takes `related` (a services tab and an
  overview section).
- Room detail reads `RoomRelatedProvider` from `properties/rooms/components/room-related.tsx`.
  Room details also open inside the Room workspace drawer.
- The Tenant and Property routes fill these with the Contract-owned `TenantContractsTab` and
  `RoomContractHistory`, and the Billing-owned `RoomMeters`; the Contract route fills `related` with the
  Billing-owned `ContractServicesTab` and `ContractSettlement`.

Do not export mutation adapters or an entire feature barrel through a collaboration
interface. Additions require a concrete workflow need and boundary-check coverage.
Properties cannot import Access. Users must not import Access implementation files.
Users owns every account and access administration contract: the list
(`GET /users`, with `propertyId` to list a Property's members), `GET /roles`,
and `PUT /users/{userId}/access`, which returns the account document so the
access write updates the same `usersKeys.account` entry as the profile.

Access owns the Property authority document and its
`GET /properties/{propertyId}/access` adapter. The app composes that authority
read with Property identity/discovery reads. Shared `lib/property-context.tsx`
exposes a consumer projection and does not import feature response types or
schemas.

Application composition may import feature implementations. Features must not
import application code. Production shared `components`, `config`, `hooks`, `lib`,
and `utils` must not import application or feature code. Presentation components
must not import the API client or query coordinator. These restrictions apply to
relative paths, aliases, re-exports, and literal dynamic imports.

Tests, stories, and `src/testing` explicitly compose layers for verification and
are exempt from restricted-path zones. They still use the regular parsing,
resolution, cycle, and other applicable lint checks. Avoid using those files as
production collaboration interfaces. Production features and shared folders cannot
import `src/testing`; development startup and application test hosts remain explicit.

Run from the repository root:

```powershell
yarn lint
yarn --cwd apps check-boundaries
yarn check-types
yarn test:ci
```

[`architecture-boundaries.cjs`](../../apps/architecture-boundaries.cjs) generates
closed-by-default feature-pair zones from the current feature directories.
[`ESLint`](../../apps/eslint.config.cjs) applies them during normal lint and retains
cycle detection. The separate Node check exercises both rejected and legal imports;
it is deliberately named `.check.cjs` to avoid Vitest collection. CI runs the
boundary check explicitly after lint.

## Form and editor ownership

- Properties command and draft mechanics live in `features/properties/shared/hooks`.
  URL-filter controllers live with the Room and Structure workflows; Building/Floor
  controllers live in the hierarchy module.
  `useHierarchyDraft` owns accepted snapshots, semantic changes, lifecycle input,
  and committed creation state. `useBuildingForm` and `useFloorForm` supply projections
  and retain schema parsing, parent checks,
  activity rules, endpoints, and versions. Field JSX and dialog/page framing stay
  in components. Forms report failures through notifications and field errors without
  inline recovery panels. Hierarchy dialogs fetch a fresh record after authorization
  when opened; committed writes adopt saved values and background reads preserve drafts.
- Users onboarding controllers live in `features/users/hooks` and own command coordination, draft state, and secret clearing. Step components render the atomic account-creation workflow; `assignment-fields` is the one (Property, role) row shared by onboarding and the access panel, and shows the fixed role's capabilities read-only.
- Shared `components/ui/form/input-field` connects unique label/input/error/description
  IDs and forwards the input ref for RHF. Domain adapters supply error wording.
  `lib/form-feedback` owns field-path normalization and first-invalid focus; callers
  retain their inline-only versus API notification policy.

The extraction preserves feature policy; current authority/cache coordination is documented below.

## Routing ownership

Ownership is split between config and the two catalogs
([ADR-008](../decisions/adr-008-page-level-routing.md)):

- `config/paths.ts` owns every page path under `/app` (`appPagePaths`) and builds links with
  `appHref(pageId, params, search)`. Features build their links with it; no page path is
  written anywhere else.
- `app/route-catalog.ts` owns module navigation and authorization.
- `app/page-catalog.ts` registers each terminal page with its id, presentation and its own
  lazy loader under `app/routes/app/<module>/`.
- The router registers every page from the page catalog. It wraps a module's pages in a
  layout only when `moduleLayouts` declares one:
  - Tenants and Contracts use `PropertyScopedLayout`. It shows the "choose a Property" and
    invalid-id states and hands pages the Property through `usePropertyScope`.
  - Audit keeps its investigation provider.
- Pages key their feature component by Property and record id, so a switch drops page
  state.
- Properties pages still share the `routes/app/properties.tsx` dispatcher.
  `propertyRouteContext` interprets their URLs, and it also serves the Property switcher,
  context and return links. This is marked as a `shortcut:` in the page catalog.
  The router wraps every catalog route that is `available` and not `collection` in
  `CatalogGuard`, which runs `canViewAppRoute` with the entry's `requiredCapabilities`
  and handles Property-context loading, errors and empty states. A new module gets it
  by switching its catalog entry to `available`. `property-room` is a `collection`:
  every actor may open the Property directory, and each Property page authorizes
  against that Property's capabilities, so it has no catalog guard.
  `app/property-scope-navigation.ts` owns destinations and URL cleanup for Property
  switches, including dropping Audit investigations. PropertyContext retains authority checks and dirty/busy navigation guards.
  Keep directory/create detached, canonicalize only missing scope,
  and reject contradictory scope. Return helpers preserve immediate-parent filters.

## Authority and cache ownership

Shared `lib/query-keys.ts` owns the key shape `['actor', actorId, revision,
descriptor, ...params]`, descriptor decoding and actor/revision/Property policies.
Each feature owns its factory and resource policies in `api/<name>-keys.ts`; the
descriptor names module, resource and parents, so consumers never decode tuple offsets.
Properties exposes `propertyKeys` to Users through `access-reads.ts`. Query keys contain read inputs and identities, never credentials.
Ordinary profile/access/hierarchy refresh policies match actor, revision, and affected
resources/parents. Onboarding and account lifecycle retain conservative
actor-wide refresh. Old actor/revision reads are cancelled/removed; revisions are
opaque, not parsed strings. `PropertyContext.revalidateAuthority()` returns one
fresh actor/access pair and rejects obsolete scope/revision results. See the [API guide](api-layer.md).

New modules own their key factories and refresh policies in
`features/<name>/api/<name>-keys.ts`, built on `actorQueryKey` and `actorRefreshPolicy`.
Their writes use a feature-local `use-<name>-command` built on `useWriteCommand` from
`lib/write-command.ts`, which owns the duplicate-submit guard, the phase, the fresh
authority check (`useAuthorityCheck`), uncertain-create locking, the 429 countdown and the
refresh after a committed write. The module hook keeps only its policy: the capability and
scope, the refresh set, the failures it shows in place, and its outcome shape
([ADR-004](../decisions/adr-004-feature-local-command-hooks.md)).

## New modules

Follow the step list in [new-module.md](new-module.md).

## Properties workflow modules

Properties remains one feature. Its internal layers are, from low to high:
`api → navigation → shared → hierarchy → rooms → structure → property`.
A module may import lower layers; lower layers cannot import higher layers.
ESLint and the architecture probes enforce this direction. Application composition
continues to import explicit feature entry points, and Users uses only `access-reads.ts`.

- API owns wire schemas/adapters. Navigation owns route interpretation, safe returns,
  Room scopes and pure URL transitions. Shared URL contracts used by Audit remain in shared `src/lib`.
- Shared owns draft/command mechanics, location option projection, form framing,
  status and workspace links. Command options name authority and scope; Room-owned
  command configuration injects Room field mapping and refresh ownership.
- Hierarchy owns Building/Floor controllers and forms. Rooms may compose nested
  Floor creation. Structure composes hierarchy and Room controls. Property composes
  the tabs and owns directory/create/edit/lifecycle controllers.
- Room submission has draft/submitting/synchronizing/committed-recovery/complete
  phases. Committed recovery only reads and refreshes. Actor/revision/Property
  identity guards and the synchronous duplicate-write guard remain mandatory.
- Keep tests beside their implementation. Do not add broad barrels, old-path
  compatibility files, generic hierarchy editors or reverse workflow dependencies.
