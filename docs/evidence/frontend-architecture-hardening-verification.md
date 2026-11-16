# Frontend architecture hardening — verification record

- Execution date: 2026-10-12, Asia/Saigon (UTC+07:00).
- Plan: [Frontend architecture hardening](../archive/plans/frontend-architecture-hardening-plan.md).
- Status: **AR0–AR6 local implementation complete**; actual GitHub CI gate pending.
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
- The accompanying [local Audit read contract](../../../BHMS_Backend/docs/integration/audit/audit-read-api-contract.md) describes cursor pagination and current `audit.read` scope. Its [evidence document](../../../BHMS_Backend/docs/evidence/audit/audit-read-api-evidence.md) reports backend checks; those checks were not rerun or independently certified by AR0.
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

## 8. AR2 — Module ownership and enforcement

- Date: 2026-10-12, Asia/Saigon.
- Starting HEAD: `e5fc573` (`chore(project): rename frontend package`).
- Delivery status: AR-201–AR-211 complete; implementation remains uncommitted.
- The prior naming changes were committed separately. The local hardening plan
  and its index entry remain excluded from commits as requested.
- Adoption guide: [Module boundaries](../architecture/module-boundaries.md).
- Static graph: [AR2 dependency evidence](frontend-architecture-hardening-ar2-dependencies.json).

### 8.1 Ownership changes

| Tasks | Change | Preserved behavior |
| --- | --- | --- |
| AR-201 | `QueryState` now lives in `components/states/query-state.tsx`; Access definition removed and all consumers updated | Pending, API error, notification-only retry, and retry callback behavior |
| AR-202 | AppShell, SidebarNav, MobileNav, SidebarBrand, connected tests, and shell story moved to `app/shell`; removed connected shared-layout re-exports | Navigation labels, scope, logout, mobile close/focus, collapsed rail; two PageContainer tests remain shared |
| AR-203 | Removed unused dashboard alias and app-catalog dependency from `config/paths` | Root/login URLs; route/page catalog ownership and registrations |
| AR-204 | Added `properties/access-reads.ts`; Access reads through this interface | Existing discovery, detail, and authoritative access reads; no Property command exposure |
| AR-205 | Added `access/onboarding.ts` for role reads, existing pickers, and capability metadata | Onboarding eligibility, permissions, validations, and released request payloads |
| AR-206 | Added `usersApi.list`; global directory no longer imports Access API | Same `/api/v1/users` GET, search/page/pageSize, abort signal, response schema, and query key |
| AR-207 | Moved the unified detail composer to `app/users/user-workspace.tsx`; Users route imports it directly | Both mounted drafts, inactive-panel inertness, tab URL/history, sibling busy locks, shared target revision, and explicit reload coordination |
| AR-208 | Existing Access routes and delegated editor implementations retained | Global legacy entry/return context, standalone Access editing, and Property delegation |
| AR-209 | Closed-by-default feature-pair zones, full shared-folder restrictions, transport/query presentation restrictions, test-helper bypass restriction | Application composition and explicit tests/stories/MSW composition remain allowed; cycle checking retained |
| AR-210 | Added separate Node boundary checks and CI step | Alias/relative import enforcement, re-exports, literal dynamic imports, permitted collaboration directions, and test composition |
| AR-211 | Rechecked production static runtime dependency graph | No cycles, no Properties→Access imports, no shared→app/feature imports |

The shell story is now `application-shell--contextual-shell`; its browser test was
updated to the new ID. Shared `layouts-page-frame--standard-page-frame` remains.
The Vite-only page-system host and current UI surface inventory now use app-owned
shell/workspace paths. Historical source-path evidence is preserved.

No API route, request shape, business authorization policy, account mutation,
authority/cache coordination, or form behavior was redesigned. AR3–AR6 remain
outside this implementation. The workflow display label is also aligned with
BHMS Frontend while adding the boundary-check step.

### 8.2 Dependency and enforcement results

The AST scan covers **181 production TS/TSX files** and **575 static runtime import
or re-export edges**. It excludes tests, stories, testing hosts/fixtures, declaration
files, package imports, dynamic imports, and 50 type-only declarations. The scan
normalizes resolved Windows paths before comparing nodes.

- Runtime cycles: **0** within that static graph.
- Properties→Access edges: **0**.
- Shared components/config/hooks/lib/utils→app/features edges: **0**.
- Cross-feature edges: **3**, all approved: Access editor authority and Property
  picker→Property read surface; Users creation→Access onboarding surface.

