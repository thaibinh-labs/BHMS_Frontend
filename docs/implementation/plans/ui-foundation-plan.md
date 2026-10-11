# BHMS UI Foundation — revised implementation plan

**Status:** proposed replacement for the generic Management UI Foundation plan
**Scope:** the existing `apps` React/Vite application
**Primary outcome:** a monochrome, table-first, capability-aware UI foundation
that lets future BHMS modules be composed consistently without creating a
speculative generic administration framework.

## Visual contract update — 2026-10-01

The monochrome contract in [ui-token-reference.md](../../ui/ui-token-reference.md)
supersedes the Ocean Blue palette used by earlier implementation gates.
[DESIGN.md](../../DESIGN.md) remains the source reference; its BHMS adaptations
and migration boundary are recorded in
[design-migration-analysis.md](../../archive/design-migration-analysis.md).
Historical verification reports retain their original palette and evidence.

## 1. Purpose and boundary

This plan establishes the shared UI contract for BHMS Phase 1. It does **not**
create a cross-product CRM/ERP/HRM platform, rewrite the application to Next.js,
or move the current single application into a Turborepo.

The foundation owns reusable visual and interaction rules. A feature owns its
business language, API contract, query mapping, capability requirement, and
workflow. Backend authorization and business decisions always remain server
responsibilities.

The first validation vertical is **MG-01 Create Property**, because it is the
only confirmed frontend-ready business contract. Property lists, Room screens,
dashboards, reports, and financial UI are not implied by this plan.

## 2. Current baseline

The runnable root is `apps`, a React 18 + TypeScript + Vite single-page
application. It already contains these assets that the foundation must retain
and evolve:

- Tailwind CSS, CSS-variable semantic tokens, Radix/shadcn-style primitives,
  React Hook Form, Zod, TanStack Query, React Router, and Lucide.
- `AppProviders`, an error boundary, query client, notification surface, and
  `SessionProvider` / `SessionPort` boundary.
- a typed route catalogue; route metadata is already used for breadcrumbs,
  capability-filtered navigation, and intentional unavailable states.
- `AppShell`, titleless `PageContainer`, mobile/desktop navigation,
  `StateSurface`, a small `DataTable`, operational filters, and form helpers.
- MSW, Vitest, React Testing Library, Storybook, and Playwright infrastructure.

The repository is currently clean. Existing verification records distinguish
mock-backed checks from live-backend and browser evidence; the revised plan must
keep that distinction.

## 3. Decisions that replace the generic plan

| Generic-plan assumption                               | BHMS decision                                                                                                                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New Next.js, pnpm, Turborepo monorepo                 | Keep the working React/Vite application and Yarn workflow. Reconsider workspace extraction only after two independently deployable consumers need the same versioned package.                           |
| Server Components, SSR hydration and flash prevention | Out of scope for this SPA. Do not add SSR-only requirements to acceptance criteria.                                                                                                                     |
| A generic reference CRM                               | Validate the foundation through the source-grounded MG-01 Create Property slice.                                                                                                                        |
| Build all components before use                       | Keep proven primitives; add or promote a component only after a concrete BHMS workflow needs it.                                                                                                        |
| One large `management-ui` library                     | Use three in-app layers: primitives, operational composites, and feature-owned UI. Avoid package boundaries until they solve an observed ownership or versioning problem.                               |
| Dark mode as v1 behavior                              | Keep light as the initial theme. Gate 1 defines both palettes; Gate 2 implements the approved local theme preference and accessible toggle.                                                           |
| Permission-aware UI as a framework feature            | Continue capability-based route/action visibility through `SessionPort`; require `property.read` for meter/service navigation. Treat it solely as UX, never authorization.                              |
| DataTable feature checklist                           | Start from the existing presentational table. Add server pagination, sorting, filters, selection, or TanStack Table only when an approved list endpoint defines the required request/response contract. |

## 4. Target architecture and dependency rules

```text
                         application composition (`app`)
                       /            |             \
                      v             v              v
                 features        app shell       providers
                      \             |             /
                       \            v            /
                        └── operational composites ──┘
                                      |
                                      v
                              shared UI primitives
                                      |
                                      v
                         tokens and interaction conventions
```

This is a permission model, not a required render tree: a feature may use a
primitive directly; `app` may compose the shell and operational composites
directly; neither path requires an artificial intermediate wrapper.

