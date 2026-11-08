# BHMS — Independent Architecture & Clean Code Review

Review date: 2026-10-31. Scope: frontend Room/Property integration and subsequent workspace refinements. This is a review and remediation proposal; no implementation changes were made.

## 1. Executive Assessment

**Assessment: the implementation broadly fits the repository architecture. Retain its feature ownership and shared infrastructure; address the bounded findings below rather than redesigning the workspaces. Release readiness remains conditional.**

The feature keeps business validation and API adapters in Properties, uses the existing session/Property authority boundary, separates URL intent from authorization, and reuses shared query identities, notifications, forms and UI primitives. Separate normal-query and infinite-query keys avoid incompatible cache shapes. The custom command coordinator is an existing repository convention; using it instead of introducing `useMutation` everywhere is reasonable.

Four confirmed findings were identified: two Medium behavioral defects, one Low semantic no-op defect, and one Low lint failure. No Critical or High runtime defect, successful authorization bypass, or automatic duplicate POST was demonstrated. This is bounded evidence, not a security certification. Separate architecture concerns and deployment evidence gaps appear in section 3.

### Scope and evidence

| Item | Reviewed state |
|---|---|
| Repository | `D:/Work/Personal_Projects/BHMS/BHMS_Frontend` |
| Branch / HEAD | `main` / `18a49bab47bfa5a25908b90082a491f7959c17cb` |
| Baseline | `59b031949b7529350a1d9cb1a22e7ef99f08abb5`, immediate parent of the Room integration commit |
| Committed slice | Baseline → HEAD: 58 files; 24 added, 34 modified |
| Local slice | HEAD → workspace: 58 tracked modifications; 52 untracked implementation/support files; no staged changes |
| Deduplicated implementation/support scope | 129 paths, including 35 test files; the inventory and this review are excluded |
| Inventory binding | `BHMS_CODE_CHANGE_INVENTORY.md`, SHA-256 `139fe97b35b4b7bcfc0f6415dde895c2838f2fee472876f07fc16de665fba12d` |
| Drift check | All 129 implementation/support file hashes matched the inventory at review time |
| Backend | Targeted read-only contract, pagination, update and migration inspection in the separate `BHMS_Backend` checkout; not a full Backend review |

The inventory was used as a map, not as proof of defects. The review compared baseline/HEAD/current source, followed production consumers, inspected relevant tests and repository architecture guidance, and ran the checks recorded in section 6. Existing plans and historical pass reports were not treated as current runtime evidence. Untracked source was included, especially the Structure workspace, selectors, restoration hooks and browser tests.

Classification used throughout:

- **Confirmed Defect:** an executable check or deterministic source path establishes incorrect behavior or a failing repository gate.
- **Architecture Concern:** an observed coupling or design boundary merits a specific decision; no runtime defect is asserted without evidence.
- **Optional Improvement:** a narrow maintainability benefit that can be deferred.
- **No Change Needed:** the reviewed design has a concrete justification and should be preserved, subject to ordinary verification.

## 2. Confirmed Findings

### D01 — Medium — A committed Room write can leave mounted lists uninvalidated when its detail reload fails

**Classification:** Confirmed Defect. Present in the committed Room integration and retained in the current recovery implementation; not attributed solely to the latest UI refinement.

**Evidence:** `apps/src/features/properties/hooks/use-room-form.ts:289–317`. After a successful mutation, `setCommitted(true)` and `setSavedId(result.id)` run. `synchronize()` then reads Room Detail. Its failure branch invalidates only `hierarchyKeys.room(...)`, emits a warning and returns before `command.finish()`. The Room lists, Structure infinite queries and Audit event reads are not invalidated by that branch. Their shared refresh policy exists in `apps/src/lib/query-keys.ts:418–447`; Audit invalidation occurs only after the successful detail-read branch at `use-room-form.ts:318–325`.

**Reproduction path:** keep an All Rooms or Structure list mounted; successfully create/edit/change lifecycle; make the immediate Room Detail GET fail; dismiss the now-idle editor. `leave()` permits dismissal once `busy` clears (`use-room-form.ts:154–159`). The saved state is real, but the mounted list retains its old data without a mutation-triggered refresh. `queryConfig` disables focus refetch (`apps/src/lib/react-query.ts:26–32`), and merely becoming stale does not itself refresh a mounted query.

An isolated, in-memory evaluation of the actual hook with synthetic dependencies produced:

```text
POST-committed → GET-detail-failed → invalidate-detail → warning
```

