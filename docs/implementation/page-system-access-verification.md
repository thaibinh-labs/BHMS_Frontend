# Access page-pattern migration verification

Date: 2026-10-10. Scope: PS-300–PS-308, SF-05–SF-11 and their related confirmations.
Previous work committed as `c0238ae`
(`feat(users): implement unified account and access page patterns`).
This Access implementation was committed as `6deb486`
(`feat(access): unify access page and editor patterns`).
Later dialog/shell refinements are recorded in
[remaining-surface verification](page-system-remaining-verification.md).

## Delivered behavior

- Global/Property Access lists and Roles share one fluid PageShell. Server-backed
  account search and pagination remain feature-owned; invalid pages, no matches
  and out-of-range pages have explicit recovery. Query changes preserve scope,
  reset pagination where appropriate and keep validated list return context.
- Property role creation is a page action with the shared Plus/`Tạo` preset.
  It appears only on the Roles tab with effective `access.roles.manage` at that
  Property. Global role creation remains unavailable.
- Legacy global User Access, Member and Role pages use one wide shell with
  Home → Access → task breadcrumbs, compact task identity and the shared back
  action. Breadcrumb ancestors remain plain links. Scope metadata remains on
  User/Member pages and stays hidden on Role pages, as previously requested.
- All long Access forms use one native sticky FormActionBar with Save/Cancel,
  measured space and accessible disabled reasons. Role name/status remain in
  content; the old sticky top-submit toolbar and its custom focus offsets are gone.
  Group → Module → Permission, local filters, selection counts, immutable role
  names, constant status label and permission-code visibility remain intact.
- Member/Role updates compare semantic permission sets against an accepted
  revision. Unchanged/reverted update submissions perform zero writes. Successful
  responses update the query cache and accepted baseline before follow-up reads.
  Only pristine editors follow a newer read; dirty drafts retain their values and
  revision and block stale submissions until explicit recovery.
- Cancel discards only its editor's draft through the existing unsaved-change
  guard. It cannot clear conflict, forbidden or uncertain-result protections.
  Persistent recovery stays available after a notification expires; successful
  writes with failed refreshes stay committed and are never replayed.
- Creation and explicit membership removal remain independent of unchanged
  update Save. An uncertain create keeps non-secret input and requires checking
  the list before a new request. A committed create with failed refresh remains
  recoverable before opening the created role, preventing duplicate creation.
- Removal confirmation names the Property, target identifier and effect. A
  committed removal excludes only that now-absent member document from follow-up
  reads; actor/context authorization still revalidates. Successful revalidation
  returns to the validated scoped list. Failed revalidation retains recovery and
  blocks both update and removal replay.
- Role deactivation confirmation explicitly describes membership **and additional
  grant removal**, and that reactivation does not restore them. Existing lifecycle,
  readability, protected Owner, direct-self, complete permission-ceiling and
  indirect-self checks remain feature/backend-owned.
- Narrow Property-switcher labels truncate within their control, preserving the
  full accessible name and option labels. No new capability, endpoint, route,
  runtime migration ID or authorization policy was introduced.

## Ownership

| Owner | Responsibility |
| --- | --- |
| `features/access/components/access-page.tsx` | Feature composition of PageShell, validated back action and scope metadata. |
| `access-list.tsx` | Global/Property discovery, server search/page, tab eligibility and contextual creation. |
| `user-editor.tsx` | Shared global UserAccessPanel and complete-replacement writes, reused by Users and legacy Access. |
| `member-editor.tsx`, `role-editor.tsx` | Domain eligibility, preflight, revisions, confirmations, write/cache acceptance and recovery. |
| `features/access/lib/access-form-state.ts` | Feature-owned semantic revision baselines and dirty/pending registration for Member/Role. |
| `components/layouts` | Presentation, semantic headings, action placement and sticky/focus geometry; no authorization. |
| `lib/operation-feedback.ts` | One notification per outcome; `afterSave()` reports whether follow-up reads succeeded. |

AccessFrame, BackToAccess and EditorActions were removed after their final consumers
migrated. The deprecated PageContainer import allowlist no longer includes Access.
Audit and other existing consumers remain for PS-4. Catalog responsibilities and
backend contracts are unchanged.

## Verification

Commands run from `apps`, using synthetic MSW data and Microsoft Edge through
the existing Playwright Chromium project.

| Check | Result |
| --- | --- |
| `yarn check-types` | Passed. |
| `yarn lint` | Passed. |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | 401 tests across 41 files passed. |
| Final focused Access/administration/operation-feedback unit run | 50 tests passed after removal-flow refinement. |
| `access-integration.spec.ts` | 15 passed: global/delegated flows, lifecycle, conflict, direct-self/global denial, context navigation and long Property labels. |
| `access-patterns.spec.ts` | 15 passed: single shell, query returns, contextual creation, no-op/revert/cancel, committed/uncertain recovery, removal, list states, Member focus and lifecycle effects. |
| `role-editor-layout.spec.ts` | 7 passed: invalid-field focus, scope visibility, filters/group restoration, one footer, 44px targets, no page overflow and focused controls above the footer. |
| `users-workspace.spec.ts` | 13 passed: independent Account/Access drafts, saves, revisions, tab history, sibling blocking, authorization, onboarding and responsive layout. |
| `yarn build` | Passed. |
| `yarn build-storybook` | Passed; no new Access-specific Storybook browser acceptance claimed. |
| Source/docs checks | Obsolete Access consumers absent; checklist/surface evidence reconciled; local links and `git diff --check` pass. |

Final application browser coverage: **50 passing tests**. Role viewport coverage
includes 320, 768 and 1280 CSS pixels, plus 1280px at equivalent 200% reflow
(640 × 400 CSS viewport). This is reflow coverage, not a native browser-zoom claim.
Member footer/focus checks cover 320 and 1280px; existing long-label checks cover
375/768/1024/1440px with light and legacy dark preferences. Screenshots of narrow
Member/Role footers and desktop Role layout were visually inspected.

An early browser run returned to login during source editing; it was rerun after
freezing source. One unit run under concurrent browser/build
load exceeded the role-create navigation wait. Its explicit transition assertion
now allows five seconds; the serial suite and final focused run passed. No API
retry or production authorization behavior was weakened to address test timing.

## Evidence boundary and next phase

These results establish source, unit, synthetic browser and build behavior. They
do not establish live Identity, PostgreSQL, audit, transaction/concurrency or
authorization acceptance, full WCAG conformance, native 200% zoom or Codex embedded
preview behavior. Existing test act warnings, Browserslist/bundle-size warnings,
Storybook addon/CJS/font/eval warnings remain separate from passing checks.

SF-05–SF-11 are Done with EV-007. SF-22–SF-24 are In progress because the remaining
guards/security dialogs/shared overlay checks belong to PS-4. SF-12–SF-26 and future
examples are not completed by this migration. PS-4 is next.