Rules:

1. Tokens do not import React or feature code. Components consume semantic
   tokens; raw palette values and duplicated arbitrary spacing are exceptions
   requiring an explicit design decision.
2. Primitives have no BHMS business terminology, API calls, route imports, or
   capability checks. They expose narrow, typed, accessible APIs.
3. Operational composites may express stable operational patterns such as page
   framing, empty/error/loading states, form actions, and table framing. They
   receive content and callbacks; they do not fetch data or make business
   decisions.
4. A feature owns domain copy, Zod schemas, API/request mapping, React Query
   hooks, URL parameters, capability metadata, workflow states, and
   feature-specific complex stories.
5. `app` composes features and owns the route catalogue, shell, provider order,
   and top-level error recovery. Features do not import app internals.
6. Import shared APIs through their documented entry points. Do not add broad
   barrel exports merely for convenience.
7. Dependency rules are executable. The existing ESLint configuration already
   checks sample-era cross-feature zones and import cycles. Gate U0 replaces
   those obsolete zones with the BHMS rules below and CI must run them:
   - `features/**` must not import `app/**`;
   - `components/ui/**` must not import `features/**`, `app/**`, or API/query
     adapters;
   - operational composites must not import feature API/query adapters;
   - no circular dependency may cross a layer boundary.
   A documented exception must be narrow, time-bounded, and removed after the
   relevant migration.

## 5. Foundation contract

### 5.1 Design tokens

Maintain CSS variables as the token delivery mechanism. Define and document:

- primitive palette only where needed to derive semantics;
- semantic surface, content, border, action, focus, success, warning,
  information, destructive, and disabled tokens;
- typography roles for page title, section title, body, label, helper text,
  table header, table cell, and financial/state labels;
- spacing, radius, elevation, breakpoint, z-index, density, and motion rules;
- Vietnamese text checks: diacritics, long labels, error messages, and compact
  operational tables.

`index.css` and `tailwind.config.cjs` are the source of truth. A component may
not introduce a new visual role without adding a semantic token or recording
why a local value is genuinely unique.

### 5.2 Required visual and interaction patterns

The v1 UI contract is deliberately small:

- action hierarchy: one primary action per local task, then secondary,
  destructive, and low-emphasis actions;
- page frame: breadcrumb, title, purpose/context, scoped actions, then content;
- state matrix: loading, empty, validation, forbidden, conflict, recoverable
  system error, and intentionally unavailable;
- data-first presentation: tables for operational collections, explicit status
  badges, row actions with accessible labels, and no dashboard metric invented
  before its reporting contract exists;
- forms: visible required state, inline field error, error summary when useful,
  pending/double-submit protection, retained values after recoverable failure,
  and a deliberate cancel/unsaved-change policy;
- responsive behaviour: preserve the operational task first. A table must have
  a documented per-screen strategy (scroll, selected essential columns, or a
  feature-specific alternate representation), not an accidental mobile wrap;
- focus and overlays: keyboard navigation, visible focus, focus return after
  Dialog/Sheet close, Escape behaviour, and no action available only on hover.

### 5.3 Component promotion rule

Classify every new UI contribution before adding it:

| Class                 | Location                                          | Promotion threshold                                                                         |
| --------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Primitive             | `components/ui`                                   | Generic interaction/accessibility need, at least two plausible consumers, no domain terms.  |
| Operational composite | `components/layouts`, `states`, or `data-display` | Repeated BHMS operational pattern with stable API and evidence from real use.               |
| Feature component     | `features/<module>`                               | Default for a new domain screen or workflow. Promote only after repetition is demonstrated. |
| App composition       | `app`                                             | Routing, provider, shell, or cross-feature composition only.                                |

All third-party shadcn code is vendor source within this repository, not an
opaque dependency. Before adoption, verify its registry, license, React/Radix
compatibility, accessibility behaviour, and whether a local equivalent already
exists. Migrate callers before retiring a duplicate public API.

### 5.4 Component adoption policy

The shadcn registry/UI kit is an implementation source, not a design authority.
Maintain a small component inventory with one of these states:

