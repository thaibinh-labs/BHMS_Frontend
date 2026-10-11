# Gate 0 Cleanup Ledger

## Audit scope

This is an audit record only; no application source was removed or migrated.
Gate 1 owns removals. Foundations A and B own the adaptations and replacements.

| Audit field | Recorded value |
|---|---|
| Date | 2026-09-23 |
| Workspace | `BHMS_Frontend`; runnable app: `apps` |
| Git baseline | `main`; no tracked changes. `docs/implementation/` was untracked at audit start. |
| Method | Direct inventory of source, routes, feature folders, mocks, tests, stories, layouts, shared components, and docs; source review of the adjacent backend endpoints. |

| Classification | Rule |
|---|---|
| Retain | Preserve the current generic infrastructure. |
| Adapt | Keep useful behavior, but revise its BHMS-facing contract or composition. |
| Replace | Introduce one shadcn public primitive, migrate callers, then retire the old API. |
| Remove | Delete only after imports, routes, mocks, tests, stories, and endpoint references are removed or replaced. |

## P1 navigation ownership

These areas are a future route-catalogue input, not routes created by Gate 0.

| Navigation area | Owner | Authoritative specification | Gate 0 decision |
|---|---|---|---|
| Dashboard / Reports | MG-07 | `BHMS_Specifications/02-reports/dashboard-reports-nfr-specification.md` | No fake metrics; use an unavailable state only after A2. |
| Property / Room | MG-01 | `BHMS_Specifications/01-domain/property-room-specification.md` | First feature area; F1 starts only with Create Property. |
| Tenant / Occupancy | MG-02 | `BHMS_Specifications/01-domain/tenant-occupancy-specification.md` | Wait for dependency and API contracts. |
| Contract / Deposit | MG-03 | `BHMS_Specifications/01-domain/contract-deposit-specification.md` | Wait for MG-01, MG-02, and API contracts. |
| Meter / Service | MG-04 | `BHMS_Specifications/01-domain/meter-service-specification.md` and `meter-service-state-machines.md` | Wait for MG-01, MG-03, and API contracts. |
| Invoice / Payment / Debt | MG-05 | `BHMS_Specifications/01-domain/invoice-payment-debt-specification.md` and `invoice-payment-state-machines.md` | Wait for MG-03, MG-04, and API contracts. |
| User / Permission / Audit | MG-06 | `BHMS_Specifications/01-domain/user-permission-audit-specification.md` | Cross-cutting; A3 fixtures do not substitute for a live actor contract. |

## Backend compatibility baseline

This is source-inspected evidence, not live integration evidence.

| Area | Available contract | Compatibility decision |
|---|---|---|
| Create Property | `POST /api/v1/properties`, authorization required, capability `property.create`; request `{ code, name, address?, description? }`; `201` result includes `id`, supplied fields, `status`, `version`, and Location. | **Selected first feature:** F1 / MG-01 Create Property. Build its feature-owned request/mutation and contract-shaped MSW handler only after Foundations A/B. Do not add Property list/detail or Room APIs. |
| Authentication | `POST /api/Users/login`, `POST /api/Users/refresh`, authenticated `POST /api/Users/logout`; ASP.NET bearer-token responses. | The sample cookie/session client is incompatible. A3/A4 must define `SessionPort`, bearer injection, refresh, and token storage before live work. |
| Current actor / capabilities / PropertyScope | No frontend-ready endpoint was found. | Owner/Manager/Cashier may only be clearly marked MSW fixtures in A3; never infer from `ADMIN`/`USER`. |
| Other P1 modules | No released frontend-facing contracts found for Room, Tenant, Occupancy, Contract, Deposit, Meter, Service, Invoice, Payment, Debt, Reports, User admin, or Audit. | No speculative fetchers, fake domain data, browser lifecycle, or financial policy. |
| Problem details | Backend functional tests cover validation, forbidden, not found, duplicate/lifecycle, concurrency, and unexpected failure. | A4 owns a safe mapper; the current generic `message` interceptor is not compatible. |

## Artifact disposition

Each row covers every file inside an explicit `/**` source group unless individual
paths are named. “Verify” is the required evidence before a removal is marked
complete.