ESLint zones resolve actual files, including `.ts` transport/query targets. Future
feature directories receive closed cross-feature rules automatically. Test/story
and `src/testing` importer exemptions are explicit. Production features/shared
folders cannot route imports through `src/testing` to bypass ownership.
The Node checks verify **33 cases**, including allowed application composition,
same-feature imports, two collaboration interfaces, denied alias/relative imports,
re-exports, and literal dynamic imports.

### 8.3 Validation results

| Check | Result |
| --- | --- |
| `yarn check-types` | Passed after updating the page-system host's moved shell import |
| `yarn lint` | Passed with final zones; 37.11 s |
| `yarn --cwd apps check-boundaries` | 33 checks passed; Node test runner, 4.08 s |
| `yarn test:ci` | 523 tests / 52 files passed; 172.30 s |
| `yarn build` | Passed; Vite build 11.67 s |
| `yarn --cwd apps build-storybook` | Passed; Vite preview build 20.33 s |
| Storybook browser checks | 13 passed, 28.2 s, after updating the moved shell story URL |
| Full mock browser run | 105 passed / 3 failed of 108, 5.0 min; two workers |
| Isolated mock failures recheck | All 3 passed, 20.3 s; one worker; no assertion or runtime changes |
| Static dependency graph | Passed within the scope above; JSON evidence linked |
| GitHub CI / live backend / deployment | Not run |

The first unit run passed all 523 application tests but Vitest also collected the
separate Node boundary file and reported an empty Vitest suite. Renaming that
file to `architecture-boundaries.check.cjs` separated the runners; the full final
unit run is green. The first Storybook browser run used the obsolete shell story
ID (12/13); updating that reference produced the final 13/13 pass.

The full mock run timed out at 30 seconds in three unchanged cases: the 768px
application shell, the 768px Property workflow, and 1440px root/404 surfaces.
Screenshot steps timed out; the shell test's cleanup also saw an empty request
list. All three passed when rerun via `--last-failed --workers=1`. The root cause
is not established. These results do not constitute a single clean 108/108 run.
The AR1 tooltip failure did not recur in this full run; that alone does not prove
its intermittent behavior resolved for final AR6 acceptance.

Browser runs used bundled Chromium, `PLAYWRIGHT_PORT=4182`, and
`PLAYWRIGHT_STORYBOOK_PORT=6182`; existing user development servers were preserved.
Browser MSW provides mock business responses. No real credentials or backend
acceptance were used. Known React act, Browserslist, Storybook, and chunk-size
warnings remain recorded separately from failures.

### 8.4 Handoff

AR2's ownership and enforcement exit is satisfied. The next implementation package
is AR3; it has not started. Final acceptance must still reconcile intermittent
mock-browser failures, execute applicable CI/live checks, and complete AR3–AR6.
Source paths, changed-document links, plan task counts, YAML/JSON parsing, and
whitespace are verified before delivery. This source refactor is not a new
production bundle/request benchmark.


## 9. AR3 — Form and editor mechanics

### 9.1 Scope and ownership

Implementation started from `427913d` (`refactor(architecture): enforce module ownership`),
which commits AR2. The local hardening plan and its documentation index entry remain
excluded from commits. No API contracts, business rules, dependencies, routes,
query-key shapes, or authority/invalidation policies are changed by this package.

