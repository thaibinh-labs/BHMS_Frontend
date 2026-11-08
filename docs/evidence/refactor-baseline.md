# Frontend refactor baseline

Date: 2026-11-08. Measured on `main` (`d8eb343`) plus the coverage provider commit, before any
refactor change. Commands run from `apps/` on Windows 11 with Node and Yarn 1.22.22. Later
refactor PRs compare against these numbers.

## Unit tests and coverage

Command: `yarn test:coverage` (Vitest 2.1.4, v8 provider, one worker).

| Measure | Value |
| --- | --- |
| Test files | 105 passed of 105 |
| Tests | 1174 passed of 1174 |
| Duration | 545 s (tests 296 s, setup 80 s, environment 78 s) |
| Statements / lines | 87.92 % |
| Branches | 89.47 % |
| Functions | 84.26 % |

## `act` warnings

Count of "not wrapped in act" warnings in the same run, by test file. Total: 1079.

| Test file | Warnings |
| --- | --- |
| `src/app/__tests__/room-workspace.test.tsx` | 908 |
| `src/app/__tests__/room-workflows.test.tsx` | 113 |
| `src/app/__tests__/room-quick-operations.test.tsx` | 42 |
| `src/app/__tests__/audit-contextual-links.test.tsx` | 12 |
| `src/app/routes/app/administration-route.test.tsx` | 3 |
| `src/app/__tests__/access-integration.test.tsx` | 1 |

## Production build

Command: `yarn build`. 2257 modules, 36 chunks after merging, built in 9 s.

| Measure | Value |
| --- | --- |
| JavaScript files | 40, 1,402,706 bytes in total |
| CSS files | 77,983 bytes in total |

Largest files (raw, then gzip):

| File | Raw | Gzip |
| --- | --- | --- |
| `vendor-react` | 236.91 kB | 77.35 kB |
| `index` (entry) | 198.13 kB | 69.08 kB |
| `properties` | 117.91 kB | 33.07 kB |
| `vendor-data` | 101.24 kB | 34.27 kB |
| `vendor-zod` | 89.74 kB | 25.65 kB |
| `property-context` | 76.96 kB | 24.63 kB |
| `index` (CSS) | 76.62 kB | 13.81 kB |
| `audit` | 76.31 kB | 23.49 kB |
| `users` | 66.39 kB | 22.20 kB |
| `vendor-i18n` | 58.49 kB | 19.37 kB |
| `controlled-errors` | 51.90 kB | 18.17 kB |
| `tooltip` | 51.43 kB | 17.34 kB |
| `input` | 41.20 kB | 13.05 kB |
| `access` | 30.55 kB | 10.08 kB |
| `login` | 6.75 kB | 2.80 kB |

## Requests from login to `/app/properties`

A temporary Playwright spec (not committed) ran against the MSW dev server, opened
`/app/properties` while signed out, signed in as `owner@local` and waited 3 s after landing.
It used the `msedge` channel because the bundled Chromium is not installed on this machine.

| Measure | Value |
| --- | --- |
| API requests after clicking sign in | 3: `POST /api/v1/users/login`, `GET /api/v1/users/me`, `GET /api/v1/properties` |
| All requests after clicking sign in | 4 |

The dev server serves unbundled modules, so the total page request count (322) is not a
production measure and is not a baseline.

## Code counts

| Pattern | Command | Count |
| --- | --- | --- |
| `as ApiError` | `grep -rn 'as ApiError' src` | 24 (all outside tests) |
| `throw {` | `grep -rn 'throw {' src`, excluding test files | 15 (22 including tests) |
| Translated text joined with `+ ' '` | `grep -rnE "t\([^)]*\) \+ ' '\|' ' \+ t\(" src --include=*.tsx` | 27 |
| Lint warnings | `yarn lint` | 98 (0 errors) |