There was no `finish` or list/Audit invalidation call. This probe establishes the failure-branch control flow; it is not browser or live-server acceptance.

**Impact:** stale room membership, status and result counts after a known successful write; an Audit list may also remain stale. Explicit recovery can repair the state, but dismissal does not guarantee it. The existing warning and prevention of replay are correct and must remain.

**Remediation:** make affected-cache invalidation independent of detail-read success. Keep authoritative detail adoption and completion callbacks conditional on successful verification. Coordinate refresh ownership and feedback so one committed operation does not emit duplicate success/warning notifications. Do not blindly move `command.finish()` to the top: that currently combines invalidation, actor revalidation and feedback.

**Required regression:** POST succeeds, detail GET fails, cached normal and Structure lists become invalid/refetch according to the chosen policy; closing the editor does not leave them treated as current. Repeat for update/lifecycle and Audit. Recovery still performs no second write.

### D02 — Medium — Location pagination keeps offering later pages after an empty page

**Classification:** Confirmed Defect under an accepted empty-page response; no automatic request loop is claimed.

**Evidence:** `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:42–46` calculates the next page solely from the sum of returned item counts versus `last.totalCount`, then returns `pages.length + 1`. It never stops when `last.items` is empty. `use-room-locations.ts:68–79` exposes this as `hasMore`/Load More. The neutral page schema accepts empty items with a nonzero total (`apps/src/lib/api-contracts.ts:14–21`). Structure pagination already has an empty-page stop (`use-structure-pages.ts:45–50`).

**Deterministic source probe:** captured the actual `useInfiniteQuery` options supplied by this hook, then invoked its callback with a first page containing 50 items and subsequent empty pages reporting total 100:

```text
pages [50 items, empty]        → next page 3
pages [50 items, empty, empty] → next page 4
```

The separate Backend pagination implementation counts and reads items in separate statements (`../BHMS_Backend/src/Application/Common/Pagination/PaginationExtensions.cs:64–67`). Without asserting any deployed isolation level, this confirms the client cannot infer atomic count/item consistency from that helper. A stale count or changing dataset can expose this path.

**Impact:** users can repeatedly request empty later Building/Floor pages and the selector never reaches an exhausted state. This affects remote location selectors; it does not mean all Room pagination is broken.

**Remediation:** stop forward paging on an empty page and retain already loaded choices. Preserve server-side filtering, page size 50, retry semantics, selected-detail pinning and cancellation. Prefer a typed page envelope over reconstructing pagination from display deduplication. No generic pagination framework is needed.

**Required regression:** full first page followed by an empty page with an unchanged total exhausts the selector; overlapping pages remain deduplicated; a failed page retries the same page; changing remote search starts at page 1.

### D03 — Low — Room edit dirty detection can submit a semantically unchanged payload

**Classification:** Confirmed Defect. Introduced within the committed Room integration; retained locally.

**Evidence:** `apps/src/features/properties/hooks/use-room-form.ts:108–112` normalizes only code and type label in its semantic projection. Rent, area and capacity remain raw strings. Submission trims these numeric inputs at `use-room-form.ts:179–183`, and `roomUpdateSchema` parses capacity to a number (`apps/src/features/properties/api/room-contracts.ts:61`). `useFormChanges` deliberately delegates domain equivalence to the feature (`apps/src/lib/form-changes.ts:16–17,64`). Floor form already normalizes its display-order projection (`use-floor-form.ts:77–90`).

**Reproduction:** edit an existing Room with rent `100`, change it to `100 ` and save. Dirty detection reports a change, while both values produce the same parsed update payload. An in-memory probe using the actual projection AST and actual Room update schema returned:

```json
{"projectEqual":false,"payloadEqual":true}
```

Capacity `2` versus `02` is another domain-equivalent representation accepted by the current integer parser. The Room submit guard therefore permits authority reads and an update despite no meaningful data change. The Backend update handler stages a success Audit event after applying the request (`../BHMS_Backend/src/Application/Properties/Rooms/Commands/UpdateRoom/UpdateRoomCommandHandler.cs:69–97`); an actual live Audit event/version change was not tested here.

**Impact:** unnecessary requests and misleading dirty/confirmation behavior; potentially redundant audit activity. No numeric precision loss was found in this path.

**Remediation:** align the feature's dirty projection with valid submission semantics. Trim rent without converting Int64 to `Number`; normalize valid capacity values and decimal equivalence deliberately. Preserve raw invalid text so invalid input remains dirty and can show validation errors. Do not weaken shared `semanticSnapshot` or normalize every form globally.

