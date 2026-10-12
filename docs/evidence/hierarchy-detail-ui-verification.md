# Hierarchy detail UI verification

Date: 2026-10-12. Status: implemented; focused local and mock browser checks passed.

## Delivered presentation

- Property, Building and Floor retain the existing PageShell, feature queries,
  authorization, API contracts, bounded dialogs and navigation/return rules.
- Information and overview/structure cards use feature-local Card/PageSection
  composition, semantic description lists and a 3:2 split. Grid stretching gives
  paired cards equal heights at `xl`; narrow layouts stack at natural heights.
- Property access management remains an authorized header action. All header
  actions use icons with short visible labels and descriptive accessible names.
  Deactivation uses the destructive tone and reactivation uses success styling.
- Property, Building and Floor tables share an icon-only Eye detail
  action with a 44px square target, a shared “Xem chi tiết” tooltip and an
  underline beneath the icon on hover/keyboard focus. Entity-specific accessible
  labels and the visible keyboard focus ring are retained. Existing entity links
  preserve the same filtered-list return destinations. Existing removal of result
  count badges is retained; failed cached reads suppress tables until recovery.
- Search/status controls align where space permits, retain 44px targets and use
  the shared Select for status. The switcher also uses Select, without a searchbox
  or pagination controls; it loads all existing API pages automatically, including
  records beyond the 100-item page limit, and preserves context-switch guards.
- Properties breadcrumbs consistently include Home when space permits. Optional
  leading collapse moves earliest ancestors into a shared nonmodal menu as width
  decreases, keeps nearby ancestors when possible and allows current labels to
  wrap. Other modules retain the default breadcrumb presentation.
- Shared page-action overflow menus are nonmodal, allowing page scrolling without
  layout shifts. Escape restores trigger focus; modal dialogs remain unchanged.
- Floor remains table-free, and the Property room-management limit remains an
  informational callout without additional Room API requests.

Shared interface additions are optional `PageShell.breadcrumbCollapse` /
`PageBreadcrumb.collapse` and the additive `PageAction.tone="success"` value.
No backend or business-rule changes were made.

## Automated verification

Commands run from `apps`:

```powershell
yarn check-types
npx eslint src/app/property-switcher.tsx src/components/layouts/page-breadcrumb.tsx src/components/layouts/page-action-bar.tsx src/components/layouts/page-shell.tsx src/components/layouts/page-types.ts src/components/layouts/page-system.test.tsx src/features/properties/components src/app/__tests__/property-context.test.tsx src/app/__tests__/hierarchy-acceptance.test.tsx
yarn build
yarn vitest run src/app/__tests__/property-workflows.test.tsx src/app/__tests__/hierarchy-acceptance.test.tsx src/app/__tests__/property-context.test.tsx src/features/properties/lib/property-navigation.test.ts src/features/properties/api/hierarchy-contracts.test.ts src/components/data-display/data-table.test.tsx src/components/layouts/page-system.test.tsx --maxWorkers=1 --minWorkers=1
yarn vitest run src/app/__tests__/access-integration.test.tsx --maxWorkers=1 --minWorkers=1
yarn playwright test e2e/property-workflows.spec.ts e2e/hierarchy-workflows.spec.ts e2e/properties-ui-consistency.spec.ts --workers=1 --reporter=line
yarn playwright test e2e/properties-ui-consistency.spec.ts --workers=1 --reporter=line
```

- TypeScript, focused source ESLint and the production build passed.
- Focused Vitest: **45/45 across seven files**. Access integration: **32/32**,
  including dirty context-switch guards and scoped authorization behavior.
- The combined browser run passed all **8 existing hierarchy workflows**. Its
  three new regression checks initially failed because the test reopened the menu
  before its closing transition finished. Waiting for dismissal fixed the focus
  check. A subsequent test-only navigation issue was corrected to use the existing
  client-side detail link instead of resetting the mock session with a page reload.
- Final focused browser regression run: **3/3**, at 375/768/1440 CSS px. Checks
  shared status selection, simple switcher options, option-panel width, header and
  table icons, hover underline, desktop equal-height cards, background wheel
  scrolling without layout shifts, Escape/focus restoration, leading collapse,
  hidden-ancestor destinations, resizing and long Vietnamese current labels.
