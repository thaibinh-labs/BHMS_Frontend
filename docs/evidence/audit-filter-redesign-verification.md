# Audit filter redesign verification

Date: 2026-10-23. Scope: Audit filter presentation and shared selection controls.

## Design and implementation

- Applied `design-taste-frontend` preservation guidance and `ui-ux-pro-max` web
  accessibility/interaction guidance. Kept BHMS ocean tokens, Inter/system fonts,
  shared radii, Vietnamese copy and the existing light workspace. No new dependency.
- Primary controls are period, action, actor and outcome. Advanced controls have
  a draft count, with technical UUID fields behind a separate disclosure.
- Main actions use shared Button icon/loading APIs, leading Lucide icons, visible
  text, and 44px targets. Apply is primary; Clear follows it. Contextual return is
  separate, while Refresh stays beside the scope summary.
- Shared SearchableSelect supports controlled single/multiple selection, labelled
  options and search keywords, accent-insensitive search, keyboard navigation,
  selection announcements, disabled options and loading/empty/error states.
  It has no feature/API dependency. Storybook includes single/multiple and state
  examples. Audit itself retains one value per API filter.
- Preserved explicit Apply, exact historical codes, actor lookup debounce/cursors,
  cancellation, authorization recovery and actor/revision/Property query ownership.
- Reset returns the investigation baseline so unapplied drafts and validation
  errors can be cleared even when navigation produces the same URL. Entry scope,
  target and period remain intact. Chip removal commits immediately and restores
  focus; non-default batch size is also represented by a removable chip.
- UUIDs in ordinary filter triggers/chips use authorized names or neutral labels.
  Technical inputs retain exact values. No Users/hierarchy enrichment requests,
  fabricated names, or changes to API schemas/URL serialization were introduced.
  Results-table and detail-page ID presentation remain unchanged by design.

## Validation

Heavy checks ran serially from `apps` on the local Windows toolchain.

| Check | Result |
| --- | --- |
| Focused Vitest: shared control, filter component, Audit workflows/contextual links, query keys, navigation and filter adapters | 7 files, 93 tests passed |
| Changed/new TypeScript and browser-spec ESLint | Passed, no errors/warnings |
| `yarn check-types` | Application and tooling passed |
| `yarn check-boundaries` | 38 checks passed |
| `yarn build` | TypeScript and Vite production build passed |
| `yarn check-production` | 39 generated files passed |
| `yarn build-storybook` | Manager and preview built successfully |
| `PLAYWRIGHT_PORT=3017` with `yarn playwright test e2e/audit-history.spec.ts --workers=1 --reporter=list` | 15 Chromium journeys passed |
| `git diff --check` | Passed |

New regression cases verify single/multiple keyboard selection, disabled options,
hidden selections, focus return, state messages, draft-only changes, same-URL
reset, server-error reset, technical disclosure, unchanged submitted IDs,
UUID-shaped workflow labels, advanced counts, action ordering and chip focus.

Browser assertions cover 375/768/1024/1440px, searchable dropdown containment,
icon/text targets, technical IDs, reduced motion, keyboard use, contextual links,
direct detail entry, cursor retention and 200%-zoom-equivalent reflow. Inspected
mobile and desktop screenshots of both the filter panel and open searchable
dropdown. Screenshots are generated under `apps/test-results`.

The first browser run passed 14 journeys; the last was obstructed by the
development-only TanStack Devtools launcher covering Next. The Audit test host
now hides that launcher after sign-in. No force-click or production UI workaround
was added; the final complete rerun passed all 15 journeys.

Build output retains Browserslist/Storybook/Vite advisories and Storybook chunk-size
warnings. Tests use synthetic MSW fixtures and fallback fonts. These checks do not
certify authenticated backend behavior, deployed font loading, full WCAG
conformance, hosted CI, PostgreSQL or deployment acceptance.

Existing staged work was preserved. This redesign was not staged or committed.

## Follow-up: simplified selection and result actions (2026-10-23)

User-requested refinement supersedes the scope-summary Refresh placement above:

- Removed manual exact-code entry from Action and Resource type. Both use
  searchable options directly; already selected historical URL codes remain
  available. Metadata failure offers retry while other filters remain usable.
- Removed the redundant scope caption above filters. Refresh now belongs to the
  results summary, aligned right immediately above the table, including when the
  summary wraps on mobile. It still refreshes committed criteria only.
- Apply requires a changed draft and is disabled while busy. Invalid changed
  drafts can still submit to reveal existing inline validation.
- Clear requires draft changes, committed optional criteria or validation errors
  relative to the investigation entry baseline, and is disabled while busy.
  Contextual targets and entry period alone do not enable Clear. Emptying a draft
  does not disable Clear while optional committed criteria still need resetting.
- Explicit technical UUID entry, request values, authorization, Property scope,
  date conversion and cursor behavior remain unchanged.

Verification: 64 focused tests across the shared control, Audit filters, workflows
and contextual links passed (the corrected outcome-option assertion was rerun in
the 10-test filter suite). Application/tooling type checks, changed-source ESLint,
38 architecture checks, production build and 39 production-artifact checks passed.
The affected Chromium suite passed all 15 journeys with 375/768/1024/1440px geometry,
button enablement, Refresh above the table, absence of exact-code entry and the
removed caption. Browser evidence uses MSW; authenticated backend acceptance was
not performed. Existing staged changes were preserved; this follow-up is unstaged.

The stricter alignment assertion initially compared against the table's full
horizontal scroll width. It now compares against the visible results container;
the four viewport cases passed after this test correction (the other 11 journeys
passed in the preceding run on the final application source). Inspected the final
mobile screenshot to confirm right alignment below the wrapped summary.