**Required regression:** whitespace-only numeric edits and accepted equivalent capacity/area representations produce zero authority/write requests; a real numeric change submits once; malformed values remain editable and invalid; full-range Int64 stays exact.

### D04 — Low — The current lint gate fails on an untracked E2E file

**Classification:** Confirmed Defect in repository validation, not a runtime UI defect.

**Evidence:** fresh `yarn lint` failed with `prettier/prettier` at `apps/e2e/room-workspace.spec.ts:136`, reporting an extra trailing line break. Tooling lint reported **1 error and 98 warnings**. A separate `yarn lint:app` completed with **0 errors and 1 warning**, the latter at `room-form.tsx:37` concerning the effect dependency on `props`.

**Impact:** the maintained lint command cannot pass for this change set. Previous evidence documents reporting successful lint do not describe the current state.

**Remediation:** remove only the extra final blank line in that test, then rerun lint. Do not run broad automatic formatting or silence the rule. The existing warning backlog is not automatically a release-blocking refactor list.

## 3. Architecture & Clean Code Assessment

### Shared infrastructure and compatibility

| Area / source | Assessment | Reasoning and compatibility boundary |
|---|---|---|
| HTTP `apps/src/lib/api-client.ts:22–45` | **No Change Needed** | Lossless parsing is opt-in. Room adapters opt in; ordinary consumers keep Axios's default parser. The shared location is appropriate because it is transport behavior, while Room schemas restore domain types. Existing correlation/session/error/cancellation paths are retained. Exact rent and authentication retry tests exercise this extension. No evidence supports replacing it with a second Room HTTP client or lossy numeric conversion. |
| Room schemas/adapters `api/room-contracts.ts`, `api/room-queries.ts` | **No Change Needed**, subject to release contract gate C01 | Path/response identity checks, nil-ID rejection, paired locations, optional write defaults, enriched reads and signal propagation are explicit. Fail-closed parsing is reasonable. Do not restore Building-only compatibility without a product/backend contract decision. |
| `lib/query-keys.ts:21–103,241–447`; `lib/room-query-filters.ts` | **No Change Needed** | Actor, opaque access revision, Property, resource and input are included. Normal pages, Structure infinite pages and location pages have distinct shapes/identities. False independent filtering is normalized on wire and key construction. Resource recognition is intentionally shared so cancellation and refresh reach new families. Property-wide Room invalidation after hierarchy changes is conservative but justified by scope lists/counts/location labels. |
| `DataTable.tableClassName`, `PageShell.headingAccessory`, `FormActionBar.secondarySubmit` | **No Change Needed** | Optional presentation/composition additions, with defaults preserving existing callers. Secondary submit retains the same disabled/busy reason. No business rule moved into a shared primitive. Sources: `components/data-display/data-table.tsx:49`, `layouts/page-shell.tsx:18`, `layouts/form-action-bar.tsx:29,95–108`. |
| `FormDialog.onEscapeKeyDown`, `SheetContent.closeDisabled` | **No Change Needed** | Optional capabilities for nested picker routing and busy close protection. FormDialog still applies its own busy veto after the consumer callback. Sheet close defaults remain enabled. Escape/portal behavior still needs browser coverage; source API compatibility does not prove all focus behavior. |
| Shared SearchableSelect remote mode | **No Change Needed** for the extension; bounded follow-up C03 | Remote mode is optional; local filtering remains for Access/Users. Selection, error-space default and disabled handling are retained. A separate remote picker would duplicate keyboard/ARIA/overlay mechanics. Installed dependency behavior and browser-level interactions require explicit coverage rather than inference from prop types. |
| `config/audit-entry.ts`, `audit-navigation.ts`, neutral `lib/property-workspace-search.ts` | **No Change Needed** | Audit return validation needs the expanded Property workspace vocabulary. Keeping neutral schema/keys in `lib` avoids forbidden shared→feature imports. Origin, path/scope, duplicate query and nested-return restrictions remain. Source tests cover the expanded return forms. No open redirect was demonstrated. |

The Node boundary checks exercise the boundary rule definitions; application lint additionally checks current production imports. These checks do not prove runtime authority or contract compatibility.

### Component and hook boundaries

