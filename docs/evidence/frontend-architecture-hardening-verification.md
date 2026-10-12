# Frontend architecture hardening — verification record

- Execution date: 2026-10-12, Asia/Saigon (UTC+07:00).
- Plan: [Frontend architecture hardening](../implementation/plans/frontend-architecture-hardening-plan.md).
- Status: **AR0–AR1 complete**; AR2–AR6 have not started.
- Baseline HEAD: `5ed85ef3837de70c375a2128547c37e25562b235`.
- Raw production capture: [Asset inventory and route requests](frontend-architecture-hardening-baseline.json).

Sections 1–6 establish the AR0 baseline. They do not repair the known lint,
tooling, ownership, request-coordination, or production-artifact issues. No
application source, dependency manifest, lockfile, workflow, backend, or
specification was modified by AR0.

## 1. AR0 completion and environment

| Task | Evidence | Result |
| --- | --- | --- |
| AR-001 | Branch/HEAD, initial working tree, runtime versions, instructions below | Complete |
| AR-002 | Findings F01–F10 rechecked; cross-repository contract drift identified | Complete |
| AR-003 | Fresh type/lint/serial-test/build runs; failures and warnings separated | Complete |
| AR-004 | New production build plus cold-context login/shell/Users request capture | Complete |
| AR-005 | This record, raw JSON, plan checklist/status updates, and index links | Complete |

| Item | Observed value |
| --- | --- |
| Repository | `D:/Work/Personal_Projects/BHMS/BHMS_Frontend` |
| Branch | `main` |
| HEAD subject | `feat(properties): streamline hierarchy UI` |
| Runtime | Node `v24.16.0`; Yarn `1.22.22`; Vite `5.2.11`; Vitest `2.1.4` |
| Shell/platform | PowerShell on Windows |
| Installed browser used | Microsoft Edge `155.0.4283.45`, headless, 1440 × 900 |
| Bundled Chromium | Not installed at Playwright's resolved `chromium-1217` executable path; no browser download was performed |
| Production build configuration | API origin `https://localhost:7296`; `VITE_APP_ENABLE_API_MOCKING=false` |
| Preview | `http://127.0.0.1:4179`, started for capture and stopped afterward |

Initial working-tree entries were:

```text
 M docs/README.md
?? docs/implementation/plans/frontend-architecture-hardening-plan.md
```

Those existing plan/index edits were preserved and extended only for AR0 tracking.
The production source and CI/setup files had no changes relative to baseline HEAD.

No filesystem `AGENTS.md` was found in the repository or checked ancestor
directories. The user-supplied instructions in this chat apply: respond in
English, provide precise developer-facing explanations, and identify assumptions,
limits, and unresolved issues. The requested execution scope is AR0 only. No
subagents were used and no commit was created.

## 2. Current findings and contract drift

### 2.1 F01–F10 reconfirmed

| Finding | Current evidence | Disposition |
| --- | --- | --- |
| F01 | Root `prepare` targets absent `apps/nextjs-app`, `apps/nextjs-pages`, and `apps/react-vite`; both Next.js workflows target absent directories; `apps/mock-server.ts:7` imports absent `testing/mocks/db` | Confirmed; repair in AR1 |
| F02 | Vite workflow uses push `branches: ["*"]`, PR `branches: [master]`, and `docs/**` exclusion; `administration-contract.test.ts` imports snapshots from `docs/integration/contracts` | Confirmed; repair in AR1 |
| F03 | General `QueryState` remains at `access-common.tsx:76`; seven Property components and the Users list/detail/onboarding consume it | Confirmed; relocate in AR2 |
| F04 | Alias import inspection finds 17 cross-feature runtime imports plus shared navigation and shared paths importing app metadata; current ESLint zones do not restrict all of these dependencies | Confirmed; boundaries in AR2 |
| F05 | Building/Floor forms repeat snapshot, stale/version, reason, confirmation, parent activity, explicit reload, and committed-state mechanics | Confirmed; extract mechanics in AR3 |
| F06 | `usePropertyCommand.authorize` calls `session.revalidateActor()` then scoped `context.revalidate()`; provider `revalidate` calls `revalidateActor()` again | Confirmed static call path; no command was submitted to measure it in AR0; coordinate in AR4 |
| F07 | Access invalidation matches broad actor queries; profile invalidation matches all actor-prefixed queries; Property predicates destructure positional resource/parent fields | Confirmed; key factories/policies in AR4 |
| F08 | Mock startup depends on parsed `env.ENABLE_API_MOCKING` without a compile-time development guard; production emits the browser mock chunk and service worker | Confirmed by source and new build; separate artifacts in AR5 |
| F09 | Role editor, user-access editor, and onboarding still combine controllers and large sections; permission grouping exists in both the role matrix and picker | Confirmed; purposeful extraction in AR3 |
| F10 | Shared exports retain `PageContainer` and `SectionCard`; PageContainer remains in stories/tests; project-structure guidance explicitly retains template examples | Confirmed; retire/update in AR5–AR6 after consumer checks |

