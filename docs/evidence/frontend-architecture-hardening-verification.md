# Frontend architecture hardening — verification record

- Execution date: 2026-10-12, Asia/Saigon (UTC+07:00).
- Plan: [Frontend architecture hardening](../implementation/plans/frontend-architecture-hardening-plan.md).
- Status: **AR0 complete**; AR1–AR6 have not started.
- Baseline HEAD: `5ed85ef3837de70c375a2128547c37e25562b235`.
- Raw production capture: [Asset inventory and route requests](frontend-architecture-hardening-baseline.json).

This record establishes the current baseline. It does not repair the known lint,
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

## 5. Package tracking, unresolved issues, and handoff

| Package | Current result | Outstanding boundary |
| --- | --- | --- |
| AR0 | **Done**: all five tasks completed with new baseline evidence | No AR0 blocker remains |
| AR1 | Not started | Known lint error; obsolete setup/CI/mock-server references; browser/runtime reproducibility |
| AR2 | Not started | Shared/feature ownership and collaboration enforcement |
| AR3 | Not started | Form/editor/controller extraction with unchanged behavior |
| AR4 | Not started | Fresh authority coordination and typed invalidation |
| AR5 | Not started | Mock artifact separation, initial dependencies, legacy adapters; recorded logo/favicon observations |
| AR6 | Not started | Final combined validation, adoption documentation, and applicable CI/browser/Storybook evidence |

AR0 completion does not imply green lint, repaired CI, release readiness, live
backend verification, or deployment. The next authorized implementation package
would be AR1; it has not been executed as part of this request.

## 6. Documentation verification

The plan, this record, the raw JSON, and the documentation index are checked for
local-link existence, unique task IDs, tracking consistency, JSON parsing, asset
hash/size consistency, balanced code fences, and whitespace. Only AR-001–AR-005
are marked complete. AR1–AR6 remain unchecked. Existing unrelated frontend and
sibling-repository edits are preserved.
