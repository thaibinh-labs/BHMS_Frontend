# BHMS Frontend Implementation Strategy

| Metadata | Value |
| --- | --- |
| Type | plan |
| Status | active |
| Owner | Binh Vo |
| Authority | [BHMS Specifications](../../../../BHMS_Specifications/README.md); [frontend CLAUDE.md](../../../CLAUDE.md) |
| Last reviewed | 2026-11-16 (completed plans archived; next gate F3 Tenant checkpoint 3.1) |

**Current position (2026-11-16):** Gates 0–1, Foundations A–B, F1–F2 (MG-01 Property/Room) and
the supported F7 (MG-06 users, access and audit) workflows are delivered; their plans are in
[`archive/plans/`](../../archive/plans/). Next is F3 for checkpoint 3.1 only (Tenant create, search
and detail, DEC-082). Sections below keep the original gate definitions.

## 1. Purpose and boundaries

This document is the execution strategy for transforming the current React/Vite
sample application into the Phase 1 BHMS operational console.

The implementation order is intentionally strict:

1. Clean the sample application without losing useful technical infrastructure.
2. Complete **Foundation A — Application Platform**.
3. Complete **Foundation B — Operational UI Primitives**.
4. Start the first business slice: **MG-01 Create Property**.
5. Continue Phase 1 features in the dependency order defined by
   `BHMS_Specifications`.

The strategy does not add Future P2+ capabilities such as reservations, room
transfer, checkout settlement, automated invoices, tenant portal, QR payment,
or a tenant portal. DEC-074 places Property-owned custom operational roles,
editable default mappings, and delegated access administration in P1.

The 2026-10-06 execution order for the current checkout is I0 integration
foundation, I1 Property context, and I2 access administration. This precedes
Property mutations and replaces the earlier Create Property-first unlock
sequence below. See [the integration record](../../integration/current-api-integration.md) for
the inspected contract, implementation, and live acceptance blockers.

## 2. Current baseline and migration rule

The runnable application is `apps`. It provides reusable infrastructure:

- React, TypeScript, Vite, React Router, TanStack Query, Axios, React Hook
  Form, Zod, Tailwind, Radix primitives, Zustand, MSW, Vitest, Storybook, and
  Playwright.
- A stable provider/router pattern, feature-based organization, API hooks,
  route-level lazy loading, test utilities, and isolated component stories.
- Existing UI implementations for buttons, forms, dialogs, drawers, dropdowns,
  notifications, spinners, tables, and pagination.

It also contains generic sample business behavior that is not a BHMS baseline:

- Teams, Discussions, Comments, generic Users/Profile, anonymous registration,
  `ADMIN`/`USER` roles, generic API types, and their MSW handlers/tests.
- Cookie/session assumptions and API endpoints that do not match the current
  BHMS bearer-token backend.
- Documentation that still describes the sample application.

### Reuse before rewrite

Do not rebuild a component just because it belongs to the sample. Every item
must be classified before editing it:

| Classification | Rule | Examples in the current application |
|---|---|---|
| Retain | Keep the implementation with minimal BHMS-neutral fixes. | Vite setup, aliases, React Query setup, test utilities, `cn`, Storybook and MSW infrastructure. |
| Adapt | Preserve behavior but replace public API, styling, names, or dependencies. | `AppProvider`, router conversion, API client, error fallback, dashboard layout, forms, notifications, table/pagination. |
| Replace | Use the shadcn/ui implementation as the new public primitive. Remove the previous equivalent after migration. | Button, input fields, dialog, drawer/sheet, dropdown, table visual primitives. |
| Remove | Delete only after all imports, routes, mocks, tests, and stories are removed or replaced. | Discussions, Comments, Teams, generic registration, sample roles and sample endpoint handlers. |

The implementation must never keep two competing shared APIs for the same
primitive. For example, after migration there must be one `Button` API and one
`Dialog` API, not both a legacy button folder and a new shadcn button exposed to
features.

## 3. Architectural ownership

```text
Foundation A (application platform)
  -> Foundation B (operational primitives)
    -> Feature APIs, types, components, and routes
      -> App composition
```

- `src/components/ui` contains project-owned, shadcn-based primitives only.
- `src/components/layouts` contains shell composition only.
- `src/lib` contains configured cross-cutting libraries such as the HTTP client,
  query configuration, authorization helpers, and session contracts.
