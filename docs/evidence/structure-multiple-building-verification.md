# Structure Explorer: multiple Building refinement

Date: 2026-10-30. Incremental frontend implementation of the multiple-open Building brief. Existing uncommitted work was preserved; no commit or deployment requested. The earlier [final-polish evidence](structure-explorer-final-polish-verification.md) remains a historical record.

## Delivered behavior

- Building disclosures now use the bordered, rounded presentation and 44px controls seen in role permission details. The existing Access disclosure contains permission-specific business content rather than a shared Accordion primitive, so Structure composes its existing Button, heading and labelled region without importing Access internals or adding a duplicate shared component.
- Multiple Buildings remain open. Each mounted Building owns its scoped detail query, Floor list, selected-Floor detail and Room grid. Collapsed Building content is unmounted, preventing new descendant reads while preserving its selection in navigation state.
- A successful Floor list selects its first displayed Floor automatically when no Floor is selected. A valid deep-linked/remembered Floor is preserved. A missing selected Floor (404) recovers to the first displayed result; pending requests, server errors and permission failures are not treated as missing selections or empty Buildings. Automatic selection replaces history and does not take over another branch's active URL keys.
- Shared Tabs show loaded Floors with the existing underline indicator and manual keyboard activation. Larger/filtered collections retain searchable server-side discovery and progressive loading alongside horizontally scrollable Tabs. Truly empty Buildings show only the concise empty state and eligible Add Floor action.
- Building filters now provide search and a direct shared Status Select; no Popover step. Existing debounce, IME handling, active values, reset and server-side filtering remain.
- Structure navigation uses the shared link Button variant with hover underline. Room tiles retain code/type/status, shared Add tile geometry, accessible full text, hover/focus and Detail links. The explicit Room Tooltip and compact-status native title are removed.
- Room reads remain capped at 20 per request, with independent Load More. Create dialogs, inactive-parent explanations, Property permissions, API contracts, query keys/invalidation and notifications remain unchanged.
- Structure dialog focus restoration uses `preventScroll` for its connected opener, preserving the viewport when a newly saved Detail link causes the compact toolbar to wrap. Other modules' dialog restoration is unchanged.

## Navigation state

Existing `structureBuildingId`, `structureFloorId`, Floor filters and legacy page keys still represent the active branch and remain valid for old links. Additive `structureBranches` serializes each visited Building's open state, Floor selection and scoped Floor/Room anchor criteria. Existing workspace/return-link validation recognizes this key through the shared allowlist.

The value is strictly validated: non-nil UUIDs, boolean open state, permitted statuses, valid page bounds, text limits, no duplicate Building identities and no unknown branch fields. Malformed values use the existing local Structure recovery. Parent-scoped API reads still establish scope and permission; URL data never grants authority. Branch writes merge so simultaneously resolved Floor requests cannot overwrite sibling selections. Returning from Detail, reload and Back/Forward can reconstruct all open branches, not just the last one used.

The existing hierarchy-filter hook accepts an optional projected URL source for branch-local Floor controls. Its default source and behavior remain unchanged for other callers. Query families, actor/access-version scoping, cache invalidation and cache clearing are unchanged.

The Floor Detail/form return guard also accepts its containing Building as an open secondary branch. It still rejects closed unrelated branches, malformed navigation state and cross-Property destinations. This preserves the existing explicit Back action when the last active URL branch belongs to another Building.

## Verification

| Check | Result |
| --- | --- |
| Application/tooling types | Passed on final source |
| Full lint | Passed: zero errors, 86 existing warnings |
| Architecture boundaries | 41/41 passed |
| Production build | Passed on final source |
| Chromium regression suite | 55/55 passed in the final run, zero retries/skips |
| Responsive visual review | 375px, 768px and 1440px captures reviewed; no page-level horizontal overflow |
| Unit/integration | 1,107/1,107 passed in one final full serial run, zero skips |
| Documentation links / whitespace | 104 relative links resolve; `git diff --check` passed |

New tests cover independent auto-selection, simultaneous branch restoration without lost URL writes, retained selection after collapse/reopen, Back/Forward, separate Floor search drafts, valid deep links, missing-Floor recovery, strict serialized-state validation and explicit Floor Detail return from a secondary branch. Browser cases at all three requested widths also verify independent 20-record paging, Room Detail return/focus, direct status controls and unchanged sibling selections. Existing cases continue to cover forms, permissions, inactive parents, read errors, notifications, Room workspace navigation and progressive hierarchy discovery.

The broader browser run exposed a 9px scroll shift at 768px after Building creation: a saved Detail link wrapped the toolbar and default focus restoration scrolled the opener into view. Structure now restores its connected opener with `preventScroll`; the exact existing scroll/focus regression test passes. Source review also identified the single-active-Building assumption in Floor Detail's explicit return guard; the secondary-branch extension has unit and responsive browser coverage. Initial stale expectations for no automatic Floor selection, single-open empty states and Room tooltips were updated to the requested behavior. Earlier reports are retained separately from the final passing report.

Commands from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn build
yarn test:ci --reporter=json --outputFile=node_modules/.cache/structure-multi-building-20261030/unit-final.json
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency structure-explorer --workers=2 --reporter=json
git diff --check
```

Browser verification used isolated port 3110, API mocking, no existing-server reuse and no automatic retries. Full-page captures can include fixed-header stitching from the development shell. Final browser/static logs use the `browser-final-3.json`, `types-final-2.log`, `lint-final-2.log`, `boundaries-final-2.log` and `build-final-2.log` files.

Before editing, 627 nonignored files were copied and SHA-256 recorded under ignored `apps/node_modules/.cache/structure-multi-building-20261030/baseline` and `manifest.json`, with separate Git HEAD/status. Reports, logs and screenshots for this increment are retained in the same ignored directory.

The final preservation audit found 608 byte-identical baseline files, 19 changed files within this increment and one added evidence document. No baseline file was deleted, and HEAD is unchanged. API contracts/clients, query keys, package/lock files, shared Design System primitives and historical evidence are byte-identical to the increment's baseline.

Live authenticated backend journeys, physical devices and screen-reader acceptance are outside this mock/browser verification. No backend changes or deployment were performed.