The TypeScript AST/resolver scan covered 179 non-test/non-story source files
outside `testing`. Its static runtime import/re-export graph found **zero cycles**.
The 19 cross-boundary alias imports are listed in the raw JSON. The scan excludes
type-only declarations and does not analyze dynamic imports; these counts do not
establish complete independence or absence of runtime integration problems.

### 2.2 Frozen frontend contracts

No frontend contract snapshot was changed. SHA-256 values:

| Snapshot | SHA-256 |
| --- | --- |
| `openapi-2026-10-09.json` | `5F5288F65FBC16ED1262661AA88EB7458A3422D6F052D6400BB5F3AE06C80E6B` |
| `capability-catalog-2026-10-09.json` | `849183D4E6F29BB0A8E065A0F9147107D0D4A7FFCA6B41C4EB33CB595DFB00A4` |

### 2.3 Concurrent sibling repository work

- Backend HEAD was `150fee2`, with existing tracked and untracked changes for Audit reads, migrations, dependency injection, tests, and API documentation.
- The local untracked `src/Web/Endpoints/AuditEvents.cs` maps four GET routes: `/api/v1/audit-events`, `/{eventId:guid}`, `/actors`, and `/filter-options`.
- The accompanying [local Audit read contract](../../../BHMS_Backend/docs/audit-read-api-contract.md) describes cursor pagination and current `audit.read` scope. Its [evidence document](../../../BHMS_Backend/docs/audit-read-api-evidence.md) reports backend checks; those checks were not rerun or independently certified by AR0.
- Specifications HEAD was `52f7f91`, with existing changes to the decision log, module map, traceability, MG-06 specification, and integration specification. DEC-073/DEC-074 authorization amendments are present in the working-tree diff; their commit/release status must not be inferred from their presence.
- The frontend Audit route still renders `AuditUnavailable` and has no adapter for those new local routes. The frozen frontend OpenAPI snapshot remains unchanged.

These sibling changes were inspected read-only and left untouched. Their existence
means the dated snapshot must not be described as the entire current backend
source surface. Deployment/release status was not established. Reconcile and
publish the intended contract before any future Audit frontend implementation;
that work is outside AR0 and does not block baseline completion.

## 3. Fresh validation results

Commands ran from `apps`, using installed dependencies. No installation, formatter,
snapshot update, or auto-fix was run. Independent commands ran concurrently;
durations below are observational and must not be used as speed benchmarks.

| Command | Exit | Result | Observed elapsed time |
| --- | ---: | --- | ---: |
| `yarn check-types` | 0 | Passed | 34.47 s wrapper wall time |
| `yarn lint` | 1 | One pre-existing lint error | 96.00 s wrapper wall time |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | 0 | **521 passed; 51 files passed** | 248.41 s Vitest duration; 258.06 s wrapper wall time |
| `yarn build` | 0 | Passed; 2,161 transformed modules | 49.45 s wrapper wall time; 20.46 s Vite build |

Exact lint failure:

```text
src/app/__tests__/hierarchy-acceptance.test.tsx
156:7 error Avoid using multiple assertions within `waitFor` callback
testing-library/no-wait-for-multiple-assertions
```

Both assertions remain in source. Fixing them belongs to AR-106, not AR0. This
known failure is explicitly permitted by the AR0 exit criterion and remains an
AR1 gate failure.

Warnings remain separate from failures:

- React `act` warnings occurred in Access integration, administration-route, DataTable, and startup tests. The suite still passed; warning cleanup was not performed.
- Vite reported a JavaScript chunk larger than 500 kB. No chunk configuration or warning threshold was changed.
- No full Playwright journey suite, Storybook build/browser suite, authenticated live test, CI execution, database test, or hosting deployment was run by AR0.

## 4. Production asset and initial-route baseline

### 4.1 Capture method and safety boundary