- `src/features/<module>` owns module API adapters, domain types, forms,
  components, route views, and feature tests.
- `src/app` composes routes and providers. It may import foundations and
  features; foundations must not import application routes or features.

No feature calls Axios directly, encodes a business permission in a UI
primitive, or calculates authoritative lifecycle/financial state in the
browser.

## 4. Gate 0 — Audit and cleanup ledger

### Work

1. Capture a clean Git status and inventory all current routes, feature folders,
   mocks, tests, stories, types, layouts, and shared components.
2. Create a cleanup ledger with source path, classification, owner, replacement,
   and removal verification.
3. Map each BHMS P1 navigation area to its specification owner:
   Dashboard/Reports (MG-07), Property/Room (MG-01), Tenant/Occupancy (MG-02),
   Contract/Deposit (MG-03), Meter/Service (MG-04), Invoice/Payment/Debt
   (MG-05), and User/Permission/Audit (MG-06).
4. Record the backend compatibility baseline. Currently available endpoints
   must not be mistaken for a complete Phase 1 frontend contract.
5. List the old documentation files that describe Teams/Discussions and mark
   them for replacement or retirement when the cleanup changes land.

### Exit criteria

- Every sample artifact is classified as retain, adapt, replace, or remove.
- No deletion is based solely on folder names.
- The first BHMS feature and its backend contract are chosen before feature code
  is written.

## 5. Gate 1 — Remove the generic business surface

### Work

1. Remove generic routes for Discussions, Comments, Teams, generic Users,
   Profile, and public registration.
2. Remove the associated feature folders, API types, mock handlers/database
   records, route tests, E2E sample tests, and stories after their imports have
   been removed.
3. Replace generic paths with a minimal BHMS route registry containing a safe
   root, login placeholder, protected application root, and not-found route.
4. Remove `ADMIN`/`USER` checks and generic team-oriented authorization.
5. Keep the app buildable after each small removal batch. A temporary blank
   protected home page is acceptable; a broken router is not.

### Exit criteria

- Searches of active source find no sample-domain routes, handlers, endpoint
  calls, or role checks.
- Type check and a router smoke test pass.
- Documentation changes are queued in the cleanup ledger; no document claims
  that BHMS is a Teams/Discussions application.

## 6. Foundation A — Application Platform

Foundation A is complete before visual business pages are created.

### Gate A1 — Bootstrap, providers, and global recovery

#### Work

- Adapt the existing `AppProvider` rather than recreating its provider pattern.
- Compose one `AppProviders` boundary with Query Client, router, notifications,
  session provider, suspense fallback, and global error boundary.
- Keep one stable `QueryClient` for the application lifetime.
- Make browser MSW initialization return a controlled startup failure UI if it
  fails; React must not remain unmounted due to an unhandled promise rejection.
- Define a global error fallback with retry/reload actions and a safe technical
  reference, never raw request bodies or secrets.

#### Exit criteria

- Startup loading, startup failure, render failure, and retry paths are
  distinguishable and covered by tests.
- Providers can be rendered in test utilities with fixture session state.

### Gate A2 — Router and route metadata

#### Work

- Replace the static sample paths with a typed route catalogue.
- Define route metadata: stable route ID, path builder, Vietnamese label,
  module group, navigation section, icon, breadcrumb behavior, required
  capability, PropertyScope requirement, and availability status.
- Use metadata to generate sidebar items, mobile navigation, page titles,
  breadcrumbs, and guarded routes.
- Register all P1 module entry routes, but render unavailable modules as an
  explicit `UnavailableState` without fake data or actions.
- Preserve lazy route loading and query-cache preloading only where an actual
  feature query exists.

#### Exit criteria

- Navigation is driven by one route catalogue.
- Route, breadcrumb, and sidebar labels cannot drift independently.
- A forbidden or unavailable route has an intentional state rather than a blank
  page or a redirect loop.

### Gate A3 — Session abstraction and UI authorization

#### Work

- Replace the generic `react-query-auth` contract with a BHMS session contract.
- Define `CurrentActor`: ID, display name, fixed role, capabilities, assigned
  Property IDs, active status, and field-visibility permissions.
- Define `SessionPort` methods for restore, sign in, refresh, sign out, and
  current actor retrieval. Features consume this abstraction, not a token store.