- **Keep the current feature decomposition.** PropertyDetail composes workspaces; `BuildingAccordion` owns a mounted branch read boundary, `BuildingContents` owns that branch's Floors/Room panel, `StructureFloorSelector` renders selection, and `StructureRoomSection` owns a scoped Room query. Collapsing unmounts contents; URL branch state retains selection. First-Floor selection is conditional and merges concurrent branch updates. Sources: `property-structure-workspace.tsx:41–249,251–360`; `use-structure-search.ts:27–93`.
- **Do not split files simply by line count.** The Structure workspace's local components have distinct responsibilities already. Extract a branch controller only if a concrete change/test reveals an independently reusable or hard-to-test boundary. A 546-line file is not, by itself, a defect.
- **Keep feature form controllers and the existing command coordinator.** `useHierarchyDraft` owns snapshots/dirty state; `useRoomForm` supplies Room policy and completion; components own fields/dialog framing. Room completion has several flags, but they represent distinct facts: request lock, committed result, recovery identity, UI busy state and exactly-once continuation. The observed fixes do not justify replacing this with a new state-machine library.
- **Keep separately owned restoration hooks.** Room restoration includes horizontal table scroll, Quick View focus and preview background identity. Structure restoration uses branch URLs and structural focus anchors. Their bounded per-QueryClient caches share mechanics but have materially different contracts. Consolidation now would increase regression surface without a demonstrated payoff.
- **Do not replace all form state with RHF solely for uniformity.** The hierarchy uses the same local-draft convention; this feature fits it. Shared InputField and semantic change protection are reused. Fix D03 within the Room projection.
- **No unnecessary cross-feature business dependency was found in the reviewed production paths.** API/schema ownership remains feature-local; shared code does not gain a Properties implementation import. Query hooks importing the neutral query coordinator are legitimate data-layer dependencies.

### State, queries, mutation and navigation

| Ownership | Current design and verdict |
|---|---|
| Server state | TanStack Query with actor/revision/Property keys and cancellation signals. **Keep.** Normal Room list uses `useQuery`; Structure/location selectors use `useInfiniteQuery`. |
| URL intent | Room filters/preview and Structure namespaced branches are URL-owned. Invalid intent is recoverable and disables corresponding reads. **Keep.** Room and Structure filter scopes are separate. |
| Draft state | Local form/filter draft state; no credentials or token state added to query keys. Background data does not overwrite accepted form snapshots. **Keep**, fix numeric semantic projection. |
| Mutations | Fresh authority, active-ancestor checks, versioned writes, synchronous in-flight locks and no automatic mutation retries. **Keep.** Address D01 rather than replaying a saved write. |
| Editor entry | Identity/generation checks reject obsolete open results; a fresh detail snapshot is fetched after authority. **Keep** (`use-room-editor-entry.ts:24–76`). Pending command identity after authority/parent reads still needs targeted race coverage, C04. |
| Preview history | Back only when recorded identity/background/provenance matches; direct/pending-draft entry closes by replacement. **Keep** (`use-room-preview.ts:26–68`). A plain unconditional `navigate(-1)` would regress direct links. |
| Load More | Explicit bounded requests, retained old items, deduplication, per-branch queries and blocked authorization states. **Keep** Structure implementation; fix location terminal-page rule D02. No claim of measured throughput or memory optimization. |
| Feedback | Shared notifications and mutation-owned refresh suppression remain the primary channel. Recovery UI after a known saved write has a different purpose from the removed decorative success links. **Keep that distinction.** |

### Architecture concerns and optional improvements

**C01 — High review priority — Architecture Concern / release evidence gap: establish the paired-location deployment contract.**

The current frontend rejects Building-only Room records and sends `independentOnly`. The committed OpenAPI snapshot `docs/integration/contracts/openapi-2026-10-29.json` does not include that list parameter. The separate Backend working tree implements it and has the paired-location migration `../BHMS_Backend/src/Infrastructure/Data/Migrations/20261030032622_RequirePairedRoomLocation.cs:13–24`. That migration adds a constraint without transforming pre-existing Building-only rows. This is a confirmed version/data-policy dependency, **not proof that a deployed API or migration is broken**. Current Backend HEAD is `0385331785c4d3dfd5fe7ea00d20241a8fc860a3`; relevant local changes are not represented by that commit alone.

Before release, identify the versioned contract, confirm the intended request numeric serialization with the actual ASP.NET endpoint, test independent/paired reads and writes, and audit existing data before migration. Do not add frontend fallback coercion or choose a data backfill policy as a review-only change. A documented clean isolated database does not establish production data validity.

**C02 — Medium — Architecture Concern: Room completion decodes shared query tuples directly.**