1. Build the unchanged application with `yarn build`.
2. Start `yarn preview --host 127.0.0.1 --port 4179 --strictPort` from `apps`.
3. Enumerate every file in `dist`, recording exact bytes, `gzipSync` bytes, and SHA-256.
4. Launch the installed Edge channel through the existing `@playwright/test` Chromium API. Create a fresh context for each route, block service workers, and use routing interception, which disables the HTTP cache.
5. For authenticated routes only, seed a synthetic session in that isolated context and fulfill `/users/me` with the repository's fixture Owner; fulfill Users/Property directories with empty paged responses. Only GETs for those known API routes are allowed; other API requests are aborted. No real token or backend traffic is used.
6. Navigate to login, the global authenticated shell, and the global Users directory; wait for network idle, the page form/main region, and font readiness. Record requests, resource timing, titles, and JavaScript page errors.
7. Close each context/browser, write the raw JSON, verify the favicon fallback locally, and stop the preview process.

The external stylesheet `https://rsms.me/inter/inter.css` was intentionally
blocked on every route; pages used fallback fonts. The inline capture command's
initial broad blocked-request check exited 1 because it included this deliberate
font block. All three captures completed with document HTTP 200, zero page errors,
and zero unexpected API calls. The raw record explicitly preserves this caveat;
this was not a fully network-enabled browser acceptance run.

No real backend request or write was made, no user browser profile was used, and
no credentials were persisted in the evidence. One unthrottled local sample per
route is sufficient to record dependencies, not to establish latency, visual
conformance, or accessibility acceptance. Repeat these capture conditions when
comparing AR5 loading boundaries.

### 4.2 Emitted artifact inventory

The build emitted **19 files**: 13 JavaScript chunks, one stylesheet, and five
other files including HTML, logo, service worker, redirect configuration, and
robots metadata. The JSON contains the full paths, sizes, and hashes.

| Artifact | Exact bytes | Gzip bytes | Observation |
| --- | ---: | ---: | --- |
| `index-Chzn0LWd.js` | 645,101 | 204,107 | Requested by all three routes |
| `browser-CvRTAACo.js` | 101,293 | 31,192 | Emitted but not requested in these captures with mocking disabled |
| `index-Dr48E6Eg.css` | 63,878 | 11,843 | Requested by all three routes |
| `brand/bhms-logo.png` | 1,099,434 | 872,756 | Requested by all three routes; resource timing shows 1,099,434 encoded bytes |
| `mockServiceWorker.js` | 7,515 | 2,588 | Emitted; no worker was registered during capture |
| `index.html` | 759 | 448 | Preview HTML response |
| `_redirects` | 18 | 38 | Existing SPA rewrite: `/* /index.html 200` |

Vite displayed the main chunk as 643.87 kB and the browser chunk as 100.86 kB;
use the exact file bytes above and raw JSON for comparisons. Gzip column values
use Node's default gzip calculation and represent compressed content, excluding
response headers. Do not equate these totals with a complete page transfer budget.

### 4.3 Cold-route dependencies

Each route also requested the same CSS file (63,878 bytes / 11,843 gzip bytes),
the logo, the favicon path, and the deliberately blocked external stylesheet.

| Route | JS files | JS exact bytes | JS gzip bytes | Intercepted API GETs | Document / page errors |
| --- | ---: | ---: | ---: | ---: | --- |
| `/login` | 4 | 685,529 | 219,651 | 0 | HTTP 200 / 0 |
| `/app?scope=all` | 2 | 665,412 | 210,981 | 2 | HTTP 200 / 0 |
| `/app/users?scope=all` | 7 | 799,436 | 257,716 | 2 | HTTP 200 / 0 |

Requested JavaScript chunks:

- Login: `index`, `login`, `zod`, and `switch`.
- Authenticated shell: `index` and `module-entry`.
- Users directory: `index`, `users`, `module-entry`, `status-badge`, `access-policy`, `zod`, and `user-editor`.

Intercepted API request paths:

```text
/login
  none

/app?scope=all
  GET /api/v1/users/me
  GET /api/v1/properties?page=1&pageSize=20

/app/users?scope=all
  GET /api/v1/users/me
  GET /api/v1/users?search=&page=1&pageSize=20
```

The authenticated root is the existing dashboard unavailable state; it measures
shell loading and does not establish a functioning dashboard module. The Users
directory measures empty-list loading with a synthetic Owner, not account changes.

### 4.4 Additional observations for later work