- Implement an MSW-backed fixture adapter for Owner, Manager, and Cashier so
  the shell can be developed before all live backend APIs exist.
- Implement `can(capability, resourceContext?)` and `hasPropertyScope(id)` as
  UI helpers. They hide/disable actions for usability; they do not replace
  backend authorization.
- Do not introduce a browser token persistence policy without the backend
  session/profile contract and a dedicated security decision.

#### Exit criteria

- The three fixture actors see only their allowed navigation/actions.
- Role names do not appear in feature component conditions; features ask for a
  capability or scope decision.

### Gate A4 — API client, query conventions, and ProblemDetails mapper

#### Work

- Adapt the existing single Axios instance into a BHMS HTTP client: base URL,
  bearer injection through the session abstraction, cancellation, correlation
  ID handling, and safe response normalization.
- Define a common API error model that maps `application/problem+json` into:
  validation field errors, authentication required, forbidden, not found,
  duplicate/lifecycle conflict, concurrency conflict, and unexpected failure.
- Standardize feature API files: request/response schema, fetcher, query or
  mutation options, query key factory, and invalidation policy.
- Keep server state in TanStack Query, URL state for filter/sort/page, local
  state for ephemeral component behavior, and form state in React Hook Form.
- Keep MSW handlers contract-shaped. They may unblock UI work but must be marked
  as mock evidence until a matching backend endpoint and real integration test
  exist.

#### Exit criteria

- Components never use Axios directly.
- Validation, conflict, forbidden, and retry states are rendered consistently.
- Query keys and invalidation are feature-owned and predictable.

### Gate A5 — Platform verification

#### Required tests

- Provider startup, startup failure, error-boundary recovery, and query retry.
- Route metadata, protected routes, forbidden routes, unavailable routes, and
  breadcrumb generation.
- Owner/Manager/Cashier fixture navigation and action visibility.
- ProblemDetails mapping for validation, 401, 403, 404, 409, and 5xx errors.

#### Exit criteria

- `yarn check-types`, lint, focused Vitest tests, and router smoke tests pass.
- Platform behavior is documented as mock-backed or live-backed precisely.

## 7. Foundation B — Operational UI Primitives

Foundation B creates the project UI language before a BHMS feature owns a
business screen.

### Gate B1 — shadcn/ui adoption and semantic tokens

#### Work

- Initialize shadcn/ui in `apps` using the existing Vite and `@/*` alias
  configuration; add `components.json` as the component-generation manifest.
- Adopt generated component source under `src/components/ui`. Generated source
  is project-owned and may be adapted for BHMS conventions.
- Define semantic CSS/Tailwind tokens for canvas, surface, border, foreground,
  muted, primary, destructive, success, warning, information, focus ring,
  radius, spacing, typography, and elevation.
- Start with the smallest shared set: Button, Input, Label, Textarea, Select,
  Checkbox, Card, Badge, Table, Dialog, Alert Dialog, Sheet, Dropdown Menu,
  Tabs, Tooltip, Skeleton, Separator, Popover, and notification primitive.
- Migrate a legacy primitive only after its shadcn counterpart has equivalent
  stories/tests and all callers have moved. Then delete the legacy equivalent.

#### Exit criteria

- There is one public UI primitive implementation for each adopted component.
- Component stories demonstrate default, hover/focus, disabled, destructive,
  loading, and Vietnamese-label states.

### Gate B2 — Operational shell and navigation

#### Work

- Adapt the useful responsive drawer/layout ideas from the existing
  `DashboardLayout`; replace generic branding and sample navigation.
- Build the dense desktop-first shell: grouped sidebar, responsive mobile
  navigation sheet, header, actor menu, PropertyScope selector container,
  breadcrumb, titleless main content area, and action slot.
- Create reusable layout-level components: `AppShell`, `SidebarNav`,
  `MobileNav`, `PageContainer`, `SidebarBrand`, and `SectionCard`.
- Use Vietnamese operational labels while retaining stable English codes/states
  only where the user needs them for traceability.

#### Exit criteria

- Every P1 module entry route renders inside the same shell.
- At 1440px, operational pages support dense scanning; on small screens,
  navigation and detail flows remain usable.

### Gate B3 — State surfaces and feedback

#### Work

- Create standard `LoadingState`, `EmptyState`, `ErrorState`, `ForbiddenState`,
  `UnavailableState`, and `InlineValidationState` components.