`use-room-form.ts:318–325` manually tests offsets 0/1/3/4/5 for Audit event keys, while `queryResource`, actor policies and `auditKeys` already centralize these meanings (`lib/query-keys.ts:324–447`). This contradicts the named-identity convention in `docs/architecture/module-boundaries.md` under Authority and cache ownership. Current matching works; no wrong invalidation was demonstrated. During D01, replace this local tuple decoding with an existing named decoder/predicate, or add a narrowly named Audit refresh policy if genuinely needed. Retain actor/Property isolation and deliberately choose revision breadth. Do not expose feature internals from shared code.

**C03 — Medium — Architecture Concern: remote option errors conflate authorization loss with recoverable page failure.**

`use-room-locations.ts:50,72–75` suppresses the main error whenever previous query data exists and retains all choices. That is useful after a transient later-page failure, and is explicitly tested in `room-workspace.test.tsx:577`. It also applies to 401/403/404. Structure explicitly hides cached items for those statuses (`use-structure-pages.ts:56–65`). Existing actor/revision key separation and SessionCacheBoundary reduce exposure; **this review did not demonstrate cross-actor leakage or a successful unauthorized write**. Decide the location-selector policy explicitly and add an authorization-loss case. If changed, hide/block options for authority failures while retaining them for transient failures; preserve selected identity without presenting it as current authorization.

**C04 — High verification priority — Architecture Concern: async command identity needs a focused race test.**

`usePropertyCommand.authorize()` validates fresh authority, but the Room write closure then awaits Property/Building/Floor reads before calling the mutation (`use-property-command.ts:95–146`; `use-room-form.ts:238–284`). Busy/dirty guards prevent normal UI switching, and the Backend remains the enforcement boundary. External session/revision changes are a separate event. No exploit or wrong-actor write was reproduced. Add a deferred-read test that changes actor/revision/Property after authority and before POST, plus one that changes identity during post-save synchronization. Only add a live identity/generation check if those tests show obsolete continuation. Preserve committed-outcome handling once POST has been sent; cancellation cannot retroactively undo a server write.

**C05 — Low — Optional Improvement: remove verified dormant feature surfaces.**

Source search found no import of `components/room-scope-navigation.tsx`; `useRoomFilters.selectLocation` and `clearLocation` are used only by its hook test harness; `useRoomForm.lastCreatedHref` has no production consumer. These are local, statically unconsumed surfaces after sidebar/success-link removal, not evidence of runtime breakage. If there is no unpublished consumer requirement, delete the unused component/return member and update tests to exercise supported filter actions. Do not delete `useHierarchyLocationPages`, which remains used by live dropdowns, or remove `lastCreated`, which still supports consecutive creation.

**C06 — Low — Optional Improvement: model common location data without asserting Floors are Buildings.**

`use-hierarchy-location-pages.ts:38` casts Floor page items to `Building[]`. Current consumers use common identity/code/name/status fields, so no actual field failure was demonstrated. Use a deliberate shared structural projection or an accurately discriminated/overloaded return type when touching D02. Avoid a generic repository/data-access framework. Selected-detail merging belongs at the feature selector boundary and is not inherently duplicate cache state.

**C07 — Medium verification priority — Architecture Concern: define a supported URL/fanout budget before optimizing.**

Branch JSON accepts up to 64,000 raw characters (`lib/property-workspace-search.ts:93–113`), and open branches outside the current Building page are mounted as pinned rows (`property-structure-workspace.tsx:402–404,474–492`). This preserves deep links but makes actual URL size and aggregate request count depend on user state. No measured performance failure was found. Measure representative branch counts and encoded nested-return URLs in the deployed stack. Choose a limit or alternate persistence only if requirements/evidence demand it; silently discarding branches would break navigation behavior.

**C08 — Low — Optional Improvement: reconcile architecture guidance with the accepted Room recovery workflow.**

`docs/architecture/state-management.md` and `api-layer.md` still say forms omit inline recovery/reload controls. Current Room/Floor creation has explicit saved-read recovery, and current operational contracts/evidence describe it. Reconcile these documents after the remediation decision. The older wording is not sufficient grounds to remove a working recovery workflow requested by the product.

### Disposition of all inventory candidates