| State | Meaning | Allowed action |
| --- | --- | --- |
| Existing | A BHMS public component already satisfies the need. | Reuse it; do not introduce a parallel variant. |
| Candidate | A concrete approved workflow needs a component that does not exist. | Evaluate privately; it is not available for general use. |
| Approved | The component passed the adoption checklist and has a BHMS public API. | Use it through the documented entry point. |
| Deprecated | The public API has a replacement and a caller migration plan. | Do not add consumers; remove only after migration evidence. |

Candidate-to-approved checklist:

1. Name the approved workflow and consumer; search the current component
   inventory first.
2. Compare only the relevant shadcn/UI-kit candidate(s), including license,
   dependency footprint, maintained React/Radix compatibility, keyboard and
   screen-reader behaviour.
3. Apply BHMS semantic tokens and the established action, density, and overlay
   conventions; do not inherit a kit visual variant merely because it exists.
4. Define a narrow typed API and decide its layer using the promotion rule.
5. Add stories for variants and meaningful states, focused tests, and adoption
   notes before making it public.

Do not batch-upgrade working components merely because the external kit
publishes a newer variant.

### 5.5 Token contract and density baseline

The token reference must define names, intent, permitted consumers, and source
of truth for each group:

| Group | Minimum v1 contract |
| --- | --- |
| Colour | semantic surface/content/border/action/focus/status/disabled roles; contrast target for every foreground-background pair |
| Typography | font family, size, weight, line-height and letter-spacing roles for page, form, and table text |
| Spacing | shared space scale plus page, section, toolbar, and form-gap conventions |
| Sizing | control heights, icon sizes, page/container bounds, and touch-target minimums |
| Radius and elevation | stable surface and overlay levels; no local shadow vocabulary |
| Motion and layering | durations/easing, reduced-motion behaviour, and z-index levels for sticky shell and overlays |
| Responsive | named breakpoints and the behaviour each layout pattern adopts at them |
| Density | one default operational density: table row height, header/cell padding, table type role, toolbar gap, and filter-control height |

Density is a token contract, not a runtime density engine. A future compact or
comfortable mode requires a product decision and evidence from real operators.

### 5.6 Capability and session-failure convention

The foundation distinguishes three responsibilities:

| Concern | Owner | Required UI result |
| --- | --- | --- |
| Route capability | route catalogue and app guard | Hide non-applicable navigation; render a forbidden state for a direct route. |
| Action capability | feature/action composition | Hide or disable an action only with an accessible explanation when the workflow needs it. |
| Backend authorization | server | Authoritative permit/deny decision; the UI must safely handle its response. |

Use the common `ApiError` classification and state-surface patterns rather than
inventing per-feature handling:

- **401 / expired or anonymous session:** clear local session through the
  session boundary and redirect to login with a safe internal return path;
- **403:** retain safe page context where possible and show a forbidden state
  or action feedback; do not infer a new capability locally;
- **capability refresh/restore failure:** use the session loading or recoverable
  error convention, not an optimistic allow;
- **capability changes while open:** re-evaluate at the next session refresh or
  failed API response, then remove the unavailable action/route. The backend
  result remains authoritative.

The precise automatic refresh and current-actor semantics remain blocked on a
released backend contract; mock behaviour must be labelled as such.

### 5.7 DataTable v1 responsibility boundary

`DataTable` v1 is a presentational component. It owns typed columns, cell
rendering, table semantics, responsive strategy, row-action affordances, and
one state presentation boundary. `StateSurface` owns the reusable visual
language of loading, empty, error, forbidden, and conflict states.

The table API selects which state applies and delegates rendering to
`StateSurface`; it must not create competing generic state messages. A feature
owns fetching, query parameters, server pagination/sorting/filter mapping, and
the decision to render the table.

TanStack Table, server pagination/sorting, column visibility/pinning, row
selection, bulk actions, saved views, and exports are **DataTable Enhancements**.
Each requires a named BHMS consumer, an approved request/response contract, a
responsive decision, and focused tests before adoption.

## 6. Delivery gates

Work is accepted by evidence, not by calendar week. Documentation, stories,
and focused tests are part of each gate rather than a final phase.

### Gate U0 — Baseline and governance

**Outcome:** one agreed UI contract and a safe starting point.

- Confirm the active branch and preserve the existing cleanup ledger.
- Record the current stack as the approved v1 stack; do not initialize a second
  application, monorepo, or package manager.
