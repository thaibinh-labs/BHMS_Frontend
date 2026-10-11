# Foundation A1 and A2 Verification

**Status:** Complete — 2026-09-23

## A1 — Application bootstrap and recovery

- `AppStartup` renders an explicit loading state while startup initialization is pending.
- Browser MSW startup is idempotent and any startup failure renders a controlled Vietnamese recovery screen with retry and reload actions.
- `AppProviders` provides a stable composition seam for the query client, session provider, notifications, development tools, Suspense, and the global error boundary.
- Global and route error fallbacks expose a safe technical reference only; they do not render raw error messages, request bodies, tokens, or stack details.

## A2 — P1 route catalogue and intentional availability states

- `appRouteCatalog` contains the seven P1 module entries (MG-01 through MG-07), each with a stable route ID, path builder, Vietnamese label, module group, navigation placement, icon, breadcrumb behavior, capability requirement, property-scope requirement, and availability status.
- Router children, sidebar/mobile navigation, page title, and breadcrumbs derive from this catalogue.
- Each P1 entry remains lazy-loaded and deliberately renders an unavailable state until its vertical slice is implemented.
- The route guard supports an explicit forbidden state. It is a presentation seam only: A3 must bind it to the authenticated actor, capability decisions, and property scope.

## Verification performed

- `yarn check-types` — passed.
- `yarn lint` — passed.
- `yarn test --run` — passed (11 test files, 17 tests).

## Explicit non-scope

This gate does not implement authentication, token persistence, current-actor loading, capability evaluation, property selection, or any P1 module workflow. Those responsibilities remain with A3 and subsequent vertical module gates.