| Tasks | Implementation and retained behavior |
| --- | --- |
| AR-301 | `properties/hooks/use-property-command.ts` owns the former Property-form command hook. Fresh checks, feedback ownership, errors, write locking, and post-save recovery are retained. |
| AR-302 | `properties/hooks/use-hierarchy-filters.ts` and `components/hierarchy-filters.tsx` separate URL mechanics from presentation. The existing debounce/IME/reset tests remain; Back/Forward cancellation is additionally covered. Invalid URLs still disable reads. |
| AR-303–305 | `useHierarchyDraft` owns accepted snapshots, draft projection, lifecycle input/reset, and committed-creation state. Building and Floor use it while retaining explicit schema/parent/activity/version checks and existing hierarchy dialog/recovery components. Floor order conversion stays in Floor. |
| AR-306–307 | Shared `InputField` supplies unique IDs, label/error/description wiring and a forwarded input ref. Properties, Users, and the RHF role-name field use it. Shared `normalizeFieldPath` supports controlled and RHF server-error adapters; existing first-invalid focus and feature-local wording remain. |
| AR-308 | Access `lib/permission-groups.ts` owns common grouping and labels. Picker and role matrix remain distinct; inherited/overlapping grants, ceilings, locked keys, and unknown permissions retain their existing policy. |
| AR-309 | `useRoleEditor` and `useUserAccessEditor` own form/controller behavior; `role-permission-matrix` and `assignment-editor` own coherent feature presentation. AST printer comparison confirms each extracted controller's statements before its returned view model equal the original controller statements. |
| AR-310 | Users `user-create-steps` and `onboarding-assignment` render steps and initial assignments. Parent coordination still owns one atomic create request, secret clearing, duplicate lookup, and uncertain-outcome recovery. |
| AR-311 | Existing hierarchy, Access, and Users workflow tests cover the extracted behavior. New tests cover unique field IDs/enabled-editor focus, inline RHF validation with zero writes/notifications, server path normalization, permission fallback ordering/labels, and Back/Forward filter synchronization. |

Background reads do not adopt hierarchy drafts; explicit reload and committed
writes do. Account/access saves remain independent, with sibling busy/revision
coordination unchanged. No generic CRUD or shared domain-policy engine was added.

### 9.2 Validation

Focused workflow validation passed **79 tests in six files**, duration **113.74 s**
(Yarn **119.67 s**). This initial run preceded the added permission-group and
Back/Forward cases and the role-name migration to the shared field; the final
full suite below validates the completed result.

| Check | Result |
| --- | --- |
| `yarn check-types` | Passed, 12.80 s; the production build also reruns TypeScript. |
| `yarn lint` | Passed, 65.89 s after formatting the unused-import cleanup. |
| `yarn --cwd apps check-boundaries` | 33 passed; 9.96 s Node / 10.33 s Yarn. |
| `yarn test:ci` | 528 tests in 54 files passed; Vitest 221.58 s / Yarn 227.09 s. |
| `yarn build` | Passed; Vite 17.88 s / Yarn 39.99 s. |
| `yarn --cwd apps build-storybook` | Passed; Vite 25.66 s / Yarn 89.49 s. |
| Affected Chromium mock journeys | Initial: 66/67 passed, 5.1 min. After test synchronization fix: repeated case 3/3; complete workspace 13/13, 40.5 s / Yarn 41.45 s. Other 54 affected cases passed initially. |
| Storybook Chromium acceptance | 13 passed; Playwright 28.4 s / Yarn 29.73 s. |

The first intermediate type check caught a missing Building projection during
extraction; it was restored before the passing gate. The intermediate lint check
caught unused bindings and formatting; those were repaired without disabling rules.

Known React `act` warnings remain in the existing obsolete-Property-selection
and administration route-guard tests. The new pure field/group tests do not use
application providers. Existing Browserslist, Storybook, chunk-size, and runner
color warnings are recorded as warnings rather than test failures. Production
still emits browser MSW and a large entry chunk; production artifact cleanup is
reserved for the next loading package, not certified by this refactor.

Browser evidence uses bundled Chromium and MSW synthetic responses. No real backend,
credentials, hosted deployment, or GitHub CI execution is included.


Runtime for these checks: Node **24.16.0**, Yarn **1.22.22**, Windows PowerShell.
Mock application browsers use `PLAYWRIGHT_PORT=4183`, one worker, and these eight
spec files: `access-d3`, `access-integration`, `access-patterns`,
`compact-property-modals`, `hierarchy-workflows`, `property-workflows`,
`users-workflows`, and `users-workspace`. Storybook uses
`PLAYWRIGHT_STORYBOOK_PORT=6183` and
`yarn --cwd apps playwright test --config playwright.storybook.config.ts --reporter=line`.
The complete application mock suite was not rerun for this package; this is
acceptance for the affected 67 cases. Prior AR1/AR2 intermittent failures outside
this scope remain historical final-acceptance considerations.


### 9.3 Browser synchronization finding

The initial 67-case run passed 66 and failed the first workspace draft-preservation
case. Its error context retained the checked Owner draft and stale-revision warning,
but an Access confirmation dialog was open. The test programmatically submitted
an inactive form immediately after clicking the URL-backed account tab, before
that navigation's controlled active state settled. The same case failed all three
isolated repetitions with the original helper.

