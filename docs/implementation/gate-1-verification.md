# Gate 1 Verification Record

**Status:** Complete on 2026-09-23.

## Delivered boundary

- Removed the Teams, Discussions, Comments, generic Users/Profile, public
  registration, sample roles, sample API types, sample MSW database/handlers,
  data generators, and sample Playwright journeys.
- Registered only the safe root, login placeholder, protected application root
  with a neutral home placeholder, and not-found route.
- Kept shared infrastructure deliberately: Vite, Query Client, MSW browser and
  server setup, Storybook, retained primitive tests, neutral layouts, and the
  generic table base.
- The temporary `ProtectedRoute` fails closed until Foundation A3 provides the
  approved BHMS `SessionPort` and `CurrentActor` contract.

## Verification

| Check | Result |
|---|---|
| `yarn check-types` | Passed |
| `yarn lint` | Passed |
| `yarn test --run` | Passed, including `src/app/__tests__/router.test.tsx` |
| Sample-domain search | No active Discussion, Comment, Team, Profile, public-registration, `ADMIN`, `USER`, or sample `/auth/*` endpoint references. Framework identifiers such as `userEvent` and the `/login` route remain intentionally. |

## Deferred work

- Foundation A3 defines session restore, bearer token handling, fixture actors,
  capabilities, and PropertyScope.
- Foundation A2 replaces the minimal route list with the typed P1 catalogue.
- Foundation B replaces/adapts the retained primitives and layouts according to
  the cleanup ledger.