| Source path(s) | Class | Owner | Next action | Verify |
|---|---|---|---|---|
| `apps/src/main.tsx` | Adapt | A1 | Retain React bootstrap; render controlled UI if browser MSW startup fails. | Startup success/failure tests. |
| `apps/src/app/index.tsx`, `app/provider.tsx` | Adapt | A1 | Preserve provider pattern; become `AppProviders` with query, router, notification, session, suspense, recovery. | Provider/retry tests. |
| `apps/src/app/router.tsx`, `apps/src/config/paths.ts` | Adapt | A2 | Replace sample paths with typed P1 metadata catalogue. | Router tests; no sample routes. |
| `apps/src/config/env.ts`, `apps/vite.config.ts`, `apps/tsconfig.json`, `apps/tailwind.config.ts`, `apps/postcss.config.js` | Retain | Platform | Preserve toolchain and aliases. | Build/type check. |
| `apps/src/lib/react-query.ts` | Adapt | A4 | Keep neutral helpers; add BHMS error and query-key conventions. | Feature-owned query tests. |
| `apps/src/lib/api-client.ts` | Adapt | A4 | Replace cookies, notification side effects, and redirect with bearer/cancellation/correlation/ProblemDetails client. | No component Axios; error mapper tests. |
| `apps/src/lib/auth.tsx` | Adapt | A3 | Replace `react-query-auth` and registration model with `CurrentActor` and `SessionPort`. | Fixture actor session tests. |
| `apps/src/lib/authorization.tsx`, `apps/src/lib/__tests__/authorization.test.tsx` | Adapt | A3 | Replace roles/comment policy with capability and PropertyScope helpers. | No feature role-name checks. |
| `apps/src/types/api.ts` | Remove | Gate 1 | Remove sample User/Team/Discussion/Comment types after callers migrate. | No imports/MSW models. |
| `apps/src/utils/cn.ts`, `apps/src/utils/format.ts`, `apps/src/hooks/use-disclosure.ts`, `apps/src/hooks/__tests__/use-disclosure.test.ts` | Retain | Platform/B | Keep neutral utilities; remove later only if unused. | Domain-free imports/usage check. |
| `apps/src/assets/logo.svg` | Remove | Gate 1 | Retire Bulletproof branding. | No import/story/route reference. |
| `apps/src/app/routes/landing.tsx` | Remove | Gate 1 | Replace with safe BHMS root in A2. | No logo or `Get started` test reference. |
| `apps/src/app/routes/auth/login.tsx`, `apps/src/features/auth/components/login-form.tsx`, `apps/src/features/auth/components/__tests__/login-form.test.tsx` | Adapt | A3 | Preserve a login entry, bind to bearer session and BHMS copy. | No cookie/JWT/team dependency. |
| `apps/src/app/routes/auth/register.tsx`, `apps/src/features/auth/components/register-form.tsx`, `apps/src/features/auth/components/__tests__/register-form.test.tsx` | Remove | Gate 1 | Public registration is outside the BHMS baseline. | No path/link/test/handler/E2E step. |
| `apps/src/app/routes/app/root.tsx`, `apps/src/app/routes/app/dashboard.tsx`, `apps/src/app/routes/not-found.tsx` | Adapt | A2/B2 | Retain root/not-found composition; replace sample dashboard with intentional BHMS state. | Shell/router smoke tests. |
| `apps/src/app/routes/app/discussions/**` | Remove | Gate 1 | Remove discussion routes and route tests. | No route/import/handler/E2E endpoint reference. |
| `apps/src/app/routes/app/users.tsx`, `apps/src/app/routes/app/profile.tsx` | Remove | Gate 1 | Remove generic user/profile surface; MG-06 starts separately. | No menu/router/mock/test reference. |
| `apps/src/components/layouts/dashboard-layout.tsx` | Adapt | B2 | Reuse responsive ideas only; become metadata/capability-driven `AppShell`. | Shell navigation tests. |
| `apps/src/components/layouts/content-layout.tsx`, `auth-layout.tsx`, `index.ts` | Adapt | B2 | Reuse only layout concepts suited to shell/page/header. | One shell API. |
| `apps/src/features/discussions/**`, `apps/src/features/comments/**`, `apps/src/features/teams/**` | Remove | Gate 1 | Remove all sample business modules. | `rg` finds no active terms/imports/endpoints. |
| `apps/src/features/users/**` | Remove | Gate 1 | Remove generic users/profile APIs and components. | No sample `/users` API/nav/type/mock/test. |
| `apps/src/features/auth/**` except listed login files | Remove | Gate 1 | Remove registration behavior and sample auth assumptions. | No registration references. |
| `apps/src/components/ui/button/**` | Replace | B1 | One shadcn Button API. | Equivalent stories/tests and caller migration. |
| `apps/src/components/ui/drawer/**` | Replace | B1/B4 | One shadcn Sheet API. | No legacy drawer imports. |
| `apps/src/components/ui/dialog/**` | Replace | B1/B4 | One shadcn Dialog/Alert Dialog API. | Caller migration and confirmation tests. |
| `apps/src/components/ui/dropdown/**` | Replace | B1 | One shadcn Dropdown Menu API. | Stories/tests and caller migration. |
| `apps/src/components/ui/table/**` | Replace | B1/B5 | shadcn Table visual base; later feature-owned DataTable. | No legacy table/pagination imports. |
| `apps/src/components/ui/form/**` | Adapt | B4 | Preserve RHF/Zod mechanics; standardize public primitives/form behavior. | Invalid focus, pending, retained values, double-submit tests. |
| `apps/src/components/ui/notifications/**`, `spinner/**` | Adapt | B3 | Reuse behavior only through standard state surfaces and safe messages. | No raw server payloads; state stories/tests. |
| `apps/src/components/ui/link/**` | Adapt | B1/B2 | Reassess against one shared interaction API. | One documented link/action pattern. |
| `apps/src/components/ui/md-preview/**` | Remove | Gate 1 | Discussion-only Markdown preview has no P1 owner. | No import/story. |
| `apps/src/components/errors/main.tsx`, `apps/src/components/seo/**` | Adapt | A1/A2 | Safe error recovery; metadata from route catalogue. | Error/metadata tests. |
| `apps/src/testing/mocks/handlers/auth.ts` | Remove | Gate 1/A3 | Replace cookie handler with A3 fixture adapter. | No `AUTH_COOKIE`/sample JWT. |
| `apps/src/testing/mocks/handlers/comments.ts`, `discussions.ts`, `teams.ts`, `users.ts`, `handlers/index.ts` | Remove | Gate 1 | Remove sample handler set; add contract-shaped BHMS handlers only in owning gate. | No sample handler registration. |
| `apps/src/testing/mocks/db.ts`, `data-generators.ts`, `mocks/utils.ts` | Remove | Gate 1 | Remove Team/User/Discussion/Comment DB and cookie helpers. | No test/E2E dependency. |
| `apps/src/testing/mocks/browser.ts`, `server.ts`, `index.ts` | Adapt | A1/A4 | Retain MSW infrastructure; handle startup failure and active handlers only. | Startup/unhandled-request tests. |
| `apps/src/testing/test-utils.tsx`, `apps/src/testing/setup-tests.ts` | Adapt | A1/A3 | Retain test shell; remove sample helpers, support fixture sessions. | Tests use fixture actors. |
| `apps/e2e/tests/smoke.spec.ts`, `profile.spec.ts`, `auth.setup.ts` | Remove | Gate 1 | Remove registration/discussion/comment/profile journeys. | No sample storage state/routes/assertions. |
| `apps/.storybook/**` | Retain | Platform/B | Keep Storybook infrastructure; stories move with their classified component. | Storybook build after each migration. |
| `apps/README.md` | Replace | Gate 1/docs | Replace Bulletproof setup/product claims. | No clone/sample claims. |
| `docs/architecture/application-overview.md`, `api-layer.md`, `components-and-styling.md`, `project-structure.md` | Replace | A/B docs | Rewrite after matched platform/primitive work. | No Teams/Discussions active-app claims. |
| `docs/development/testing.md`, `state-management.md`, `security.md`, `error-handling.md`, `performance.md`, `project-standards.md`, `deployment.md`, `additional-resources.md` | Adapt | A/B docs | Revise sample auth/mock/error/role claims as their gates land. | No cookie/ADMIN/USER/Teams/Discussions claim. |
| `docs/implementation/plans/frontend-implementation-strategy.md`, this ledger, `frontend-traceability.md` | Retain | Strategy | Maintain gate evidence. | Update before each gate closes. |

## Gate 1 guardrails

1. Establish a minimal BHMS route registry and protected home before removing route targets.
2. Remove registration and generic navigation, then sample routes/features.
3. Remove their API types, mocks, test helpers, unit tests, and E2E tests only after imports are gone.
4. Run the verification searches in this ledger, type check, lint, and a router smoke test.

No deletion is approved merely because of a folder name: forms, notifications,
layouts, MSW, Storybook, and test infrastructure have deliberate reuse paths.

## Gate 0 exit evidence

- All inventoried sample artifacts have a classification, owner, next action, and verification rule.
- Each P1 navigation area is mapped to an MG-01–MG-07 specification owner.
- The backend baseline separates source-inspected Create Property support from unavailable contracts and live verification.
- F1 / MG-01 Create Property is selected before feature source is written.