- Adapt the existing spinner, notifications, and error fallback where useful;
  replace their public APIs only when necessary for consistency.
- Require every route and data region to declare which state surface it uses.
- Ensure errors distinguish validation, authorization, conflict, and system
  failure. Do not show raw server payloads.

#### Exit criteria

- No query or mutation leaves the user with a blank content area.
- State surfaces are visually and semantically distinguishable in Storybook.

### Gate B4 — Forms, dialogs, and drawers

#### Work

- Adapt the existing React Hook Form + Zod wrapper rather than recreate form
  mechanics from scratch.
- Standardize labels, descriptions, required indicators, validation messages,
  submit/cancel actions, pending state, and focus-first-invalid behavior.
- Use a drawer for bounded create/edit workflows, a dialog only for short
  confirmation tasks, and a full page for multi-step/high-context workflows.
- Use Alert Dialog for destructive actions. Actions requiring a business reason
  must expose a reason field only when the related feature contract requires it.

#### Exit criteria

- Forms preserve typed values after a server validation failure.
- Double submit is prevented and submit actions show pending feedback.

### Gate B5 — Tables, filters, pagination, and status badges

#### Work

- Reuse the existing table/pagination concepts as migration references, but
  replace their visual base with shadcn Table primitives.
- Add TanStack Table only for shared operational behavior: column definitions,
  sort affordances, row actions, column visibility when justified, and table
  state rendering.
- Define a server-driven `DataTable` contract: data, columns, row identity,
  loading/empty/error states, pagination metadata, and feature-provided row
  actions.
- Build URL-synchronized filters: keyword, Property, status, date range,
  clear/reset, and active-filter summary. Features select only applicable
  filters.
- Build a presentation-only `StatusBadge` taking label and tone. A feature owns
  mapping business states such as `available`, `pending_move_in`, `occupied`,
  or `inactive`; the primitive contains no domain policy.
- Keep server pagination bounded. Do not infer page size, total records, or
  access scope from the current mocks.

#### Exit criteria

- A mocked operational list can demonstrate loading, empty, error, filter,
  pagination, and forbidden states.
- No generic table assumes a business entity or performs business filtering
  outside the API contract.

### Gate B6 — Foundation B quality gate

#### Required tests and checks

- Storybook visual and accessibility checks for all adopted primitives.
- Component tests for shell navigation, responsive mobile navigation, state
  surfaces, form behavior, dialog/drawer behavior, table controls, filters,
  pagination, and status badges.
- Type check, lint, Storybook build, and a Playwright application-shell smoke
  test.

#### Exit criteria

- Foundations A and B have passed all checks.
- No BHMS feature needs to create a second shell, form framework, error model,
  table implementation, or authorization helper.

### B6 outcome and release boundary

Gate B6 proves reusable UI foundations, not a usable-product release. Its shell
smoke test may use a mock actor and intentionally unavailable module entries;
it does not prove anonymous sign-in, a real session, or a business page.

The B6 record must distinguish passed checks from its environment-blocked
Playwright run. A type check, component test, or Storybook build is not browser
evidence for a complete access journey.

### Post-B6 delivery bridge - usable mock access and navigable console

#### Why this bridge is required

The following describes the historical pre-B7 gap, not the current source.
The HTTP SessionPort now implements login/refresh/logout/current actor, and
SessionProvider exposes sign-in and actor revalidation. I1/I2 add contextual
Property access and the access administration entry; other business routes
remain unavailable. Preserve this bridge as historical planning context:

- The login route renders only a message that login will be configured in A3,
  although the A3 session abstraction already exists. No form invokes the
  SessionPort sign-in operation.
- SessionProvider restores and signs out a session but does not expose sign-in
  to the route. The browser MSW handler returns Owner for every current-session
  request, including after sign-out, so it cannot represent all access states.
- All seven catalogue entries have paths and navigation metadata, but are
  intentionally unavailable and share the module-entry state surface. They
  are targets, not implemented business pages.
- The HTTP session port uses proposed session endpoints. The audited backend
  baseline lacks the frontend-ready current actor, capability, PropertyScope,
  and token-storage contract required for live SPA login.

Do not connect this screen to a presumed production API or fill pages with
invented operating data. Deliver a clearly labelled mock journey, then unlock
only the first backend-supported vertical slice.

#### Gate B7 - mock access journey and navigation handoff

##### Goal