- Create **ADR-001 — Retain Existing React/Vite Architecture**. It records the
  scope-control rationale and permits reconsideration only when two
  independently deployable consumers require a versioned shared package, or an
  approved platform migration changes that constraint.
- Create a compact UI inventory: retain, adapt, replace, or remove. Every
  removal requires import/route/story/test evidence.
- Replace the remaining sample-era ESLint import zones with the executable BHMS
  dependency rules from section 4, and add their lint result to CI.
- Establish a UI change template: purpose, consumers, state matrix,
  accessibility notes, token impact, stories/tests, and promotion decision.
- Define the Storybook information architecture around component categories
  (`UI`, `Data display`, `Layouts`, `States`) rather than implementation gates.

**Exit evidence:** inventory approved; no duplicate foundation work starts
without a named owner and acceptance criteria; ADR-001 and lint-boundary
evidence are published.

### Gate U1 — Token and visual contract

**Outcome:** the existing semantic token base expresses the DESIGN.md monochrome
visual direction while retaining BHMS operational density and meaning.

- Audit `index.css` and Tailwind mappings against the token contract in section
  5.1; remove only redundant, unconsumed style rules.
- Add missing semantic roles only when an existing component or MG-01 state
  needs them.
- Define density and status conventions for the DESIGN.md monochrome direction:
  restrained surfaces, compact tables, progressive disclosure, and
  high-clarity financial/state labels.
- Verify contrast and keyboard-focus visibility for both token palettes. Theme
  state and persistence are implemented in Gate 2 of the approved redesign.

**Exit evidence:** token reference, visual regression/story coverage for the
core primitives, and no core component relies on an unexplained raw colour.

### Gate U2 — Primitive library hardening

**Outcome:** a narrow, stable primitive set with one public API per concept.

- Audit the current button, input, select, checkbox, tabs, tooltip, popover,
  dialog/alert dialog, sheet, dropdown, table, skeleton, spinner, badge, and
  form primitives.
- Keep implementations that already meet the contract; standardize variants,
  loading/disabled semantics, labels, focus, and exports where needed.
- Keep the existing React Hook Form/Zod integration. Do not add every control
  from the generic plan; date ranges, multiselect, upload, command menus, and
  split buttons need an approved consumer first.
- For any replacement, migrate all callers and stories before deleting the old
  primitive.

**Exit evidence:** type check, focused interaction tests, core stories, and an
accessibility review of keyboard/overlay paths.

### Gate U3 — Shell, navigation, and page composition

**Outcome:** every future BHMS feature lands in the same application frame.

- Preserve `AppProviders` and the router/provider ownership model.
- Evolve `AppShell`, the titleless `PageContainer`, desktop/mobile navigation,
  breadcrumbs, and the route catalogue as one contract.
- Keep navigation capability-filtered via `can`/`canAny`; add an action guard
  helper only when the first action proves a common need.
- Keep unavailable module entries honest until their API contract and feature
  gate are released.
- Treat the disabled property scope selector as a planned shell slot, not as a
  fake workspace switcher. Connect it only after the current-actor and
  PropertyScope contract exists.

**Exit evidence:** route/shell tests cover anonymous redirect, capability
filtering, forbidden route handling, mobile navigation, and intentional
unavailability. This is mock-backed until a real actor contract is available.

### Gate U4 — Operational UI patterns

**Outcome:** stable composition patterns, not a speculative admin framework.

- Harden `StateSurface` and its loading/empty/error/forbidden/conflict/
  unavailable variants; map server failures only through the safe
  ProblemDetails adapter.
- Keep `PageContainer`, `StatusBadge`, form actions, FormSheet, the base table,
  and `OperationalFilters` as candidates. Promote or reshape their API only
  after MG-01 uses them.
- Document URL-query ownership and reset rules for filters. Do not add
  server-side sorting, selections, bulk actions, saved views, or global search
  before a released list/search contract requires them.
- Define a table-responsive decision record for each future list screen.

**Exit evidence:** each retained pattern has a story showing its important
states and focused tests for its interaction contract.

### Gate U5 — Reference vertical: MG-01 Create Property

**Outcome:** prove that the foundation supports one real vertical slice.

- Create a feature-owned Properties module with the confirmed `POST
  /api/v1/properties` request (`code`, `name`, optional `address`, optional
  `description`) and response handling.