- The 1.1 MB logo is larger than the compressed JavaScript totals for each measured route. Record it as an AR5 asset-budget candidate; AR0 does not replace or optimize it.
- `apps/index.html` references `/brand/logo.png`, which is absent from `dist`. A separate local GET confirmed HTTP 200, `text/html`, 759 bytes, exactly matching `dist/index.html`: the SPA fallback is serving HTML for the favicon. This is a later asset-reference fix, not a successful image response.
- The external font request and its real-network costs were excluded. Include font delivery explicitly in any later whole-page performance acceptance.
- The existing `_redirects` is deployment configuration evidence, not proof that a hosting provider or backend CORS configuration has been validated.

## 5. AR0 package tracking, unresolved issues, and handoff

| Package | Result at AR0 close | Outstanding boundary |
| --- | --- | --- |
| AR0 | **Done**: all five tasks completed with new baseline evidence | No AR0 blocker remains |
| AR1 | Not started | Known lint error; obsolete setup/CI/mock-server references; browser/runtime reproducibility |
| AR2 | Not started | Shared/feature ownership and collaboration enforcement |
| AR3 | Not started | Form/editor/controller extraction with unchanged behavior |
| AR4 | Not started | Fresh authority coordination and typed invalidation |
| AR5 | Not started | Mock artifact separation, initial dependencies, legacy adapters; recorded logo/favicon observations |
| AR6 | Not started | Final combined validation, adoption documentation, and applicable CI/browser/Storybook evidence |

At AR0 close, completion did not imply green lint, repaired CI, release readiness,
live backend verification, or deployment. Subsequent AR1 implementation and its
separate verification are recorded below.

## 6. Documentation verification

At AR0 close, the plan, this record, the raw JSON, and the documentation index were checked for
local-link existence, unique task IDs, tracking consistency, JSON parsing, asset
hash/size consistency, balanced code fences, and whitespace. Only AR-001–AR-005
were marked complete. AR1–AR6 were unchecked. Existing unrelated frontend and
sibling-repository edits are preserved.

## 7. AR1 — Delivery tooling implementation

- Date: 2026-10-12; Node 24.16.0, Yarn 1.22.22, Playwright 1.59.1.
- Starting HEAD: `41f435a` (`docs(architecture): record frontend baseline`).
- Scope: delivery tooling and the assertions needed for reliable checks; no API,
  authorization, business workflow, or live configuration changes.
- The implementation plan remains local and is excluded from commits as requested.

### 7.1 Changes and task coverage

| Task | Implementation |
| --- | --- |
| AR-101 | Root `setup` and dev/build/type/lint/serial-test forwarding; no root prepare lifecycle |
| AR-102 | Dependency-free root facade confirmed; root lockfile removed; application lockfile regenerated for scoped dependency changes |
| AR-103 | Root `.node-version` consumed by both CI jobs; Yarn version documented/pinned in CI; inert Husky lifecycle and dependency removed |
| AR-104 | Both obsolete Next.js workflows removed; executable setup/workflow paths reference the existing application only |
| AR-105 | Added serial non-watch `test:ci`; interactive `test` retained |
| AR-106 | Hierarchy assertions wait separately for return-context state and query completion; original ESLint rule retained |
| AR-107 | Playwright invoked directly; obsolete standalone mock-server entry point and PM2 startup removed; browser MSW retained |
| AR-108 | Removed mock-server-only HTTP middleware, CORS/types, Express, logging, PM2, and direct vite-node dependencies; removed obsolete env settings/examples and database-file ignore |
| AR-109 | Mock and Storybook projects use Desktop Chrome/bundled Chromium; CI installs Chromium with OS dependencies; live project unchanged |
| AR-110 | No branch/PR-target restriction; positive path filters include application, workflows, root setup/version, and contract snapshots |
| AR-111 | CI uses frozen installs, copies env examples, and runs explicit non-watch tests |
| AR-112 | CI artifacts use `apps/playwright-report/` and `apps/test-results/`; obsolete mock database artifact removed |
| AR-113 | Removed duplicate Actions/Docs registrations and logging addon; added direct Interactions dependency at 8.0.9 to match the installed Storybook core; retained Essentials, Links, Interactions, and accessibility support |
| AR-114 | Fresh clone with tracked implementation overlay, no copied node_modules or user env; frozen setup and required checks executed; browser results below |

Dependency inspection covered production source, stories, tests, generators, hidden
configuration, and scripts. Runtime MSW and other current dependencies remain.
`vite-node` remains transitively available to Vitest; removing its obsolete direct
server dependency does not remove Vitest's supported runtime. Historical evidence
and explicitly marked template examples are not rewritten as current setup.

