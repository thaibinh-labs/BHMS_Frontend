# Audit change-cell presentation verification

Executed locally on 2026-10-28 for the approved frontend-only refinement of Access Before/After
cells. The API and backend worktree were not changed by this task. Existing staged Access/User
frontend changes remain unchanged; this work continues the unstaged neutral-reference implementation.

## Implementation

- `audit-access-presentation.ts` parses each change's two sides once and resolves one contextual
  reference index per detail. It returns typed business values, exact raw technical rows and a
  current-label indicator. The generic scalar presenter does not import Access presentation.
- `AuditChangeValue` only renders the view model. Names and codes have separate visual hierarchy,
  Role/grants have labels, assignments have quiet separators, and capabilities/staff use plain
  lists. Resolved IDs and known keys are hidden from business cells. Unknown names/keys retain
  their only available identifying value; no guessed history or effective permission is introduced.
- One current-name note replaces inline repeated notices. The common table retains all rows and
  states, top-aligns values and gives Before/After equal width.
- One native `Chi tiết kỹ thuật` disclosure is closed initially and contains exact permitted raw
  Access values under original field keys. It is absent without technical content. Navigation resets
  it; existing loading/authority guards remove both business and technical evidence. No new request,
  package, tooltip, modal, copy action, shared-component change or parallel string renderer was added.

## Commands and results

Run from `apps`:

| Command | Result |
| --- | --- |
| `yarn test:ci src/features/audit src/app/__tests__/audit-workflows.test.tsx src/lib/audit-query-keys.test.ts src/lib/session/session-cache-boundary.test.tsx src/testing/mocks/audit-handlers.test.ts` | 167 tests passed across 13 files |
| `yarn check-types` | Application and tooling checks passed |
| `yarn lint` | Passed; 0 errors, 80 existing warnings in unrelated browser/tooling files |
| `yarn check-boundaries` | 41 passed |
| `yarn build` | Production build passed |
| `yarn check-production` | Passed; 42 emitted files checked |
| `yarn playwright test e2e/audit-history.spec.ts --grep "neutral references" --workers=1 --reporter=line` | 2 Chromium tests passed, at 375px and 1440px, using `PLAYWRIGHT_PORT=4187` |
| `git diff --check` | Passed |

## Acceptance evidence

- Model and renderer tests cover the supplied screenshot shape, Property name/code hierarchy,
  null/empty values, unchanged Owner states, multiple assignments, contextual Role IDs, missing or
  ambiguous names, unknown/repeated capabilities and staff IDs, long names and 60-item lists.
- Literal HTML-like names render as text, without creating elements. Names have no artificial JSON
  quotes; control and Unicode formatting characters remain visibly escaped.
- Malformed, unsupported and older prose fields keep both raw fallback sides and contribute no
  derived technical data or current-name notice. Redacted fields contribute neither raw rows nor
  resolved labels, even if extra references are supplied by a synthetic response.
- Workflow tests open the technical table, compare its exact raw Before/After strings, navigate to
  another event and verify the disclosure is closed. Subsequent masked and forbidden responses
  remove prior business names, technical rows and the current-name note.
- Browser tests verify translated business values without known machine keys or resolved Property
  UUIDs, retain the unavailable Role's ID, assert equal Before/After column widths, focus the named
  horizontal-scroll region, and open/close the single disclosure with Enter while retaining focus.
  Raw capability keys become visible only inside technical details. No document overflow or extra
  non-Audit API request occurs after navigation at either viewport.
- Collapsed and expanded PNGs for both widths are generated under ignored
  `apps/test-results/audit-history-neutral-*/access-values-{collapsed,expanded}.png`. Desktop collapsed
  and mobile expanded images were visually inspected. Shared table scrolling remains the chosen
  small-screen behavior; not every column is simultaneously visible at 375px.

## Boundaries

The browser uses synthetic MSW fixtures and fallback fonts, not a deployed or authenticated live
backend. React hydration, stale Browserslist and terminal-color warnings were non-failing. No full
unrelated frontend suite, backend suite, Storybook, deployment, commit or physical-device acceptance
was performed for this presentation-only change.

The [presentation contract](../integration/audit-neutral-references.md) records current behavior.
The earlier [neutral reference verification](audit-neutral-reference-verification.md) remains the
historical record for the API/data-language separation and its previous paragraph presentation.