Make localhost usable for UI review without claiming live authentication or
implemented business modules:

anonymous or protected URL -> login -> validated mock sign-in -> permitted app
route and shared shell -> catalogue navigation or unavailable/forbidden state
-> sign out -> login as anonymous.

##### Work

1. Make mock mode explicit and stateful.
   - Define one browser-development mock-session adapter with anonymous, Owner,
     Manager, and Cashier states.
   - Mock sign-in selects a documented demo actor; mock sign-out makes later
     restore/current-actor reads anonymous. If reload stability is needed, save
     only a mock actor identifier in session storage, never a bearer token or
     production credential.
   - Show a visible Mock data / development only marker. Fixture roles are a
     review aid, never a production role picker.

2. Complete the login route as a presentation and session client.
   - Replace the placeholder with a compact operational card using shared Form,
     Input, Button, inline-validation, error, and pending-state primitives:
     BHMS identity, username, password, submit action, and concise help/error.
   - Add a feature-owned login schema and component. Submit through sign-in
     exposed by SessionProvider; prevent duplicate submit, preserve values after
     failure, focus the first invalid field, and render a safe general error.
   - Accept redirectTo only when it is an internal app path. On success use it,
     otherwise navigate to the app root with replace.
   - Do not add registration, reset-password, social login, remembered-device,
     or real credential persistence before a released identity contract.

3. Make navigation visible without being misleading.
   - Keep every P1 catalogue route registered and capability-filtered from one
     route catalogue, consistently grouped for desktop and mobile.
   - Keep unavailable modules clickable. Their title, breadcrumb, module code,
     and UnavailableState must say that an API and feature gate are pending.
     A direct forbidden URL must render ForbiddenState, never a blank page.
   - The app root must present the same intentional MG-07 unavailable state.
     Do not fabricate dashboard cards, balances, rooms, tenants, or counts.

4. Correct documentation and the test harness.
   - Replace the stale A3 login wording with the B7 mock boundary.
   - Keep mock endpoints behind the session port and identify every fixture as
     mock-only evidence.
   - Extend Playwright from an implicit Owner session to anonymous-to-login,
     navigation, forbidden-route, and sign-out journeys.

##### Acceptance evidence

- An anonymous visit to root or a protected URL reaches login without exposing
  the shell.
- Each documented mock actor signs in through the form. Owner sees all allowed
  catalogue items; Manager and Cashier see only capability-permitted items.
- Every visible navigation item changes the URL and shows its Vietnamese header
  plus an intentional unavailable state until its feature is implemented.
- Sign-out returns to login; a mock-mode refresh after sign-out stays anonymous.
- Tests cover invalid credentials/validation, pending submit, safe redirect,
  login failure, filtered navigation, forbidden/unavailable access, and sign-out.
- Record type check, lint, focused Vitest, Storybook login states, and a browser
  Playwright run separately. A host-blocked browser run blocks B7 completion.

##### Explicit non-scope

- No claim of live bearer authentication, refresh, logout, or token storage.
- No production role selector or demo credentials outside enabled mock mode.
- No invented P1 lists, dashboards, detail pages, lifecycle actions, financial
  figures, or module APIs.

#### Backend handoff required before live login

The released contract is now inspected and adapted in
[the session adaptation record](../../archive/session-openapi-adaptation.md). The earlier
handoff checklist was:

1. login/refresh payloads, access-token expiry, and logout semantics;
2. current actor data: ID, display name, active status, capabilities,
   global access status and global capabilities; Property permissions are
   retrieved separately from the selected-Property access endpoint;
3. approved browser token/cookie storage and the 401-refresh policy; and
4. ProblemDetails for invalid credentials, inactive account, expiry, forbidden
   action, and unexpected failure.

The HTTP adapter exists behind SessionPort. The separate live Playwright
configuration disables mocking; authenticated evidence still requires
environment-supplied credentials and a dedicated pre-provisioned dataset.

#### Page-unlock sequence after B7

| Order | Route outcome | Boundary |
|---|---|---|
| B7 | P1 entries are navigable shell states; unimplemented ones remain unavailable. | UI review only; mock-backed. |
| F1 | Add MG-01 Create Property and mark only that feature route available when its API contract and tests exist. | No Property list/detail or Room UI is implied. |
| F2-F8 | Replace one unavailable entry at a time with module-owned routes, states, actions, and evidence. | Requires its backend contract and feature gate. |
| F9 | Exercise approved journeys against the live backend. | Release/integration evidence, not mock evidence. |