The workspace `tab` helper now waits for the clicked trigger's
`aria-selected="true"` before the next operation. No runtime behavior, timeout,
write-count assertion, draft assertion, or recovery assertion was changed. Three
isolated repetitions then passed (13.7 s Playwright / 14.71 s Yarn). The final
whole-workspace run passed all 13 cases (40.5 s Playwright / 41.45 s Yarn). This avoids treating a retry
as a fix without identifying and correcting the synchronization condition.


### 9.4 Closure and handoff

AR-301–311 are complete. All 67 affected application cases have passing evidence
across the initial run's other 54 cases and the synchronized 13-case workspace
run. This is not a claim of one clean final 67-case run. Storybook passed 13/13;
types, lint, production/Storybook builds, 528 unit/integration tests, and 33
boundary checks passed. The changed browser file additionally passes ESLint
and Prettier checks. Changed-document links, task IDs, extraction ownership,
controller statement comparison, and `git diff --check` passed.

AR3 source and evidence remain uncommitted. The local plan and its index entry
remain excluded from commits. Existing development servers and unrelated files
were preserved. AR4 (authority and cache coordination) is next; it has not started.
GitHub/live/hosting acceptance remains outside this execution.

## 10. AR4 — Authority and cache coordination

AR-401–411 are implemented. Shared query factories preserve tuple ordering;
named refresh policies isolate actors, revisions, and hierarchy parents. Ordinary
profile/hierarchy changes use targeted refresh; Access, onboarding, and account
lifecycle changes retain conservative actor-wide refresh. Property authority now
returns one fresh actor/access pair and rejects obsolete scope, actor, and revision
results. Existing global/scoped capabilities and committed-write recovery remain.
Session cache cleanup compares opaque revisions directly rather than splitting them.

| Check | Result |
| --- | --- |
| Serial Vitest | 534/534 tests, 55/55 files; 180.07 s / 181.31 s Yarn |
| Types / ESLint / architecture boundaries | Passed; lint 45.00 s; 33/33 boundary checks |
| Production build | Passed; Vite 9.73 s / Yarn 22.45 s |
| Initial affected Chromium run | 17/18 passed; one filter-navigation synchronization failure |
| Final hierarchy Chromium run | 5/5 passed; 39.1 s / 40.23 s Yarn |
| Account/access workspace | 13/13 passed in the initial affected run |
| Diff check | Passed |

New tests prove a stable scoped authorization uses one explicit actor read;
invalid/no-op forms use none. They reject a pending Property switch and mismatched
access revision, verify actor/parent isolation, and remove old opaque revisions.
TanStack cancellation is a rejected authority result even when its cancellation
object does not inherit from Error; the scope-race assertion checks rejection.

The 1440px browser failure occurred after clearing a debounced Floor filter:
a delayed URL navigation opened the discard overlay over a newly dirty lifecycle
dialog. The test now waits for the filter query parameter to disappear before
opening the dialog. All five hierarchy cases then passed without relaxed assertions.
Existing RouterProvider/SessionProvider act warnings, Browserslist data, and bundle
warnings remain; no new authority-test act warning was observed. GitHub CI, live
backend acceptance, and hosted deployment were not executed. The local plan and
its README index entry remain excluded from commits. AR3 was committed as 4115498.

## 11. AR5 — Production loading and legacy retirement

AR-501–510 are implemented. Both startup and the login demo hint use compile-time
DEV guards. A build plugin removes only the production output's mock worker file;
the development public asset remains. `yarn --cwd apps check-production` checks
output names and development-only markers; CI invokes it after building.
The authenticated root uses React Router lazy loading with a static recovery
boundary. The password form imports only on opening; its loading dialog can close
and restore account-menu focus. Failed imports offer an explicit page reload
through the unsaved-draft guard, because browsers can cache rejected imports.

PageContainer, Breadcrumb4, SectionCard, and unused query helper types are removed.
Their last tests/stories use PageShell; story IDs remain stable. The final ESLint
rule has no migration exceptions. Source/test/story/generator searches found no
remaining supported consumers. Active UI guidance describes the supported APIs;
dated evidence and historical plans retain their original references.

### 11.1 Verification