- Existing journeys cover create/edit/lifecycle, draft recovery, read-only
  navigation, keyboard table scrolling, parent-list return, long Property facts
  and 200% equivalent reflow at 720 CSS px / DPR 2.
- Screenshot review tightened leading-collapse wrapping so long current labels
  wrap beside the ellipsis rather than below the whole row. Focused ESLint,
  TypeScript, all 9 page-system tests and all 3 browser regressions passed again.
- Desktop/mobile screenshots were inspected. Captures and execution logs are
  retained under ignored `apps/test-results/`.

## Limits

Browser data and writes are MSW simulations, not live-backend evidence. Native
browser zoom, screen-reader certification, the full application suite and Storybook
were not rerun. Existing DataTable tests emit SessionProvider `act` warnings, and
the production build reports a bundle above 500 kB; both gates pass.


## Icon-only table action follow-up

The shared hierarchy detail action now renders only Eye inside a 44×44px
link. Shared Tooltip content provides “Xem chi tiết”; the entity-specific
accessible name and destination remain unchanged. A pseudo-element underlines
the icon on hover and keyboard focus, alongside the existing focus ring.
Header actions and entity-name links retain their existing presentation.

TypeScript, focused helper ESLint, changed-file formatting and whitespace checks
passed. Focused hierarchy acceptance/navigation tests passed **12/12**. The combined
hierarchy and UI browser suites passed **8/8**, including all three table levels,
375/768/1440px layouts, tooltip display, icon-only content, 44px dimensions,
pseudo-element underline styling, and keyboard detail navigation.


## Compact create/edit modals and delayed filters follow-up

Implemented feature-local modal composition for Property, Building and Floor
creation and editing. List-level creation stays on the current list after refresh;
direct `/new` routes still work. Idle Cancel/X/Escape/outside dismissal discards
immediately, reopening resets values, and saving/recovery prevents dismissal.
Navigation/context-switch guards and explicit stale reload approval remain intact.

Dialogs use a 768px maximum width, 16px viewport margins, a fixed header/footer
and an internally scrolling body. Short fields share two columns when space
permits. Redundant summaries/hints and permanent validation prose are removed.
Search applies after 350ms, supports IME composition, and cancels stale timers on
reset/navigation/URL changes. Reset includes FilterX. Validation and validation
notifications use Vietnamese without changing transport schemas or constraints.

The Floor create modal survives parent Building refresh failures while hiding the
failed parent-dependent list. Committed-write recovery refreshes reads and closes
on success without another create request.

Verification uses synthetic MSW data and does not establish live-backend acceptance.


Follow-up verification (run from `apps`):

- `npm run check-types`: passed.
- Focused ESLint over Properties components, the validation mapper/tests and
  hierarchy acceptance tests: passed with no errors or warnings.
- Serial Vitest across Property workflows, hierarchy acceptance, Property context,
  Access integration, navigation, contracts, filters, validation, DataTable and
  page-system tests: **106/106 across ten files**.
- Combined Playwright workflow/UI suites: **14/14**. Additional normal-height and
  viewport-resize assertions passed **3/3** at 375/768/1440px. Browser coverage
  verifies all three create modals, same-list success, retained filters/page/scroll,
  fresh reopening, dirty create/edit dismissal through all four paths, focus
  containment/return, 768px desktop width, and reachable footer/internal scrolling
  at 320px viewport height.
- Unit/integration coverage verifies authorization, blocked dismissal/duplicate
  submission while saving, all three committed-create recovery flows, a failed
  parent Building refresh during Floor creation, stale reload approval, first-invalid
  focus, numeric/range constraints, Vietnamese notification/inline messages,
  350ms timing, rapid input, IME composition, status immediacy, reset and external
  URL synchronization.
- Delayed-filter navigation tests now wait for the current filtered table before
  retaining a link reference. The browser width checks wait for the existing dialog
  animation to settle before measuring; neither change alters application behavior.
- Normal and short-viewport desktop/mobile screenshots were inspected. The modal
  body expands again when the viewport grows; only constrained content scrolls.
- Logs/screenshots are retained under ignored `apps/test-results/`.

Existing Access/DataTable test `act` warnings remain. Parameterized browser tests
also retain conditional-branch lint warnings; source lint is clean. No live backend,
full-application suite or screen-reader certification was run for this follow-up.
