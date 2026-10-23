# Audit routing and investigation refactor verification

Date: 2026-10-23. Scope: local frontend routing and lifecycle integration.

## Changes

- A typed module registration declares a page loader and optional layout loader.
  The router composes every module through the same catalog-driven path; Audit
  no longer requires a separate filtering/registration branch.
- Application-owned `propertyScopeSwitchHref` supplies scope-switch destinations
  and URL cleanup. PropertyContext retains validation and dirty/busy guards.
- `AuditInvestigationProvider` replaces the feature's former session naming.
  Authentication and current Property authority retain their existing owners.
  Route parameters supply detail identity; the shared parent still preserves
  cursor traversal, actor names and list position between terminal pages.
- Explicit recovery awaits actor/Property authority, then metadata, before
  restarting traversal. Errors retain blocked evidence; duplicate recovery and
  continuation after unmount are guarded.
- Audit workflow and contextual-link suites now use `createAppRoutes` with the
  same QueryClient as AppProviders, exercising production lazy layout composition.

## Verification

Commands ran from `apps` against synthetic MSW fixtures.

| Check | Result |
| --- | --- |
| Focused Vitest: Audit workflows/contextual links, router, Property scope/context, administration integration, session boundary, Audit keys/navigation | 9 files, 144 tests passed |
| `yarn check-types` | Application and tooling passed |
| ESLint on all changed/new TypeScript files | Passed |
| `yarn check-boundaries` | 38 passed |
| `yarn build` | TypeScript and Vite production build passed |
| `yarn check-production` | 38 generated files passed |
| `PLAYWRIGHT_PORT=3017` with `yarn playwright test e2e/audit-history.spec.ts --workers=1 --reporter=list` | 14 Chromium journeys passed |

New checks cover shared lazy parent registration, scope-switch destinations,
successful recovery ordering, metadata-only denial remaining latched during
recovery, failed authority/metadata recovery, and leaving Audit while authority
recovery is pending. Existing journeys cover canonical and
legacy detail entry, list/detail cursor retention, Property switching, contextual
returns, draft guards, keyboard interaction and responsive layout.

The first run after adopting production route composition had two cold-import
timeouts: 74 tests passed, 2 failed before initial routes finished loading. The
test host now waits explicitly for router initialization. A later validation run
overlapped the build, Vitest and Chromium suites and exceeded the test time budget
in the first case of each suite (143 Vitest tests and 13 browser journeys passed).
The final serial reruns passed all 144 Vitest tests and all 14 Chromium journeys
without timeout changes.
Existing Browserslist and console-color advisories appeared during build/browser
validation.

No authenticated live backend, PostgreSQL, hosted CI or deployment verification
was performed. Existing staged changes were preserved; this refactor was not
staged or committed.