| Inventory ID | Independent disposition |
|---|---|
| R01 HTTP/numeric transport | Keep opt-in transport. Local tests support exact parsing/error/retry behavior; real server serialization remains C01 verification. |
| R02 contract/rollout | C01; release evidence gate, not a proven deployment failure. |
| R03 identity/authority | Existing entry/context guards justified; C04 adds targeted verification, no demonstrated bypass. |
| R04 key/resource infrastructure | Keep named keys and classification. C02 addresses the local bypass of the registry. |
| R05 completion/recovery | D01 confirmed; retain replay prevention and explicit recovery. |
| R06 branches | C07 measurement/requirements concern; preserve multiple branches. |
| R07 cached location labels | C03; transient retention is intentional, authorization-loss policy unverified. |
| R08 picker/overlay | Keep shared extension; browser keyboard/IME regression verification required. No default-consumer break established. |
| R09 return validation | Keep neutral shared schema and validated helpers; no open redirect established. |
| R10 hierarchy filters | Push for explicit actions and replace for debounce are coherent. Do not revert by default; inspect history/IME cases in section 6. |
| R11 restoration duplication | Keep separate behavior owners; no consolidation justified. |
| R12 paging | D02 confirmed for locations. Structure direction/empty-page handling remains; no need to rewrite all infinite queries. |
| R13 orchestration size | No size-based extraction. D01/D03 are narrower changes. |
| R14 dormant interfaces | C05 optional removal after consumer confirmation. |
| R15 transforms/type cast | C06 optional precision; selected-detail pinning is necessary for paged choices. |
| R16 live acceptance | Still a release evidence gate; not executed by this review. |
| R17 local UI/feedback | Shared tiles/buttons, focus affordances and removed duplicate actions are appropriate. D04 is a separate validation failure. |

## 4. Keep / Refactor / Remove Matrix

Here, **Refactor** means a proposed scoped future change, not authorization to implement it.

| Component / boundary | Action | Reason / constraint |
|---|---|---|
| Shared lossless HTTP + Room API parsing | **Keep** | Precision and shared transport ownership are justified; retain opt-in/default compatibility. |
| Actor/revision keys, query resource registry, SessionCacheBoundary | **Keep** | Established isolation and cleanup; do not introduce a parallel cache. |
| Property authority and server permission enforcement | **Keep** | UI permissions are presentation gates; no replacement authorization model is needed. |
| Room synchronization failure branch | **Refactor — D01** | Invalidate known affected reads even when enriched detail cannot reload; preserve no-replay state and feedback ownership. |
| Room numeric dirty projection | **Refactor — D03** | Match request semantics while retaining invalid drafts and exact Int64. |
| Location next-page calculation | **Refactor — D02** | Terminate on an empty page; retain loaded choices and retry behavior. |
| Manual Audit tuple predicate | **Refactor — C02** | Use named identity infrastructure during D01. |
| Location authorization-error presentation | **Review/test first — C03** | Explicitly separate transient retention from blocked authority; no broad cache clearing. |
| `RoomScopeNavigation`, `lastCreatedHref` | **Remove later — C05** | No static production consumer; low-risk feature-local cleanup after confirming intent. |
| `selectLocation` / `clearLocation` hook outputs | **Remove or retain deliberately — C05** | Tests alone currently consume them; update tests to cover supported behavior before removing. |
| `Building[]` cast for Floor results | **Simplify typing — C06** | Common shape should be explicit; avoid broad abstraction. |
| `useRoomForm` / `usePropertyCommand` ownership | **Keep** | Fix concrete paths; do not require `useMutation` or a state-machine dependency for uniformity. |
| Structure branch composition / first-Floor selection | **Keep** | Independent branch state, lazy mounted reads and automatic defaults are product requirements and tested behavior. |
| Room and Structure restoration hooks | **Keep separate** | Different identity, focus, scrolling and preview contracts. |
| Shared DS additions, tiles and Add Tile | **Keep** | Reuse and additive props fit the system; verify browser interaction rather than inventing replacements. |
| `StructureFloorSelector` tabs + large-list selector | **Keep** | Tabs handle direct affordance; searchable server paging handles larger lists. Simplification must retain remote search, detail navigation and deep-link selection. |
| Inline saved-read recovery | **Keep; document C08** | Distinct from decorative success UI and prevents replay after committed writes. |
| `room-workspace.spec.ts:136` | **Correct D04** | One local formatting fix restores the lint gate; no broad test rewrite. |

## 5. Proposed Refactoring Plan

No implementation is included in this report. The plan favors small independently reviewable patches.

