# Link and confirmation UI standardization

Date: 2026-11-02. Verification uses local MSW fixtures and Storybook.

## Implemented

- Shared decoration distinguishes underlined prose links from standalone links
  and link buttons that underline on hover/keyboard focus. Table identity links
  preserve primary-label-only decoration. Navigation styles remain unchanged.
- Property, Building, Floor and Room lifecycle fields use a single column, shared
  form spacing, compact reason inputs, and grouped acknowledgement feedback.
  Standalone lifecycle dialogs use `max-w-lg`; create/edit layouts remain intact.
  Embedded Room confirmations retain their existing drawer frame.
- Account, Access, onboarding and unsaved-change confirmation footers reuse
  wrapping and touch-target styles without changing action order or handlers.
- Generic confirmation copy is left-aligned, absent bodies add no empty section,
  and the existing optional body is now an associated dialog description. Long
  titles and bodies wrap within a bounded grid instead of expanding its track.
- Existing error IDs, conditional descriptions, invalid states and `FieldError`
  alerts remain connected. No validation, payload, state, or pending-exit policy
  changed. Shared input/error defaults and design token values are unchanged.

Conventions: [UI token reference](../ui/ui-token-reference.md#links-and-confirmation-layouts).

## Validation

| Check                           | Result                                                                                                                                                                                                                        |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Targeted unit/integration tests | 298 unique tests passed across shared controls, Properties, Users, Access, and administration integration. The generic confirmation test also passed again after the long-text fix.                                           |
| Application browser scenarios   | 30 Chromium scenarios passed across hierarchy create/edit/lifecycle, compact modals, account/password actions, Access confirmations, Room drawers, pending exits, draft resets, and conditional error layout.                 |
| Actual browser zoom             | One additional Edge scenario passed at 200%, including a 320 CSS-pixel-high viewport. The browser reports zoom factor 2, doubled device-pixel ratio and halved layout viewport width; no CSS zoom or pinch emulation is used. |
| Storybook browser scenarios     | All 9 selected scenarios passed, including computed link decoration, focus indicators, active/disabled/loading controls, selective identity underlines, missing bodies, long text, and 44px confirmation button targets.      |
| Responsive layout               | 375, 768 and 1440px widths; 320px short viewport; no horizontal dialog overflow; scrolling keeps acknowledgement controls and actions reachable.                                                                              |
| Types                           | Application and tooling checks passed.                                                                                                                                                                                        |
| Lint                            | Full `yarn lint` passed with zero errors and 98 existing Playwright warnings; the new browser checks also passed targeted ESLint.                                                                                             |
| Builds                          | Production and Storybook builds passed; 42 production artifact checks passed.                                                                                                                                                 |
| Architecture                    | All 50 boundary checks passed.                                                                                                                                                                                                |
| Diff hygiene                    | `git diff --check` passed.                                                                                                                                                                                                    |

The initial browser run exposed generic-dialog long-text overflow, which was
fixed. New test-harness corrections account for stable scrollbar gutters, wait
for opening animations before measuring targets, and invoke the zoom API's
asynchronous expression. Application scenarios passed across the initial run and
targeted reruns; this is not a claim of a full end-to-end suite run.

The actual-zoom fixture uses a temporary unpacked extension in an isolated browser
profile and removes its extension directory afterward. It requires installed Edge
on Windows, or Playwright's full Chromium on other platforms. The downloaded full
Chromium executable fails to launch on this host; ordinary Chromium scenarios use
the working Playwright headless shell.

Automated accessibility checks verify focus, keyboard behavior, error associations
and alert markup. Human screen-reader announcement testing was not performed.

## Behavioral findings retained for separate review

1. **Affected-item identification:** Property, Building and Floor lifecycle modal
   titles and copy identify the entity type but omit the actual entity name/code.
   Room confirmation copy already includes the room code; account confirmation
   descriptions include the user's display name. Adding target-specific business
   copy is deferred.
2. **Destructive hierarchy:** hierarchy deactivation forms still use the existing
   primary-blue `FormActionBar` button labelled `Xác nhận`. Account deactivation
   and Access destructive confirmations already use destructive styling. A
   consistent action-specific label/variant needs a separate product decision;
   this cleanup preserves existing submission and action-bar APIs.
3. **Generic pending dismissal:** the reference-only `ConfirmationDialog` has no
   busy-state API to block exits while a supplied confirm button is loading. No
   production feature currently consumes it. Its behavior was preserved instead
   of introducing a new stateful confirmation API.

Safe initial focus is retained: lifecycle forms focus the reason field; generic
and Access confirmations focus Cancel. Existing regressions cover idle dismissal,
focus restoration and production busy-state exit blocking. No new unsafe initial
focus was observed in the checked flows.

## Reproduction and visual evidence

Run from `apps`:

```powershell
yarn playwright test e2e/confirmation-layout.spec.ts --workers=1 --reporter=list --output test-results/confirmation-final
yarn playwright test e2e/compact-property-modals.spec.ts e2e/modal-consistency.spec.ts e2e/hierarchy-workflows.spec.ts e2e/property-workflows.spec.ts e2e/room-quick-operations.spec.ts --workers=2 --reporter=list
yarn build-storybook
yarn playwright test --config playwright.storybook.config.ts e2e/storybook/link-confirmation-consistency.spec.ts e2e/storybook/shared-components.spec.ts --reporter=list
```

Screenshots under `apps/test-results/confirmation-final/` include valid, error and
short-viewport Property confirmations at all three widths, plus actual 200% zoom.
`apps/test-results/storybook/` contains long-content confirmation screenshots.
Representative mobile, zoomed and long-content captures were visually inspected.