The first workspace suite run produced 520 passes and one failure in the untouched
administration integration test: `queryByRole('combobox')` matched valid user-editor
controls once they rendered. The assertion now checks only the named Property
scope picker (`/Phạm vi khu trọ:/`), preserving the intended global-administration
scope contract without depending on editor loading timing. No runtime code changed
for this correction.

### 7.2 Clean-checkout method and results

Created a new clone of `41f435a` and overlaid the tracked implementation changes,
`.node-version`, and setup guidance. No application node_modules, `.env`, PM2 state,
or plan file was copied. Copied the tracked `.env.example` to the clone's `.env`.
The clone is `C:/Users/binh1/AppData/Local/Temp/bhms-ar1-Xbtvva`.
The clone command needed a process-scoped safe-directory exception for the source
repository's Windows owner; no global Git setting changed.

| Check | Result |
| --- | --- |
| Root `yarn setup` in clean clone | Passed; frozen installation, 243.28 s |
| Root `yarn check-types` in clean clone | Passed |
| Root `yarn lint` in clean clone | Passed |
| Root `yarn build` in clean clone | Passed; existing chunk warning remains |
| Root `yarn test:ci` in clean clone | 521 tests / 51 files passed, 203.97 s; this run began before the administration assertion correction |
| Final changed assertion suites in clean clone | 35 tests / 2 files passed after copying the final administration test; 30.38 s |
| Final workspace lint | Passed after the assertion correction |
| `yarn --cwd apps build-storybook` in clean clone | Passed |
| Mock browser suite in clean clone | 107 passed / 1 failed (108 total), 3.8 min; tooltip-focus failure detailed below |
| Storybook browser suite in clean clone | 13 tests passed, 31.4 s |
| Workflow YAML | Parsed locally; branch filters absent and contract/runtime settings asserted; GitHub execution not performed |

The frozen install preserved `apps/yarn.lock` SHA256
`A746160E28E15C4A5434AAC390C195277B89D0DD3D401BAF6901E52BF656F6F1`.
Both changed suites also passed in the workspace (35 tests). Root type/lint/build
and workspace Storybook build passed independently.

Browser runs use Chromium 147.0.7727.15. Existing development servers were left
running; mock validation used `PLAYWRIGHT_PORT=4181`, two workers, and the line
reporter. Storybook used `PLAYWRIGHT_STORYBOOK_PORT=6181` and one worker. The new
Storybook port override retains the default 6006 and fresh-server requirement.
No real backend credentials or live tests were used.

The official Playwright Windows downloader completed downloads but stalled during
archive extraction. Its stalled processes were stopped. The downloaded Chromium,
headless-shell, FFmpeg, and Winldd archives were CRC-checked with Python `zipfile`,
extracted to their expected Playwright cache directories, and given the installer
completion markers after successful extraction. The standard
`yarn --cwd apps playwright install chromium --with-deps` then completed successfully
(6.63 s); Chromium launch/version was independently verified. This local recovery
does not establish first-install behavior on a GitHub Linux runner.

Existing non-blocking warnings include React `act` notices, outdated Browserslist
data, Storybook's empty MDX glob/CJS API/font reference/telejson eval notices, and
large build chunks. Installation retains the pre-existing Testing Library peer
and workspace warnings. No unrelated dependency upgrade was introduced.

### 7.3 Unresolved mock-browser acceptance

The complete mock suite failed only the 375px Properties consistency check at
`e2e/properties-ui-consistency.spec.ts:62`: the detail link was focused, but its
keyboard tooltip did not become visible. The same unchanged file passed 5 of 6
runs when repeated twice across 375/768/1440px, reproducing the failure once.
Additional diagnostic test-only synchronization/order changes did not reliably
resolve it and were fully reverted; no assertion was removed, skipped, or relaxed.
Its cause is not established, and no pre-change Chromium baseline was captured.

AR1's explicit exit gates (setup, type, lint, serial unit/integration tests, build,
and Storybook configuration checks) pass. This broader mock-browser failure is
an unresolved AR6 acceptance item, not a green browser-suite claim. Investigate
pointer/keyboard tooltip state and scroll timing with a trace before changing
runtime behavior. Final release acceptance remains open.

### 7.4 Verification boundary

Local results cover setup, checks, browser MSW, and Storybook in a fresh source
checkout with installed dependencies. They do not certify GitHub execution,
backend integration, production deployment, or AR2–AR6. The AR0 production capture
remains historical evidence of its original source/build rather than a measurement
of this implementation.
