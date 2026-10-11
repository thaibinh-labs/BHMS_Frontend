# Page-system foundation verification

- Date: 2026-10-10.
- Scope: PS-100 through PS-110; shared presentation and semantic form foundations.
- Checkpoint commit: `4c58405` — `feat(ui): establish page contracts and centralized route presentation`.
- Foundation changes: working tree after that checkpoint; not yet committed.
- Result: PS-1 complete. Production surface migration remains pending.

## Delivered contracts

| Tasks      | Implementation and evidence                                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PS-100     | Shared CSS/Tailwind tokens: 64px header, 16/24/32px gutters, 20/28px compact heading, 12/18px metadata, mobile 16px inputs, width modes; sizing/typography stories updated. Contrast measurements below.                              |
| PS-101–102 | `PageShell` owns document title and one h1; native attributes, widths and breadcrumbs. Long Vietnamese labels wrap; intermediate breadcrumbs use a keyboard-accessible menu. Unit and browser checks cover semantics and overflow.    |
| PS-103–104 | Typed link/command actions, measured container placement, one interactive copy, overflow reasons and stable focus when direct actions move into the menu. Browser regression checks cover a 320px container inside a 1920px viewport. |
| PS-105–106 | Native form submission, external form association, inline/sticky actions, cancel/pending/unchanged states. Normal-flow footer space, measured scroll inset, safe-area padding, shared layers and focused-control visibility.          |
| PS-107     | `PageContent`, `ContentActionBar`, `PageSection`, `EntitySummary` compose feature-owned slots without domain/API imports.                                                                                                             |
| PS-108     | Controlled/RHF semantic projections, immutable baseline, explicit commit/reload acceptance, unchanged/reverted zero-write guards, and preservation of newer drafts. Focused helper tests and synthetic browser submission checks.     |
| PS-109     | Deprecated `PageContainer` delegates the shared frame; existing tests pass. ESLint rejects new imports outside the fixed existing-consumer allowlist.                                                                                 |
| PS-110     | Reference, NoPrimary, EmptyActions, Pending and WidthModes stories; shared browser checks run against app and built Storybook hosts.                                                                                                  |

Public API and usage: [shared foundations](../ui/page-system-foundations.md).
Design authority: [handbook](../ui/page-pattern-handbook.md).
Tracking: [implementation plan](../implementation/plans/page-system-plan.md).

## Automated verification

Commands run from `apps`:

| Command/check                                                                                                                                                     | Result                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yarn vitest run --maxWorkers=1 --minWorkers=1`                                                                                                                   | 41 files, 384 tests passed. Existing React act warnings remain in unrelated tests.                                                                                    |
| `yarn vitest run src/components/layouts/page-system.test.tsx src/components/layouts/layouts.test.tsx src/lib/form-changes.test.tsx --maxWorkers=1 --minWorkers=1` | Final focused rerun: 3 files, 16 tests passed after the container-header correction.                                                                                  |
| `yarn check-types`                                                                                                                                                | Passed.                                                                                                                                                               |
| `yarn lint`                                                                                                                                                       | Passed. E2E sources checked separately with ESLint.                                                                                                                   |
| `yarn build`                                                                                                                                                      | Passed, including the final token/header changes. Existing Browserslist and bundle-size warnings remain.                                                              |
| `yarn build-storybook`                                                                                                                                            | Passed after the container-header correction. Existing missing addon-interactions, CJS, Browserslist, telejson eval and bundle-size warnings remain.                  |
| `yarn playwright test e2e/application-shell.spec.ts --workers=1 --reporter=list`                                                                                  | 10 existing shell checks passed as part of the initial combined shell/foundation run.                                                                                 |
| `yarn playwright test e2e/page-system.spec.ts e2e/role-editor-layout.spec.ts --workers=1 --reporter=list`                                                         | Final run: 9 passed, comprising 2 foundation checks and 7 existing role-layout checks.                                                                                |
| `yarn playwright test --config playwright.page-system-local.config.ts e2e/storybook/page-system.spec.ts --workers=1 --reporter=list`                              | 3 passed against the current built Storybook on port 6007. Temporary config was an exact copy of the checked-in Storybook config with only 6006 → 6007, then removed. |
| ESLint import-guard probe                                                                                                                                         | New direct/barrel `PageContainer` imports rejected; existing Users consumer allowed.                                                                                  |

Port 6006 was occupied by an existing Storybook development server. Verification
used a separate static preview instead of stopping it or trusting its build.
The final focused tests reran after the full suite because browser inspection
identified a header that still followed viewport columns inside a narrow container.
Header wrapping now follows available container space; the browser assertion
checks that actions sit below the current breadcrumb in that case.

## Contrast and visual checks

Calculated WCAG relative-luminance ratios from the current RGB tokens in
`apps/src/index.css`; the Ocean Blue palette was retained:

| Foreground / background tokens     | Ratio   | Minimum checked |
| ---------------------------------- | ------- | --------------- |
| foreground / background            | 14.30:1 | 4.5:1           |
| muted-foreground / background      | 5.78:1  | 4.5:1           |
| primary-foreground / primary       | 10.20:1 | 4.5:1           |
| primary-foreground / primary-hover | 4.87:1  | 4.5:1           |
| destructive-text / background      | 6.51:1  | 4.5:1           |
| ring / background                  | 4.87:1  | 3:1             |
| input / input-surface              | 3.08:1  | 3:1             |

App and Storybook screenshots cover a wide workspace, constrained container and
375px mobile layout. Browser assertions check no document horizontal overflow,
full breadcrumb labels, keyboard reveal/Escape, 16px mobile inputs, direct-to-menu
focus preservation, native links, disabled action guards, semantic no-op Save,
successful synthetic submission and last-field visibility above the sticky footer.
Existing role-layout tests cover 320/768/1280px layouts and reflow simulation;
these do not establish native browser zoom or a migrated role editor.

## Evidence boundaries and next work

- The Vite-only fixture and stories use synthetic local state; they add no product
  routes or backend writes. Browser automation used Chromium through Edge.
- Users/Access routes still use their existing compositions. Access editors adopt
  the semantic helper during PS-3; the shared helper alone changes no write policy.
- Shared shell tokens affect existing pages, but no SF surface is marked migrated.
  Unified User detail, role footer adoption, feature validation/recovery and future
  settings/content/dashboard/bulk examples remain in their assigned phases.
- These checks establish focused foundation behavior, not complete WCAG compliance,
  live authorization/Identity/database/concurrency acceptance, or Codex embedded
  preview behavior.
- Next phase: PS-2 Users reference journey, beginning with the Users list and
  feature-owned search/pagination/return-state behavior.