| Order | File-level changes | Dependencies | Risk / compatibility | Completion evidence |
|---|---|---|---|---|
| P0 — Establish release target | Review/update the selected contract artifact in `docs/integration/contracts/` and integration guidance after identifying the actual Backend release; assess paired migration/data policy in the Backend repository separately. | C01; backend owner/release configuration and authorized dataset. | High rollout relevance. Do not silently accept invalid paired records or backfill data from frontend. | Versioned contract; independent/paired endpoint acceptance; numeric wire acceptance; migration preflight/applied-state evidence. |
| P1 — Correct saved-write invalidation | `hooks/use-room-form.ts`; use `queryResource`/actor policy from `lib/query-keys.ts`, adding a named policy only if existing exports cannot express the scope. Extend `app/__tests__/room-workspace.test.tsx` and `room-quick-operations.test.tsx`; add policy tests if shared matching changes. | D01 and C02; preserve current committed-state and recovery tests. | Medium: feedback duplication, authority loss during refresh and exactly-once completion must be guarded. No API/URL change. | Detail failure leaves affected lists invalidated; zero write replay; single notification outcome; one continuation callback; unrelated actor/Property reads untouched. |
| P2 — Bound selector paging | `hooks/use-hierarchy-location-pages.ts`; optionally replace `Building[]` cast with an honest common item type. Add focused hook test and extend selector integration in `room-workspace.test.tsx`. | D02; C06 only if it keeps this patch small. | Low/Medium: selected pinning, next-page retry and search reset must retain behavior. No client-side full collection fetch. | Empty terminal page stops; overlaps deduplicate; failed page retries same number; 50-item server requests remain bounded. |
| P3 — Align semantic no-op projection | `hooks/use-room-form.ts` or a small feature-local pure projection in `lib/room-validation.ts`; tests in `room-validation.test.ts` and `room-quick-operations.test.tsx`. | D03; reuse existing integer/Room constraints. | Low/Medium: distinguish invalid text from valid equivalence; never `Number()` an Int64 rental amount. No shared form semantics change. | Equivalent numeric edits send zero authority/update calls; real changes and validation paths still work; exact Int64 tests pass. |
| P4 — Restore validation gate | `e2e/room-workspace.spec.ts`, final empty line only. | D04; independent of behavioral patches. | Low. No production behavior. | Fresh full lint exits zero; warning counts reported honestly. This can be performed first as a separate tiny patch. |
| P5 — Close race/overlay acceptance gaps | Add deferred-authority/parent/read tests in existing Room integration suites; add authorization-loss selector tests; expand shared picker/browser cases. Change production files only for a reproduced failure. | C03/C04; supported browser environment. | Avoid speculative guards or broad recovery redesign. Preserve dirty forms, active-ancestor checks and version semantics. | Pending identity changes cannot publish obsolete editor/results; no unauthorized continuation observed; keyboard/IME/portals and busy dismissal behave as specified. |
| P6 — Optional cleanup/documentation | Remove dormant `room-scope-navigation.tsx` and unused output members if intent confirmed; update hook test harness; reconcile `docs/architecture/{state-management,api-layer}.md`. | C05/C08; do after behavior patches. | Low; avoid deleting active paging/location/continuation APIs. No URL contract removal. | Static consumer search; types/lint/focused tests pass; architecture guidance matches accepted workflow. |

C07 is a measurement/requirements decision, not a mandatory refactor stage. Do not add a branch cap, new persistence service or shared restoration framework without evidence and explicit behavior requirements.

## 6. Verification Plan

### Checks executed during this review

Commands ran from `apps`. Tests use the repository's local mocks; they do not prove authenticated Backend acceptance.

| Check | Current result |
|---|---|
| `yarn check-types` | **Passed**: application and tooling TypeScript checks. |
| `yarn check-boundaries` | **Passed: 41/41** rule-fixture checks. |
| `yarn lint` | **Failed**: tooling has 1 formatting error at `e2e/room-workspace.spec.ts:136`, 98 warnings. |
| `yarn lint:app` | **Passed with warning**: 0 errors, 1 hook-dependency warning at `room-form.tsx:37`. |
| `yarn test:ci` | **Passed: 100 files, 1,107 tests**, exit 0; Vitest duration 346.39 seconds. These existing tests do not cover the three newly identified behavioral cases fully. |
| Three in-memory source probes | **Reproduced** D01 failure-branch calls, D02 empty-page advancement and D03 unequal dirty projection with equal parsed payload. No test/source file added. |
| Production build / production artifact checks | **Not executed in this review.** |
| Playwright / Storybook / manual responsive checks | **Not executed in this review.** |
| Live Backend / database migration / CI / deployment | **Not executed in this review.** |

Test output contained React `act(...)` warnings, missing HydrateFallback guidance and an outdated Browserslist notice. These do not by themselves establish a new product regression. No coverage percentage or cross-browser accessibility certification is claimed.

### Required verification for remediation