- Start with a contract map that records input fields, client/server validation,
  request/response shape, ProblemDetails cases, capability requirement, and
  workflow states. Missing fields, lifecycle rules, and list/detail behaviour
  are explicitly out of scope rather than inferred.
- Create a component map that classifies every UI need as existing reusable,
  shared-component adaptation, or Property-feature-only. Record why any shared
  API is promoted.
- Use the approved `property.create` capability for the create action. Do not
  make a list, detail, or Room feature merely to demonstrate generic templates.
- Exercise page frame, form primitives, validation, pending/success/error/
  conflict/forbidden states, notifications, and safe retry using
  contract-shaped MSW handlers.
- Promote only the abstractions repeated by the completed feature; leave
  one-off composition in the feature.

At gate close, run a foundation-validation review: identify friction in form
composition, error mapping, accessibility, and public component APIs; correct
the foundation only for proven reusable needs or confirmed architectural
requirements.

**Exit evidence:** mock-backed route/component tests cover success, client and
server validation, duplicate conflict, forbidden action, and retry. Live
integration remains a separate gate until login/current-actor/PropertyScope
contracts are released.

### Gate U6 — Release readiness and future-module handoff

**Outcome:** future modules can implement UI consistently with an explicit
definition of ready.

- Publish component usage notes, token reference, shell/page recipe, state
  matrix, feature folder template, and a short contribution checklist.
- Keep Storybook as the visual catalogue; maintain one global router in
  `.storybook/preview.tsx` and do not add nested routers in stories.
- Run CI checks for type checking, lint, relevant Vitest suites, Storybook
  build, and browser suites where the host can start Vite. Report environment
  blocks explicitly rather than calling browser verification complete.
- Keep separate records for inspected source, mock-backed evidence, focused
  tests, live backend integration, and environment-blocked verification.

Use the following verification matrix in every gate report:

| Evidence | What it proves | What it does not prove |
| --- | --- | --- |
| Unit test | Pure utility, mapper, or state logic | Rendered interaction or backend integration |
| Component test | Component interaction in the test DOM | Browser compatibility or backend connectivity |
| Storybook | Reviewed visual variants and states | Behavioural integration |
| MSW integration | Contract-shaped frontend request/response handling | Live backend compatibility |
| Browser E2E | A user journey in a reachable browser environment | Production backend correctness unless it uses that backend |
| Live-backend integration | Actual released frontend/backend contract behaviour | Broad visual or accessibility coverage |

**Exit evidence:** a new feature can start with the checklist below and use the
shell, primitives, states, and documented patterns without copying code.

## 7. Feature UI admission checklist

A future feature may move from design to implementation only when it has:

1. a named specification/workflow and explicit out-of-scope boundary;
2. released API, authorization, pagination/filtering, masking, and
   ProblemDetails contracts, or clearly labelled MSW-only status;
3. route metadata: label, ownership, required capabilities, PropertyScope
   requirement, availability, and breadcrumb intent;
4. a state matrix including loading, empty, error, forbidden, and relevant
   lifecycle/conflict states;
5. a responsive strategy for tables/forms and an accessibility review;
6. a decision on which UI is feature-owned versus promoted; and
7. route/component/API tests plus stories for complex feature states.

## 8. Definition of done for the foundation

The foundation is ready for Phase 1 feature delivery when:

- future modules compose the same shell, page frame, semantic tokens,
  primitives, state surfaces, and form/table conventions;
- capability-aware navigation is sourced from the route catalogue and session
  boundary, without role-name branches in feature UI;
- no UI package, endpoint, dashboard, or data-management capability was
  invented merely to satisfy a generic framework checklist;
- duplicated primitives have one documented public API, with callers migrated;
- stories and focused tests prove interaction and visual states, while live
  backend and browser claims remain separately evidenced; and
- MG-01 Create Property proves the contract in one real vertical slice.

## 9. Deferred until concrete demand

Do not schedule these as foundation v1 deliverables: monorepo extraction,
Next.js migration, SSR, multi-workspace UI,
notifications centre, dashboards/KPIs/charts, universal resource templates,
report/export UI, advanced filtering, saved views, bulk actions, schema-driven
forms, file upload, i18n, audit-log UI, and enterprise tenancy features.

They can enter a later plan only with a BHMS requirement, released backend
contract, a named consumer, and a fit assessment against the established UI
contract.