This sequence resolves the visible login and navigation gaps while preserving
the Phase 1 rule that a polished placeholder is never presented as an
implemented BHMS business capability.

## 8. Feature Gate F1 — MG-01 Create Property

This is the first business feature because it is the first currently implemented
backend vertical slice.

### Scope

- Create a feature-owned `properties` module with API schema, request function,
  mutation hook, query-key factory, Create Property form, and route view.
- Use the backend Create Property contract: code, name, optional address,
  optional description, and the returned ID/status/version.
- Require the `property.create` capability through metadata and session helpers.
- Show success, client validation, server validation, duplicate conflict,
  forbidden, network failure, and retry states.
- Use MSW to reproduce the contract while live actor/session APIs are not yet
  available.

### Explicit non-scope

- No Property list/detail endpoint is invented.
- No Building/Floor editor, Room list, Room lifecycle, or availability screen is
  started until the corresponding backend contracts exist.
- No browser-side uniqueness, lifecycle, authorization, or audit decision is
  treated as authoritative.

### Exit criteria

- The Owner fixture completes Create Property successfully.
- Manager/Cashier fixtures receive the correct forbidden or hidden action state.
- Route-level MSW integration tests cover success, validation, duplicate, and
  authorization paths.
- A live integration test is added only when the backend can provide the current
  actor/capability/PropertyScope contract required by the SPA.

## 9. Remaining feature gates

Proceed only after each previous module has a released API contract and its
feature gate passes.

| Gate | Module | Primary UI responsibility |
|---|---|---|
| F2 | MG-01 Property/Room | Hierarchy, Room identity, availability, lifecycle, and guarded deactivation. |
| F3 | MG-02 Tenant/Occupancy | Tenant profiles, masked sensitive data, initial participants, occupancy history, and capacity states. |
| F4 | MG-03 Contract/Deposit | Contract terms, participant selection, deposit recording, activation, cancellation, and administrative closure. |
| F5 | MG-04 Meter/Service | Meters, readings, BillingPeriod, ServicePolicy, charge source, and finalization views. |
| F6 | MG-05 Invoice/Payment/Debt | Invoice lifecycle, allocations, debt projection, correction/reversal history, and financial permissions. |
| F7 | MG-06 User/Permission/Audit | User lifecycle, role/capability/scope assignment, field masking, and audit viewing. |
| F8 | MG-07 Dashboard/Reports/Search | Scoped dashboard, six reports, drilldowns, report filters, and cross-module search. |
| F9 | P1 integration | Real end-to-end acceptance scenarios, authorization isolation, and release evidence. |

Each feature gate follows the same loop:

1. Confirm specification requirements, business rules, workflow, acceptance
   scenarios, and future-scope boundary.
2. Confirm the backend/OpenAPI request, response, authorization, pagination,
   masking, and ProblemDetails contracts.
3. Add MSW handlers and route/component tests before visual implementation is
   considered complete.
4. Implement feature-owned API/types/components/routes using Foundations A/B.
5. Add stories for feature-specific complex states.
6. Add real-backend and Playwright evidence when the integration is available.
7. Update the traceability and verification record.

## 10. Definition of done

A gate is complete only when:

- Its explicit exit criteria are met.
- `yarn check-types` and lint pass.
- Relevant Vitest tests pass; Storybook and Playwright evidence is recorded
  where that gate requires it.
- Mock-backed, component-level, route-level, and real-backend verification are
  reported separately.
- No Future P2+ behavior is exposed as P1 functionality.
- The cleanup ledger and requirement traceability record are current.

## 11. Documentation deliverables

Maintain these artifacts while implementing the strategy:

- `docs/implementation/plans/frontend-implementation-strategy.md` — this strategy
  and gate status.
- `docs/archive/cleanup-ledger.md` — sample artifact disposition and
  verified removal/reuse evidence.
- `docs/integration/frontend-traceability.md` — BHMS requirement/workflow
  to route/action/API/test mapping.
- Revised application overview, API layer, component, structure, testing, and
  security documents once their current generic-sample statements are replaced.

No gate is declared complete solely because a component looks correct in
Storybook. Visual evidence, mock evidence, and real backend evidence are
different forms of proof.