| Layer | Tests / files | Required assertions |
|---|---|---|
| Unit — contracts and projection | `features/properties/api/room-contracts.test.ts`, `lib/room-validation.test.ts`, `lib/query-keys.test.ts`, `lib/form-changes.test.tsx` | Full Int64, decimal equivalence, paired location failures, invalid raw numeric drafts, named actor/revision/Property refresh matching, no broadened cross-module invalidation. Keep shared snapshot tests unchanged unless its API actually changes. |
| Hook — paging | New focused `use-hierarchy-location-pages` test or existing Room workspace suite | Empty page terminates, nonempty overlap, changed total, retry same page, search reset, signal cancellation; preserve selected-detail pinning. |
| Integration — known saved outcome | `app/__tests__/room-workspace.test.tsx`, `room-quick-operations.test.tsx` | Success POST/PUT/lifecycle + failed detail GET invalidates normal/Structure/Audit reads; editor can close safely; one warning; explicit recovery causes no write replay or duplicate callback; failed refresh retains draft/committed protection. |
| Integration — authority race | Existing Room suites plus session/Property context tests | Defer authority then switch scope/revision; defer ancestor read after authority then change identity; switch during synchronization; verify visible state, request count, cache namespaces and callback/navigation behavior. Server enforcement remains required. |
| Integration — filters/history | `hooks/use-room-filters.test.tsx`, `components/hierarchy-filters.test.tsx`, navigation/Structure tests | Pending debounce followed by status/page/reset; browser Back/Forward; two branch defaults; malformed and legacy query state; IME late compositionEnd after reset/history. Hierarchy's older composition handling is an uncovered scenario, not a newly confirmed regression here. |
| Shared component regression | `searchable-select.test.tsx`, dialog/sheet tests; Access/Users integration suites | Existing local single/multiple modes, disabled options, remote loading/error updates, Enter/arrows/IME, Escape closes the right layer, busy close veto and focus restoration. Test consumer behavior, not just prop existence. |
| E2E — UI and navigation | `e2e/room-workspace.spec.ts`, `structure-explorer.spec.ts`, `room-quick-operations.spec.ts`, `room-scope-navigation.spec.ts`, `quiet-hierarchy-create.spec.ts` | At 375/768/1440px: no page overflow; accessible modal footer; five filters wrap; single eye preview; direct Room link; multiple Buildings and retained Floor; empty/filtered/error Floor states; independent and per-Floor Load More; Back/Forward and focus/scroll restoration. |
| Cross-module E2E | Affected Access/Users picker and Audit contextual-link specs | Default shared picker compatibility, source return retained, invalid external/contradictory return rejected, current permissions respected. |
| Live contract | `e2e/live/room-location.live.spec.ts`, approved isolated dataset | Actual endpoint accepts exact rent/area request representation; independent and paired create/read/update; invalid pair rejected; active ancestors and permissions enforced; stale version rejected; no duplicated mutation; cleanup verified. Do not read or publish credentials in the report. |
| Architecture / quality | `yarn check-types`, `yarn lint`, `yarn check-boundaries`, `yarn test:ci` | All changed tracked/untracked code included; no forbidden imports or schema duplication; refresh matching tests added only where behavior changes. |
| Release artifacts | `yarn build`, `yarn check-production`, intended CI pipeline | Build and artifact checks plus separate deployed runtime evidence. A local mock pass does not replace these gates. |

Run focused tests as each narrow patch lands, then the full maintained gates once the final combined changes are ready. Record failures, skips, warning counts and actual environment separately; do not reuse older evidence files as a current pass.

## 7. Final Recommendation

**Retain the architecture and proceed with targeted remediation. A broad rewrite is not justified.**

Before release:

1. Resolve C01 with a confirmed paired-location contract, numeric wire acceptance and migration/data evidence for the actual release environment.
2. Correct D01 and D02, with failure-path regression tests. These affect data freshness and bounded navigation.
3. Correct D04 so the required lint gate passes. D03 is small and should be included in the same stabilization cycle; it is lower impact than stale lists or rollout mismatch.
4. Complete the missing race, browser/responsive, build/artifact and authenticated live checks. C03/C04 need explicit verification; they are not currently proven security defects and do not authorize speculative architectural changes.

Defer C05/C06/C08 cleanup if needed. Keep the shared transport/parser, query families, command/draft ownership, return validation, per-Building state, restoration separation and Design System extensions. Do not consolidate code merely because it looks similar or is long.

Only this review document was added by this task. Existing source, tests, configuration, inventory and Git history/index were not edited. Findings are tied to the source state above; revalidate the inventory hashes if the workspace changes before remediation.