| Check | Result |
| --- | --- |
| Stable serial Vitest | 537/537 tests, 56/56 files; 161.22 s / 162.14 s Yarn |
| Types / lint / boundaries | Passed; lint 31.96 s; 33/33 boundaries |
| Production build with VITE_APP_ENABLE_API_MOCKING=true | Passed; Vite 9.64 s / Yarn 20.82 s |
| Production artifact check | Passed; 28 files; no mock worker, browser handlers, fixture actors, or demo credentials |
| Development mock browser checks | 19/19 shell/account cases; 103.70 s Yarn |
| Storybook build and Chromium | Build passed, 34.69 s Yarn; 13/13 cases, 33.08 s Yarn |
| Production browser probes | All three routes HTTP 200, no page errors; deferred password chunk, loading cancellation/focus, real form reopening, failed import reload, shell failure recovery passed |
| Diff check | Passed |

Three loader tests cover reload recovery, dirty-workspace discard confirmation,
and dismissal with a late download. PageShell tests retain the accessible home
link name and now require a semantic h1. Intermediate failures from migrating that
expectation and changing tests during an earlier run were resolved; the stable
537-test run above is the package gate. Existing four act warnings remain in
older RouterProvider/SessionProvider tests; none came from the new loader tests.

### 11.2 Comparable production capture

[Exact assets, hashes, and route waterfalls](frontend-architecture-hardening-production.json)
use the AR0 capture method: fresh Edge contexts, 1440×900, service workers blocked,
HTTP cache disabled by routing, synthetic Owner plus empty directories, and the
external Inter stylesheet deliberately blocked. No real backend, credentials,
or API writes were used. These are byte totals, not a latency benchmark.

| Initial route | AR0 JS bytes / gzip | AR5 JS bytes / gzip | JS request count AR0 → AR5 |
| --- | --- | --- | --- |
| Login | 685529 / 219651 | 485676 / 159292 | 4 → 7 |
| Shell | 665412 / 210981 | 661838 / 215474 | 2 → 11 |
| Users | 799436 / 257716 | 800962 / 264301 | 7 → 17 |

The largest chunk falls from 645101/204107 bytes to **403352/128787** bytes
(minified/gzip). Login totals fall 29.15% raw and 27.48% gzip. Shell raw bytes fall
0.54%, while gzip rises 2.13%; Users rises 0.19% raw and 2.56% gzip. Splitting adds
requests and compression overhead; this does not prove an authenticated-page
latency improvement. No arbitrary vendor grouping or warning threshold change was
used. The application no longer emits a 500 kB chunk warning; Storybook's separate
chunk warning and outdated Browserslist warning remain explicit.

AR4 is committed as bdf1a4a. AR5 is ready to commit. GitHub CI/live/hosting remain
unexecuted; AR6 owns final documentation and full local browser acceptance.

## 12. AR6 — Adoption guidance and final acceptance

Architecture overview, project structure, API/state ownership, testing/deployment,
and application README now describe the current BHMS implementation. Module-boundary
guidance includes an implementation checklist covering contracts, catalogs, scoped
keys, fresh authority, drafts/feedback, accessibility, acceptance, and evidence.
Deployment guidance covers build-time public API configuration, root SPA fallback,
HTTPS/CORS, immutable hashed assets, revalidated HTML, and release checks. It does
not certify a hosted deployment. Historical evidence remains historical.

### 12.1 Acceptance repairs

The initial full single-worker Chromium run passed 107/108 and reproduced the known
375px keyboard-tooltip failure. The original case passed three isolated repeats,
confirming intermittent behavior rather than establishing a fix. Test-only
hover-dismissal synchronization did not fix it: pointer departure alone retained
the tooltip, and explicit Escape synchronization still failed two of nine repeats.
An intermediate two-worker full run passed 105/108 with the tooltip failure plus
page-load/focus timeouts; it is not the final acceptance run.

Radix closes tooltip content on ancestor scroll, including scrolling caused by
keyboard focus. HierarchyDetailLink now owns its open state and retains the tooltip
while keyboard focus remains, closing on Escape, blur, or activation. Pointer hover
retains its existing behavior. All nine repeated viewport cases then passed
(58.6 s Playwright / 60.59 s Yarn). The browser test keeps its original hover,
keyboard-focus, underline, and visible-tooltip assertions and additionally verifies
Escape dismissal without losing focus. This is a runtime interaction repair, not
an assertion relaxation. The UI/UX skill's keyboard/focus priorities were applied;
existing tokens, accessible names, and 44px targets remain.

