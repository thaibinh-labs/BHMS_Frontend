# Users reference journey verification

Date: 2026-10-10. Scope: PS-200–PS-208, SF-01–SF-04.
Foundation checkpoint: `17ea746` (`feat(ui): implement shared page and form foundations`).
Implementation checkpoint: `c0238ae` (`feat(users): implement unified account and access page patterns`).

## Delivered behavior

- Users list uses a fluid PageShell, page-scoped creation and content-scoped server
  search/pagination. Invalid page, no matches and out-of-range states have explicit
  recovery. Existing global authorization and validated list return state remain.
- Four-step onboarding uses a narrow PageShell and native shared form footer.
  Validation, role preflight, review, one atomic final write, secret clearing and
  explicit recovery after an uncertain result remain feature-owned.
- User detail uses one wide PageShell and entity identity. Account is read-first;
  its two-field profile edit stays inline so drafts survive tab changes. Existing
  status/password dialogs retain separate writes and security semantics.
- Access content is extracted into `UserAccessPanel`, reused by the Account/Access
  workspace and legacy global Access URL. Its authorization, assignment validation,
  Owner/self protections and endpoint remain owned by `features/access`.
- Both tab panels stay mounted. Inactive panels are hidden and native-inert;
  submit handlers also reject inactive submissions. Only the active panel exposes
  its footer. Security/confirmation portals are closed while their tab is inactive.
- `isUserTabNavigation` exempts only an actual Account/Access tab change on the same
  global user URL with all other query parameters and hash unchanged. Leaving the
  entity/scope still uses the dirty/busy navigation guard and native unload warning.
- Each editor keeps its own accepted revision and semantic baseline. A successful
  independent write advances the shared target revision. Pristine siblings adopt
  authoritative reads; dirty siblings retain their draft and block until explicit
  reload. Pending preflight/write and failed revalidation block sibling writes.
  Retained security dialogs also block obsolete revisions after history navigation.
- Unchanged/reverted updates send zero writes. Cancel discards only its owning
  draft; it cannot clear conflict/unknown-outcome guards. A committed write with a
  failed refresh stays committed and offers revalidation instead of replaying it.
- Shared breadcrumb roots show Home with accessible name `Trang chủ`. Common page
  actions use shared ArrowLeft/Plus presets and short visible labels `Quay lại` /
  `Tạo`. Full labels remain accessible names and overflow text. Icons are
  decorative; measured action layout includes their width and retains 44px targets.

## Ownership and reuse

| Owner                                        | Responsibility                                                                                      |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `features/users/components/user-detail.tsx`  | Authorized entity identity, tab URL, mounted panels, target revision and sibling busy coordination. |
| `account-panel.tsx`, `account-action.tsx`    | Profile/status/password commands and their accepted revisions; account recovery.                    |
| `features/access/components/user-editor.tsx` | Shared global Access form, semantic projection, access query/write/validation and recovery.         |
| `features/users/lib/user-navigation.ts`      | Validated Users/Access global returns and exact tab navigation predicate.                           |
| `components/layouts/page-actions.tsx`        | Reusable back/create presentation; features supply destinations and task-specific full names.       |
| `lib/unsaved-changes.tsx`                    | Mounted navigation-preservation registration; existing discard/busy/unload guards.                  |

The shared layout does not resolve authorization or combine endpoint writes.
At this checkpoint the legacy SF-08 route reused the form; its framing and the
Member/Role migration were still pending. The subsequent
[Access verification](page-system-access-verification.md) records their delivery.

## Verification record

Commands run from `apps`; tests use synthetic MSW data.

| Check                                                                 | Result                                                                                                |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `yarn vitest run --maxWorkers=1 --minWorkers=1`                       | 41 files, 399 tests passed.                                                                           |
| Users workflow + workspace Playwright files                           | 22 browser tests passed: nine existing workflows and thirteen workspace/recovery/layout scenarios.    |
| Access integration + page-system Playwright files                     | 17 browser tests passed.                                                                              |
| Administration foundation Playwright file                             | Five browser tests passed.                                                                            |
| Storybook page-system + Users reference files                         | Four browser tests passed, using static preview on port 6007 to preserve the existing port 6006 host. |
| `yarn check-types`, `yarn lint`, `yarn build`, `yarn build-storybook` | Passed. Production build also runs TypeScript.                                                        |
| Targeted E2E ESLint                                                   | Zero errors; existing workflow warnings remain.                                                       |
| Formatting, diff whitespace, checklist and documentation links        | Checked.                                                                                              |

The workspace browser scenarios cover independent saves; both dirty sibling
directions; pristine adoption; semantic no-op/revert; cancellation; inactive
programmatic submit; browser-history tabs; route discard; failed refresh; lost
authority; uncertain creation; validated returns; legacy/delegated restrictions;
pending Access preflight; retained stale security dialog; list recovery; and
375px/1440px reflow. Existing workflows cover onboarding validation, lifecycle,
password/self restrictions and stale-response handling.

The read-first Storybook example uses the production `AccountFacts` renderer with
synthetic data and no session or transport. Narrow and desktop workspace screenshots
are generated under ignored `apps/test-results/users-final`; Storybook screenshots
are under ignored `apps/test-results/storybook`. They contain no entered passwords.
Visual review covered the narrow Account and long Access forms, desktop Account
form and narrow read-first Storybook reference. Full-page sticky captures can show
the footer at its viewport position within the longer screenshot.

## Evidence boundary and next phase

Follow-up breadcrumb refinement: ancestor destinations, including Home, now use
plain links. The intermediate overflow menu was removed; long trails wrap and the
current page remains text. Seven layout unit tests, two app browser checks and
targeted ESLint passed after this refinement. This supersedes the historical
foundation collapse/reveal behavior; page action buttons remain separate.

These are source, unit, synthetic browser and build results. They do not establish
live Identity, PostgreSQL, authorization enforcement, audit, transaction/concurrency
acceptance, full WCAG conformance or Codex embedded-preview behavior. No backend/API
contract changed. Existing Browserslist, bundle-size, Storybook addon/CJS and test
environment warnings do not invalidate the passing checks.

The subsequent Access migration reuses this panel and the shared contracts while
preserving DEC-074 Property authority, protected Owner/self rules and independent
removal. Its evidence is recorded separately in Access verification.
