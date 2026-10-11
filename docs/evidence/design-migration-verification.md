# Monochrome UI migration verification

Date: 2026-10-01. Target: the existing `apps` application.

Shape/elevation follow-up: the initial 18px/24px mapping below is now historical.
The current restrained hierarchy is recorded in
[shape-refinement-verification.md](shape-refinement-verification.md).

The migration described in [design-migration-analysis.md](../archive/design-migration-analysis.md)
is implemented. [ui-token-reference.md](../ui/ui-token-reference.md) is the current
application contract; [DESIGN.md](../DESIGN.md) now defines the Ocean Blue design.
Results below describe the historical monochrome checkpoint, not current
verification. See [current UI verification](current-ui-verification.md).

## Delivered changes

| Phase | Delivered result                                                                                                                                                                                                  |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0    | Reconciled contradictory reference rules in the token contract; marked Ocean Blue as superseded in the foundation plan and inventory. Earlier gate reports remain historical.                                     |
| M1    | Neutral light palette and application-owned dark extension; RGB/opacity compatibility; 18px control and 24px card tokens; 20px card padding; shared 1280px page width; neutral shadows and 14px operational text. |
| M2    | Adapted buttons, controls, cards, badges, alerts, overlays, tabs, notifications and form feedback. Registered semantic utilities with tailwind-merge so caller overrides remain effective.                        |
| M3    | Restyled login, shell, navigation, page wrappers, operational filters and state surfaces. BHMS uses the original mark with grayscale rendering; the wordmark is neutral.                                          |
| M4    | Focused and full frontend tests, application and Storybook builds, strict changed-source lint, mock browser journeys, responsive screenshots and selected-story contrast/focus review.                            |

Session/API behavior, capability requirements, route availability, filter query
ownership and primitive public APIs are preserved. Business modules continue to
use their existing intentional unavailable states. No dependency installation,
framework upgrade, font download, backend change or local environment-file edit
was needed.

## Verification results

Commands below run from `apps`.

| Check                                                                                      | Result and evidence boundary                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yarn check-types`                                                                         | Passed; production builds also run TypeScript.                                                                                                                                                     |
| `yarn build`                                                                               | Passed after the final runtime token/component changes.                                                                                                                                            |
| `yarn build-storybook`                                                                     | Passed.                                                                                                                                                                                            |
| ESLint on changed source and new `cn.test.ts`, with `--max-warnings 0`                     | Passed; final story-only adjustment was also linted.                                                                                                                                               |
| `yarn vitest run`                                                                          | 26 files, 72 tests passed after semantic class-merging registration.                                                                                                                               |
| Affected error/form/notification/state/class-merging tests after the error-text adjustment | 6 files, 18 tests passed.                                                                                                                                                                          |
| `PLAYWRIGHT_PORT=3011 yarn playwright test --workers=2 --reporter=list`                    | 8 tests passed in headless Microsoft Edge, using MSW.                                                                                                                                              |
| Selected Storybook contrast review                                                         | 11 light/dark story views across six stories: zero reported `color-contrast` violations; four textarea results require manual review. This is a limited rule scan, not a full accessibility audit. |
| Browser focus/shape inspection                                                             | Input radius 18px and confirmation container radius 24px verified; confirmation cancel returns focus to the trigger; input focus screenshot captured.                                              |
| `git diff --check`                                                                         | Passed.                                                                                                                                                                                            |

The eight browser tests cover anonymous redirect, sign-in, sign-out, capability
navigation, login/shell at 1440/1024/768/375px, sidebar collapse/expansion,
mobile Escape/focus return, and persisted dark preference. The four responsive
cases check page overflow and capture both login and shell screenshots.

The E2E harness now starts an isolated, explicitly bound `127.0.0.1` mock server
and accepts `PLAYWRIGHT_PORT`. It does not reuse a possibly live-backend development
server. This also resolves the observed readiness timeout from the previous
implicit host binding. Stale expectations were updated to current login labels,
account names and capability fixtures.

MSW fixture authentication is in-memory and resets on page reload. The theme
persistence test therefore reloads, verifies the retained dark login palette,
then signs in again to inspect the shell. It does not claim session restoration
or real-backend integration.

## Visual and contrast evidence

Generated application images live under `apps/test-results/`:

- `application-shell-Mock-acc-a827c--the-shell-usable-at-1440px-chromium/`
- `application-shell-Mock-acc-086b4--the-shell-usable-at-1024px-chromium/`
- `application-shell-Mock-acc-d9007-d-the-shell-usable-at-768px-chromium/`
- `application-shell-Mock-acc-6d154-d-the-shell-usable-at-375px-chromium/`
- The dark-preference case includes `shell-dark.png`.

These are ignored test artifacts and will be replaced on subsequent runs.
Separate Storybook screenshots and `contrast-review.json` were saved in this
chat's local visualization directory under `monochrome-review/`. Reviewed
stories include operational controls, status tones, filters/table, the semantic
palette, invalid input and submitted form validation in both themes. Static
captures disable transitions to measure settled colors. The application retains
its existing interaction transitions.

The reference's red text was insufficient on a red-tinted surface (approximately
4.00:1). `destructive-text` now uses `#b91c1c` in light mode, approximately 5.44:1
on that same tint, while destructive fills retain `#e7000b`. Muted text uses
`#6b6b6b`, approximately 4.89:1 on `#f5f5f5`.

Axe left the operational textarea and submitted-form textarea checks incomplete
in each theme. Their text/placeholder roles were visually inspected; the opaque
light muted/input pair is approximately 4.89:1, and dark muted/input is
approximately 5.99:1. These pair calculations do not establish complete
accessibility conformance.

## Limits and follow-up boundaries

- Browser evidence is mock-backed. Live backend behavior was not exercised.
- Geist/Inter are declared fallbacks; no bundled font was added. Exact Geist
  metrics and cross-platform font rendering are not asserted.
- Charts are mapped to neutral tones, but no released financial/chart screen
  exists here to validate category differentiation.
- Builds emit advisory messages for bundle size, Browserslist data and Storybook
  addon/configuration issues. They completed successfully. Test output also
  includes asynchronous SessionProvider `act` warnings in existing wrappers.
- The original reference and analysis were untracked inputs at the start. They
  remain intact; changes are left in the working tree for review.