The initial selector-based input-modality check exposed two unhandled jsdom errors
because that selector engine lacks :focus-visible. Explicit pointer/keyboard tracking
replaces the unsupported selector; the final serial run below must have zero errors.

A later single-worker run exposed screenshot timeouts while Playwright waited
for the remote rsms.me font provider; it was interrupted after identifying that
external dependency. Non-live application specs now share e2e/mock-test.ts, which
blocks that font origin. The closure run below uses fallback fonts and does not
certify production font loading. Test assertions and timeouts were retained.

The first closure browser run passed 106/108. Its remaining failures were test
observation errors: Playwright did not consistently emit the paused service-worker
request event, and a delayed login request entered an account-mutation assertion.
The password test now counts actual entries into the paused MSW handler; the
account test observes writes to the target account. All original pending, dismissal,
secret-clearing, revision, and focus assertions remain. Six focused repetitions
passed (14.9 s Playwright / 15.77 s Yarn) before the final full run.

The next full run passed 107/108; the mobile breadcrumb test sent Escape
before the pointer-opened menu had focus. Waiting for the Radix menu container
to be focused preserves the original dismissal/trigger-focus checks. An initial
first-item-focus wait was incorrect for pointer opening and was discarded. All
nine viewport repetitions then passed (34.2 s Playwright / 35.17 s Yarn).

Pure DataTable and AppStartup tests now use the bare view renderer, removing
unnecessary session startup and its intermittent act warnings.

The final production search also found the shell Demo badge still depended only
on parsed environment state. It now uses the compile-time DEV guard, and the
artifact checker rejects its development-only marker. Production was rebuilt
with VITE_APP_ENABLE_API_MOCKING=true to verify the combined isolation.

### 12.2 Final gate record

Runtime: Node 24.16.0, Yarn Classic 1.22.22, Vite 5.2.11, Windows PowerShell.
Application and Storybook use the configured bundled Chromium projects, unused
ports 4193/6190; application uses two workers and Storybook one. Ordinary local .env configuration was used;
the production isolation build overrides only VITE_APP_ENABLE_API_MOCKING=true.

| Command (repository root unless specified) | Result |
| --- | --- |
| yarn --cwd apps check-types | Passed; 10.29 s |
| yarn --cwd apps lint | Passed; 42.16 s |
| yarn --cwd apps check-boundaries | 33/33 passed; 5.09 s |
| yarn --cwd apps test:ci | 537/537 tests; 56/56 files; 232.68 s Vitest / 233.67 s Yarn |
| yarn --cwd apps build (mocking flag true) | Passed; Vite 8.63 s / Yarn 20.27 s |
| yarn --cwd apps check-production | Passed; 28 files; 0.36 s |
| yarn --cwd apps test-e2e --workers=2 --reporter=line | 108/108 passed; 3.4 min Playwright / 203.58 s Yarn; no retries or skips |
| yarn --cwd apps build-storybook | Passed; Vite 26.27 s / Yarn 40.97 s |
| yarn --cwd apps playwright test --config playwright.storybook.config.ts --reporter=line | 13/13 passed; 29.1 s Playwright / 30.79 s Yarn |
| Changed browser ESLint / artifact script formatting | Passed; existing conditional-test warnings only |
| Markdown links, 70 unique task IDs, removal/import searches, git diff --check | Passed; 151 local links; 70 unique task IDs; no retired API consumers; clean whitespace check |

### 12.3 Remaining gates and warnings

The final unit run retains one RouterProvider and three SessionProvider act
warnings in existing workflow tests, recorded separately from new tests; no new loader/authority act warnings were observed. Outdated Browserslist
data and Storybook's large-chunk warning remain. The production application has no
500 kB warning. Windows/runner color-environment warnings are non-failing.

GitHub CI was not triggered: this request authorized local implementation and
commits, not a push. AT-02's actual execution gate is therefore pending. The overall
plan remains In progress even after local implementation/acceptance is complete.
Live backend acceptance belongs to the integration plans and requires dedicated
credentials/dataset; hosted deployment also remains unperformed. Neither is implied
by mock browsers, intercepted production captures, or this deployment guide.

AR3/AR4/AR5 are committed as 4115498/bdf1a4a/8c7a6ca. This section accompanies the separate AR6 implementation,
guidance, and evidence commit. The plan and its sole README index entry
remain local and excluded from all commits. Existing development servers and
unrelated working-tree content were preserved.
