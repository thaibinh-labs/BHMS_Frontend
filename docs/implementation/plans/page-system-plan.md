# BHMS Page System: Detailed Implementation Plan and Tracking Checklist

- **Date:** 2026-10-10
- **Version:** 1.5
- **Status:** Complete for the current-surface rollout and basic validation scope (2026-10-11). PS-5 and extended PS-6 work are explicitly deferred.
- **Scope:** All current frontend surfaces and basic validation. Future examples/enforcement and extended acceptance are deferred by the 2026-10-11 scope adjustment.
- **Application:** `apps` (React 18, Vite, TypeScript, Tailwind 3, Radix).

## 1. Purpose and how to use this plan

Create one consistent page framework with composable content patterns. Navigation,
page identity, action placement, spacing, responsiveness, editing behavior, and
feedback must be predictable across BHMS. Content remains appropriate to the task:
a list, detail, form, dashboard, or reading page must not be forced into the same
internal layout.

This file is the execution and tracking record for the agreed redesign. Checked
tasks identify delivered work; excluded tasks remain explicitly deferred.
[DESIGN.md](../../DESIGN.md) and the [page-pattern handbook](../../ui/page-pattern-handbook.md)
now publish the target contract. The [token reference](../../ui/ui-token-reference.md)
distinguishes current runtime values, and the [coverage manifest](../../ui/page-surface-inventory.md)
maps every destination. See [PS-0 verification](../../evidence/page-system-ps0-verification.md) and
[foundation verification](../../evidence/page-system-foundations-verification.md) and
[Users verification](../../evidence/page-system-users-verification.md) and
[Access verification](../../evidence/page-system-access-verification.md).

### 1.1 Tracking rules

1. Use the task IDs in section 9 as the authoritative implementation checklist.
2. Change a task to `[x]` only after its stated acceptance criteria are satisfied.
3. Record the relevant commit/PR, tests, observations, and limitations in section 12. A checkbox without evidence does not establish verification.
4. Maintain the phase status table and surface migration table as work progresses.
5. Record blockers with their affected task IDs and an actionable unblock step.
6. Use `Not applicable` only with a reason; do not check excluded work as completed.
7. Keep source, mock, browser, and live-backend evidence distinct.
8. Recheck the working tree and source before each phase. Preserve unrelated edits.

Allowed phase/surface statuses: `Not started`, `In progress`, `Blocked`, `Done`,
and `Not applicable`. Deferred work is `Not applicable` to this closed scope,
with its original unchecked task retained for future implementation. Keep a phase `In progress` when independent tasks can still
advance; a blocked task does not necessarily block the entire phase.

### 1.2 Definition of completion

The rollout is complete under the user's 2026-10-11 scope adjustment when:

- All 26 current surfaces retain the PS-0 through PS-4 implementation evidence.
- Basic type, lint, serial unit/integration, and application-build checks pass.
- Documentation is organized for future work, local links are checked, and the
  final diff has no whitespace errors.
- The closure record identifies deferred work without claiming it was implemented
  or tested.

PS-5 is excluded in full. New browser/Storybook runs, actual zoom/assistive
technology acceptance, live acceptance, compatibility-wrapper removal, and a
comprehensive code review are deferred. Existing evidence remains historical.
This closes the implementation plan for the agreed scope; it does not certify
production deployment or completion of the original future-adoption program.

See [the closure record](../../evidence/page-system-completion-verification.md).

## 2. Confirmed decisions and scope boundaries

### 2.1 Confirmed user decisions

| ID    | Decision                           | Implementation consequence                                                                                                               |
| ----- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| PD-01 | Full visual redesign               | Rebuild page composition, hierarchy, density, and controls; retain the recognizable BHMS identity.                                       |
| PD-02 | Calm enterprise blue               | White operational workspace, restrained blue, readable compact data, limited elevation, and minimal motion.                              |
| PD-03 | Selective workflow redesign        | Improve navigation and editing surfaces where the audit identifies concrete friction.                                                    |
| PD-04 | Current and future page families   | Migrate all existing surfaces and specify reusable future patterns; do not deliver all future business modules.                          |
| PD-05 | Breadcrumb-first page identity     | Avoid repeated generic title bands; retain a semantic heading and useful entity identity.                                                |
| PD-06 | Hybrid editing                     | Read-first detail, page forms for complex work, dialogs for bounded tasks, and independent section saves when endpoints are independent. |
| PD-07 | Unified global user detail         | Account and Access tabs share one global user workspace while keeping separate feature and write ownership.                              |
| PD-08 | Sticky footer for long forms       | Standardize one form action footer; short forms keep actions inline.                                                                     |
| PD-09 | Documentation and code enforcement | Ship canonical stories, page generation, checklist, and focused CI checks.                                                               |

### 2.2 Relationship to existing plans

The presentation decisions above supersede two earlier presentation rules when
this rollout implements them:

- [Administration plan](administration-modules-plan.md): the earlier instruction
  to keep access editing outside account detail changes to a unified workspace.
  Account and Access still own separate workflows, policies, and endpoints.
- [Current UI contract](../../ui/ui-token-reference.md): titleless framing changes to
  breadcrumb-first framing with one semantic page heading; the role editor's
  top submission toolbar changes to the common long-form footer.

Do not interpret this as approval to change backend policy, combine writes, expose
additional Owner mapping capabilities, or activate unavailable modules. Update
these older documents only alongside the relevant migration, preserving historical
evidence rather than rewriting it as though the new design already existed.

### 2.3 Included

- Application shell presentation, page navigation, breadcrumbs, browser titles,
  content widths, action organization, and shared responsive behavior.
- Users list, account detail, guided creation, global access, delegated membership,
  role list/create/edit, and account/password dialogs.
- Audit unavailable state, module placeholders, authorization states, startup,
  login, 404, and application error recovery.
- Contracts and synthetic examples for List, Detail, Form, Wizard, Settings,
  Static Content, Dashboard, Bulk Actions, and State patterns.
- Shared components, documentation, meaningful verification, generator support,
  and CI adoption checks.

### 2.4 Excluded

- New backend APIs, database migrations, authorization policy changes, or a new
  authentication/session architecture.
- Property/Building/Floor mutation delivery, tenant/contract/billing modules,
  production dashboards, Audit history retrieval, or production settings APIs.
- Unsupported bulk mutations, export, account deletion, invitations, recovery,
  session inventory, automatic saving, or multi-endpoint transactional Save.
- React/Tailwind/framework upgrades, replacing Radix with another design system,
  adding a dark theme, or adding chart/animation packages without a real need.
- Resolving the separate protected Owner mapping/recovery policy question.

## 3. Baseline audit and evidence boundaries

### 3.1 Source baseline

PS-0 refresh: HEAD `aa22151`, 2026-10-10. The only pre-existing working-tree
change was this untracked plan. Source assumptions below remain the initial
comparison baseline; PS-0 corrects Users catalogue availability and adds typed
target page registrations. Runtime still lacks the proposed PageShell, unified
User tabs, semantic Access no-op support and common sticky footer. The refreshed
manifest explicitly includes session/provider recovery and SF-26 shell overlays.

PS-1 refresh: checkpoint `4c58405`, 2026-10-10. Shared PageShell, action/form
components, semantic form helpers and foundation tokens now exist. The table
below retains the initial audit baseline; unified Users and production Access
no-op/footer migration remain pending. See [foundation verification](../../evidence/page-system-foundations-verification.md).

PS-2 refresh: foundation checkpoint `17ea746`, 2026-10-10. Users now uses shared
page composition and mounted Account/Access tabs with semantic no-op protection,
independent writes and shared revision recovery. Member/Role and remaining Access
framing remain pending PS-3. See [Users verification](../../evidence/page-system-users-verification.md).

PS-3 refresh: Users checkpoint `c0238ae`, 2026-10-10. Global/Property Access lists,
legacy user editor, Member and Role editors now use one shared page composition.
Long editors use one sticky footer; semantic no-op guards, revision/draft recovery
and separate scoped removal retain feature-owned authority. See
[Access verification](../../evidence/page-system-access-verification.md). The audit table below
remains the historical planning baseline.

The source was inspected during planning and rechecked when preparing this file.
The working tree was clean before this documentation addition.

| Area               | Current evidence                                                                                                         | Required response                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Architecture       | Feature-based React/Vite app, React Query, RHF/Zod, Radix, MSW, Vitest, Storybook, Playwright.                           | Retain architecture and layer boundaries.                              |
| Page frame         | `PageContainer` accepts breadcrumbs and arbitrary action nodes; no width-mode or required page-title contract.           | Introduce `PageShell` and migrate through one temporary adapter.       |
| Access frame       | Route renders breadcrumbs outside `AccessFrame`; feature frame adds scope and content padding.                           | Give one page shell ownership of navigation and gutters.               |
| Users framing      | Module breadcrumb plus generic visible title; detail/create do not have full entity/task trails.                         | Add accurate task/entity breadcrumbs and compact useful identity.      |
| Actions            | User creation shares search toolbar; role form submits from a sticky top toolbar; other editors use footers.             | Standardize page, content, item, and form scopes.                      |
| Account detail     | Stacked account/access/security/metadata panels; access editing uses another route.                                      | Build the unified workspace and reduce repeated chrome.                |
| Change tracking    | Account profile compares meaningful values; Access editors use RHF `isDirty` without equivalent no-op submission guards. | Introduce semantic update comparison and zero-write guards.            |
| Revision recovery  | Shared conflict/revalidation feedback exists; editor-local behavior requires normalization.                              | Preserve drafts and block stale writes until explicit recovery.        |
| Browser metadata   | Login title persisted after admin navigation in the previous mock browser review.                                        | Make page title ownership explicit.                                    |
| Route availability | Users has working screens despite unavailable catalogue metadata; six operational/report entries remain placeholders.    | Reconcile metadata with actual behavior without enabling placeholders. |
| Shared UI          | Existing tables, filters, states, notifications, dialogs, and unsaved-change support.                                    | Adapt established components rather than duplicate them.               |
| Adoption           | Component generator exists; page-pattern generator and route-pattern checks do not.                                      | Add targeted enforcement.                                              |

Key source references:

- [Router](../../../apps/src/app/router.tsx) and
  [route catalogue](../../../apps/src/app/route-catalog.ts).
- [Page frame](../../../apps/src/components/layouts/page-container.tsx),
  [app shell](../../../apps/src/components/layouts/app-shell.tsx), and
  [layout tests](../../../apps/src/components/layouts/layouts.test.tsx).
- [Users route](../../../apps/src/app/routes/app/users.tsx),
  [user detail](../../../apps/src/features/users/components/user-detail.tsx), and
  [user creation](../../../apps/src/features/users/components/user-create.tsx).
- [Access route](../../../apps/src/app/routes/app/access.tsx),
  [Access composition](../../../apps/src/features/access/components/access-common.tsx),
  and [editor actions](../../../apps/src/features/access/components/editor-form.tsx).
- [Semantic tokens](../../../apps/src/index.css),
  [Tailwind mapping](../../../apps/tailwind.config.cjs), and
  [operational UI contracts](../../ui/operational-ui-contracts.md).

### 3.2 What has and has not been verified

- Previous planning-turn checks: `yarn check-types` and `yarn lint` passed.
- Previous browser review: representative Users and Access screens using an
  isolated mock-backed development session, without business-data mutations.
- This document-writing task refreshes source facts and validates the artifact.
  It does not rerun application tests or prove the proposed implementation.
- No live authorization, Identity, audit persistence, database, or concurrency
  guarantee is established by this document or the mock browser review.

## 4. Visual and page-shell standard

### 4.1 Design read

Reading this as an operational administration application for BHMS staff and
administrators, using calm enterprise blue, compact readable information, and
predictable task-oriented interactions.

Design dials: `DESIGN_VARIANCE = 3`, `MOTION_INTENSITY = 2`,
`VISUAL_DENSITY = 7`.

The requested `design-taste-frontend` skill supplies applicable audit and visual
consistency principles. Its declared exclusions cover admin panels, tables, and
multi-step forms. Marketing heroes, decorative imagery, scroll choreography, and
marketing-specific content limits do not apply to these operational patterns.
Use applicable UI/UX Pro Max guidance and existing project contracts for them.

### 4.2 Foundation values

| Concern       | Target standard                                                                                                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Theme         | One light theme with white workspace; supporting surfaces use semantic neutral or restrained blue tokens.                    |
| Identity      | Retain BHMS logo and `#023E8A` primary identity; preserve semantic status roles.                                             |
| Typography    | System sans stack; 14/21px operational text; 17/24px section headings; 20/28px entity identity; 12/18px supporting metadata. |
| Mobile inputs | 16px text and 44px field height.                                                                                             |
| Header        | 64px global header; content and sticky offsets consume the same token.                                                       |
| Navigation    | 240px expanded and 72px collapsed rail; existing mobile drawer below 1024px.                                                 |
| Gutters       | 16px below 640px; 24px from 640px; 32px from 1024px.                                                                         |
| Spacing       | Reuse the established 4/8/12/16/20/24/32/36/48px scale; use named semantic utilities.                                        |
| Shape         | Reuse 2/4/6/8/12px detail/supporting/control/panel/overlay hierarchy.                                                        |
| Controls      | 40px desktop fields; 44px narrow fields, frequent actions, icon controls, and menu targets.                                  |
| Tables        | Minimum 56px body rows, expanding for content; semantic table structure and labelled keyboard-scroll region.                 |
| Elevation     | Ordinary content uses spacing and borders; restrained shadows belong to floating overlays.                                   |
| Motion        | Existing fast/standard 150/200ms transitions for feedback; respect reduced motion.                                           |

The existing brand and status values are the default color inputs. Any adjusted
value must have one named semantic token, documented consumers, and measured
contrast evidence. Do not spread palette literals through features.

`apps/src/index.css` owns values; `apps/tailwind.config.cjs` exposes utilities.
Shared components own variants; features own business composition.

### 4.3 Page structure and ownership

```text
AppShell: global header, navigation, one main landmark
  PageShell: title semantics, breadcrumb trail, optional page actions, gutters
    Optional compact entity/task identity
    Page content pattern
      Sections and local toolbars
      Content and state surfaces
      Form action footer when applicable
```

- Render one page shell per terminal page or blocking route state, never an outer
  page frame plus a nested feature page frame.
- `AppShell` owns the `main` landmark. `PageShell` must not add another `main`.
- `PageShell` requires a title, sets browser metadata, and owns one `h1`.
- List and ordinary state pages use a visually hidden heading. Detail pages show
  the entity name as a compact heading; create pages may show a compact task name.
- Entity status, scope, identifiers, and supporting facts accompany identity only
  where they help users distinguish the target. Avoid repeated scope banners.
- Features supply dynamic titles and actions from their loaded data. Shared
  components do not fetch entity identity or decide authorization.
- Auth, startup, and full-page recovery use dedicated shells with the same tokens
  and semantic-heading rules. The root redirect has no content-shell requirement.

### 4.4 Public component contracts

The shared core below is implemented in PS-1; [foundation usage](../../ui/page-system-foundations.md)
describes the concrete APIs. `BulkActionBar` remains a PS-5 contract. Feature
composition and route adoption remain assigned to later phases.

| Component/type      | Contract                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `PageShell`         | Required `title`; `breadcrumbs`; optional `actions`; `contentWidth`; `headingPresentation` (`hidden` or `compact`); children. |
| `PageBreadcrumb`    | Ordered plain ancestor links; current item semantics; Home icon; complete labels wrap without buttons or overflow menus.      |
| `PageActionBar`     | Presentation of page-scoped link/command descriptors; no form fields or business authorization.                               |
| `ContentActionBar`  | Local search/filter/control slots and actions; does not own URL parsing, fetching, or domain filtering.                       |
| `FormActionBar`     | Native form submit association, cancel behavior, pending state, unchanged/blocked reason, and inline/sticky placement.        |
| `PageSection`       | Semantic heading, optional concise help and local actions, section content, and optional section state.                       |
| `EntitySummary`     | Presentational identity/status/metadata slots; no entity lookup or policy.                                                    |
| `BulkActionBar`     | Selected count, clear-selection callback, resolved actions, and status; no mutation orchestration.                            |
| `PagePattern`       | `list`, `detail`, `form`, `wizard`, `settings`, `content`, `dashboard`, or `state`.                                           |
| Route page metadata | Pattern, shell policy, and static fallback title; dynamic entity titles come from features.                                   |

Use typed link/command action variants rather than an `onClick` callback for
everything. A descriptor includes a stable ID, label, optional icon, priority,
tone, resolved visibility, disabled reason, and pending state. Navigation renders
as a router link; commands render as buttons. Saves use native form submission
through `FormActionBar`, including a `form` attribute when outside the form node.

`PageContainer` becomes a temporary adapter for existing consumers. Do not allow
new page consumers of it. Remove it after runtime, test, and story migration.

### 4.5 Content widths

| Mode            | Width                                                  | Default consumers                           |
| --------------- | ------------------------------------------------------ | ------------------------------------------- |
| `fluid`         | Full available workspace, without page-level overflow. | Lists and dashboards.                       |
| `wide`          | Maximum 1280px, centered inside shared gutters.        | Details and multi-section workspaces.       |
| `narrow`        | Maximum 768px, centered inside shared gutters.         | Focused forms and settings.                 |
| Reading content | Approximately 72ch inside the selected page width.     | Static documentation and long-form content. |

Navigation and content share the same outer gutters. A narrow form may be
centered inside the page without duplicating the page navigation or padding.

### 4.6 Breadcrumb and responsive rules

- Include the actual parent list and current entity/task; preserve validated
  return context rather than guessing from browser history.
- On list pages the current breadcrumb names the list. On detail/create pages the
  list is a link and the current item identifies the entity or task.
- Breadcrumb ancestors use plain links; Home uses an icon link. Long trails and
  complete current labels wrap instead of using buttons, overflow menus or truncation.
- Use available container width for action reflow; viewport width alone is not
  sufficient when navigation collapses or content is constrained.
- Tables may scroll inside their labelled region. The entire page must not scroll
  horizontally, and identity/status/row actions remain reachable.
- Scroll padding and sticky offsets must account for headers, footers, safe areas,
  and notifications. Focused controls must remain visible.

## 5. Action system and interaction rules

### 5.1 Scope and placement

| Scope   | Placement                                                          | Examples                                                   |
| ------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Page    | Beside breadcrumb navigation; reflow to its own row when needed.   | Create user, edit entity, navigate to a related workspace. |
| Content | Above the affected table, chart, or section.                       | Search, filter, reset, supported export.                   |
| Item    | Named row/card link, direct action, or item overflow.              | View account, edit one item, remove one assignment.        |
| Bulk    | Beside the selected dataset; visible only for a nonzero selection. | Configure an operation on selected records.                |
| Form    | One inline or sticky form footer.                                  | Save, cancel, previous/continue/final submit.              |

Back-to-list navigation belongs near page navigation. Cancel editing belongs to
the form and discards only the relevant editor's draft after confirmation when
needed. These actions must not silently substitute for one another.

### 5.2 Resolution and overflow

1. Features resolve capability/state visibility and availability before rendering.
2. A group has zero or one primary. Validate multiple primaries in development
   and tests rather than arbitrarily selecting a winner.
3. Preserve declared action order. Show the primary and at most one secondary
   directly when they fit; lower-frequency actions belong in overflow.
4. Use available-width measurement, including action label widths, to move
   secondary actions into overflow. Reflow the primary before clipping it.
5. Avoid unnecessary one-item menus when a safe direct action fits. Explicit
   overflow-only intent and destructive grouping take precedence.
6. Destructive tone is independent of priority. Separate destructive menu items
   with a semantic group/separator and confirm according to actual consequences.
7. Responsive relocation must retain one interactive representation per action,
   stable focus, and keyboard access. Hidden measurement nodes cannot be focusable
   or exposed as duplicate actions to assistive technology.

No action-count rule may hide a critical task purely because a third button
exists. Do not force a primary action onto read-only pages.

### 5.3 Availability and feedback

- Hide unauthorized actions; do not imply that client-side hiding provides backend
  authorization. The backend independently enforces policy.
- When permission exists but a business prerequisite is missing, disable the
  action with an accessible reason near the action or in its description.
- Use icons with short text for important actions. Icon-only controls require
  meaningful labels and keyboard-accessible tooltips.
- Pending commands prevent repeat invocation. A spinner does not replace the
  action's accessible name or the form's status.
- Use existing shared notification behavior for transient feedback. Blocking
  errors, conflicts, and required recovery remain in the page after toast expiry.
- Risky operations show target identity, scope, effect, and confirmation. Do not
  introduce a confirmation for every ordinary reversible action.

## 6. Content-pattern specifications

### 6.1 List

- Use `fluid` width: page navigation/actions, optional tabs, content toolbar,
  results, then pagination.
- Keep creation in page actions. Search/filter/sort operate on the content region.
- Reuse `DataTable`, `OperationalFilters`, pagination, and status primitives where
  their contracts fit; do not create a parallel table/filter API.
- Features map URL state to supported API parameters. Changing owned filters
  resets the page and preserves unrelated query parameters.
- Distinguish empty dataset, no results, invalid/out-of-range page, initial load,
  and background refresh. Keep existing results during safe refresh where possible.
- Preserve search/page/context on list-to-detail-to-list navigation. Avoid detail
  fetches per row and unsupported current-page-only filtering.
- Each list records its essential columns, narrow-screen strategy, accessible
  table name, and labelled row-action keyboard path.

### 6.2 Detail

- Use `wide` width with a compact entity name, status, and essential identity.
- Prefer semantic description lists for read-only facts. Disabled inputs must not
  serve as the default presentation of display-only data.
- Use sections or URL-backed tabs for distinct responsibilities. Do not turn
  every field group into a nested bordered card.
- Show important current facts first; move technical/historical metadata into a
  quieter section or disclosure.
- Short changes use bounded dialogs; complex edits use the appropriate form
  pattern. Preserve separate writes where the contract has separate commands.
- Retain target identity and recovery navigation in missing/forbidden states
  without exposing data the user can no longer access.

### 6.3 Form

- Use `narrow` width for focused forms; `wide` for permission or multi-section
  editors. Labels are visible above controls, with helper/error text associated.
- Each form has one submit boundary and one action bar. Do not duplicate the Save
  button at both the top and bottom.
- Short forms use inline actions. Long forms, including Access editors, use the
  common sticky footer with layout space reserved for its full height.
- Business dirty state comes from normalized editable values, not RHF `isDirty`
  alone. See section 7 for the shared comparison and recovery contract.
- Validation identifies the field and how to repair it. Focus the first invalid
  target or an actionable summary, keeping it clear of sticky elements.

### 6.4 Wizard

- Show named steps, the active step, and an accessible progression state.
- Validate before advancing; preserve non-secret values on backward navigation.
- Show a review before final submission. Clearly identify the final write action.
- Keep onboarding as one final atomic request; do not save partial account state
  at intermediate steps.
- Passwords never appear in review, URL state, logs, evidence screenshots, or
  persistent browser storage. Preserve current secret-clearing semantics.
- Handle duplicate, field-specific, authorization, rate-limit, and uncertain
  outcomes through explicit repair. Never automatically retry an uncertain create.

### 6.5 Settings

- Use grouped sections and local navigation, with global/Property scope explicit.
- Each independently persisted group owns its Save, dirty state, and recovery.
- Prefer explicit submission for consequential changes; no page-wide Save across
  independent endpoints and no implicit sensitive autosave.
- Show effective values and override/source information only when a real domain
  contract supplies them. Do not invent inheritance semantics.
- Prove the pattern through synthetic stories, without adding a production
  settings route or unsupported configuration writes.

### 6.6 Static content

- Use reading width, semantic headings, accessible links, and readable lists/tables.
- Provide local contents navigation for long documents; anchors account for
  sticky UI. Do not add a contents panel to short content unnecessarily.
- Use the existing safe-rendering boundary for rich text. Do not allow arbitrary
  untrusted HTML to bypass sanitization.
- Editing, printing, downloading, or exporting appears only where supported.

### 6.7 Dashboard

- Use `fluid` width and a content toolbar for scope, time period, and refresh.
- Organize metrics around operational questions rather than a mandatory grid of
  identical cards. Display units, period, scope, and freshness when available.
- Each independent region owns loading, empty, error, and retry presentation;
  failure of one region does not blank the entire dashboard.
- Charts must offer meaningful labels and an accessible textual/tabular alternative
  when they carry information. Never rely on color alone for state or comparison.
- Feature contracts determine aggregation, timezone, currency, and permissions.
  A shared dashboard layout must not fabricate these rules or client aggregates.
- Provide synthetic stories and slots; no new production dashboard queries or
  chart library is required by this rollout.

### 6.8 State and recovery

- Reuse existing state surfaces with page/section-specific presentation.
- Define initial loading, empty, no results, not found, forbidden, unavailable,
  recoverable errors, and stale-data recovery only where relevant.
- Give useful next steps without exposing internal stack traces, raw server
  problem details, or speculative business claims.
- Unavailable Audit/module pages must remain honest about their capability; no
  fabricated history, metrics, business records, or unsupported API requests.
- Auth/startup/full-page recovery use dedicated shells, with appropriate titles,
  keyboard access, focus, and retry behavior.

### 6.9 Bulk actions

- Show the bar only when `selectedCount > 0`; include count and clear selection.
- Feature-owned stable IDs define selection. Never interpret a page checkbox as
  selecting unseen pages without an explicit supported mechanism.
- For the initial pattern examples, use current-page selection and clear it when
  dataset/scope/filter/page changes, so hidden records are not silently targeted.
- A consequential operation follows select, configure, review, confirm, result.
  Feature logic handles eligibility, authorization, partial success, and retries.
- This rollout adds presentation and synthetic examples only. Current production
  lists do not gain unsupported bulk mutation controls.

## 7. Editing, authorization, and unified user-workspace rules

### 7.1 Semantic change detection

Introduce a shared comparison helper/hook usable by RHF and controlled editors.
The feature provides the projection; the helper does not infer domain semantics.

- Compare editable business values against the last authoritative accepted baseline.
- Exclude revision tokens, UI labels, feedback state, and audit-reason-only changes
  from update eligibility. Reasons still participate in discard protection.
- Normalize only according to existing contract semantics, such as trimmed names
  and order-insensitive capability sets. Do not drop explicit grants merely because
  they overlap with a role's grants.
- Compare Property assignments by stable identity without treating display order
  as a business mutation unless the contract makes order meaningful.
- Disable unchanged Save with accessible `Không có thay đổi`; guard the submit
  path before any command/authority request that could lead to a write.
- A change followed by a semantic revert becomes unchanged and produces zero writes.
- Accept a new baseline only after a successful authoritative response or an
  explicit user-approved reload. Background reads do not replace a draft.
- Keep create and explicit removal commands separate from update no-op detection.

### 7.2 Revision and failure behavior

| Situation                            | Required behavior                                                                            |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| Pending write                        | Disable repeat submission and protect navigation; retain a clear pending label.              |
| Field validation                     | Retain values, identify errors, focus the appropriate target.                                |
| Concurrency conflict                 | Retain draft and expected revision; block further writes until explicit reload/recovery.     |
| Background refresh                   | Preserve dirty values and their revision; update only safe pristine presentation.            |
| Successful write                     | Accept authoritative response and clear that editor's changed state.                         |
| Write succeeded, revalidation failed | Report saved-with-recovery; do not claim the write failed or retry it.                       |
| Authorization loss                   | Block writes; revalidate authority and show safe persistent feedback without widening scope. |
| Rate limit                           | Respect existing retry metadata and guards; do not weaken rate limits for UX tests.          |
| Uncertain create outcome             | Preserve permitted non-secret information; guide verification before another create.         |
| Explicit reload                      | Confirm dirty discard, fetch authoritative data, and then accept the new baseline.           |

### 7.3 Unified global user detail

- Canonical workspace: existing `/app/users/:userId?scope=all`, with
  `tab=account|access`; default to `account` for absent/invalid tab state.
- Account and Access tabs are available only within the current global account
  administration authority. Delegates do not gain account/profile visibility.
- Compose the feature panels in the application layer, or through feature-neutral
  slots, so `features/**` still does not import `app/**`.
- Extract reusable Access editor content from its page frame; do not implement
  another access editor or duplicate access business rules inside Users.
- Account owns profile/status/password workflows. Access owns Owner status,
  assignments, roles, grants, and membership changes. No combined payload or Save.
- Show one entity identity and status above the tabs. Account contains read-first
  information, bounded profile editing, contextual security operations, and quiet
  metadata. Access uses the complex editor/form pattern.
- Preserve both tabs' drafts while switching. Hidden panels must not be visible,
  tabbable, or submit accidentally. Render only the active form action footer.
- A same-entity tab-only query change may bypass the discard-navigation prompt.
  Restrict that exception to the exact same entity, pathname, scope, and all other
  query values. Do not use a blanket bypass for query changes.
- Changing entity, scope, route, or explicitly reloading remains guarded. Cancel
  affects only its editor; another dirty tab remains protected.
- Account and Access may share the user revision. After either writes, refresh a
  pristine sibling baseline from an authoritative read. If the sibling is dirty,
  preserve it, mark it stale, and block its next write pending explicit recovery.
- Existing global `/app/access/users/:userId?scope=all` links remain valid and use
  the same Access panel. Preserve delegated member routes and their Property scope.
- Preserve `returnTo` using a validated same-origin allowlist. Support the correct
  originating Users or Access list, only with scope-compatible owned query keys;
  reject external destinations, fragments, and scope changes.
- Preserve current lifecycle, self-edit, last-Owner, password, and secret-clearing
  behavior. Read-first profile editing must still allow authorized self-profile
  updates; Access self-edit restrictions must not leak into profile editing.

### 7.4 Authorization invariants

- DEC-074 remains authoritative: use effective Property scope/capability.
- Do not authorize by role name or by a union of capabilities across Properties.
- Keep global account administration independent of an unavailable remembered
  Property, without using it to expose global access to delegates.
- Shared layout/actions never establish authority. Features retain pre-write
  revalidation and the backend retains independent enforcement.
- Preserve protected Owner constraints, actor ceilings, indirect self-protection,
  and separate explicit membership removal.
- Do not change the provisional protected Owner mapping/recovery policy through
  a styling or layout task.

## 8. Surface migration tracker

SF-01 through SF-04 are `Done` with EV-006; SF-05 through SF-11 are `Done` with EV-007.
SF-12 through SF-26 are `Done` with EV-008. All current surfaces have implementation
and focused verification evidence. Basic completion verification is recorded in EV-009. Section 9 has 48 of 60
tracked tasks complete; the other 12 are explicitly deferred from this closed scope.
Current implementation at the initial audit is the source baseline,
not evidence that the redesigned surface is complete. Add evidence IDs from
section 12 as each row advances.

| ID    | Surface / route                                             | Target pattern           | Migration requirement                                                               | Status      | Evidence |
| ----- | ----------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- | ----------- | -------- |
| SF-01 | Users list: `/app/users`                                    | List                     | Move creation to page actions; preserve server search/page and return state.        | Done        | EV-006   |
| SF-02 | User creation: `/app/users/new`                             | Wizard                   | Four steps, review, atomic final write, common footer, secret safety.               | Done        | EV-006   |
| SF-03 | User detail: `/app/users/:userId`, Account tab              | Detail + bounded Form    | Entity identity, read-first information, separate profile/security commands.        | Done        | EV-006   |
| SF-04 | User detail: `/app/users/:userId`, Access tab               | Detail + Form            | Reuse global Access panel, preserve drafts and independent revision recovery.       | Done        | EV-006   |
| SF-05 | Access list: `/app/access`, global Users tab                | List                     | Global scope, correct toolbar/actions, existing API search/pagination.              | Done        | EV-007   |
| SF-06 | Access list: `/app/access`, Property Members tab            | List                     | Contextual scope, delegated restrictions, validated return state.                   | Done        | EV-007   |
| SF-07 | Access list: `/app/access`, Roles tab                       | List                     | Global/Property variants; creation only where supported and authorized.             | Done        | EV-007   |
| SF-08 | Legacy global editor: `/app/access/users/:userId`           | Form                     | Valid existing URL, shared panel, no duplicated business behavior.                  | Done        | EV-007   |
| SF-09 | Member editor: `/app/access/members/:userId`                | Form                     | Local role/grants, inherited/effective separation, separate removal.                | Done        | EV-007   |
| SF-10 | Role creation: `/app/access/roles/new`                      | Form                     | Keep URL, contextual create rules, footer, validation.                              | Done        | EV-007   |
| SF-11 | Role edit: `/app/access/roles/:roleId`                      | Form                     | Grouped permissions, no-op guard, sticky footer, existing protected constraints.    | Done        | EV-007   |
| SF-12 | Audit: `/app/audit`                                         | State                    | Authorized unavailable surface; zero Audit-history requests.                        | Done | EV-008 |
| SF-13 | Dashboard placeholder: `/app`                               | State                    | Keep unavailable; no fabricated dashboard data.                                     | Done | EV-008 |
| SF-14 | Property/rooms placeholder: `/app/properties`               | State                    | Keep unavailable; discovery APIs remain separate dependencies.                      | Done | EV-008 |
| SF-15 | Tenant placeholder: `/app/tenants`                          | State                    | Consistent unavailable/scope presentation.                                          | Done | EV-008 |
| SF-16 | Contract placeholder: `/app/contracts`                      | State                    | Consistent unavailable/scope presentation.                                          | Done | EV-008 |
| SF-17 | Meter/service placeholder: `/app/meters`                    | State                    | Consistent unavailable/scope presentation.                                          | Done | EV-008 |
| SF-18 | Invoice/payment/debt placeholder: `/app/invoices`           | State                    | Consistent unavailable/scope presentation.                                          | Done | EV-008 |
| SF-19 | Login: `/login`                                             | Dedicated auth shell     | Shared foundations, semantic heading, unchanged session workflow.                   | Done | EV-008 |
| SF-20 | Startup/session loading/failure and session redirects       | Dedicated recovery shell | Clear status/retry/focus; redirects exempt; no fake authenticated page.             | Done | EV-008 |
| SF-21 | Catch-all 404, provider/render and app error boundaries     | Recovery / State         | Correct title and next step; shell depends on available app context.                | Done | EV-008 |
| SF-22 | Administration loading/empty/forbidden/error guards         | State                    | One shell, safe metadata, no duplicate frame or heading.                            | Done | EV-008 |
| SF-23 | Own password and administrative status/password dialogs     | Dialog + Form            | Preserve security semantics, confirmation, focus, and draft handling.               | Done | EV-008 |
| SF-24 | Member removal, role deactivation, dirty-discard dialogs    | Dialog                   | Accurate target/effect, pending guards, focus return.                               | Done | EV-008 |
| SF-25 | Root `/` redirect                                           | No content shell         | Preserve redirect; explicitly exempt from page-content checks.                      | Done | EV-008 |
| SF-26 | AppShell navigation sheet, account menu and Property picker | Shell composition        | Shared tokens, one main, labelled overlays, focus return and existing scope policy. | Done | EV-008 |

Future pattern examples, not production pages:

| ID    | Pattern        | Required proof                                                                            | Status      | Evidence |
| ----- | -------------- | ----------------------------------------------------------------------------------------- | ----------- | -------- |
| FP-01 | Settings       | Independently saved sections, scope, dirty/recovery states.                               | Not applicable (deferred) | -        |
| FP-02 | Static content | Reading width, heading hierarchy, long-content navigation, safe rendering.                | Not applicable (deferred) | -        |
| FP-03 | Dashboard      | Scope/period slots, meaningful groups, section-level states, accessible data alternative. | Not applicable (deferred) | -        |
| FP-04 | Bulk actions   | Selection count/clear, current-page scope, review/result/partial-success examples.        | Not applicable (deferred) | -        |

## 9. Implementation checklist and phase gates

### 9.1 Phase overview

Responsible roles below describe ownership, not assigned individuals. Fill named
owners when execution begins without changing technical scope.

| Phase                                 | Responsibility            | Dependency                | Status      | Exit gate                                                            |
| ------------------------------------- | ------------------------- | ------------------------- | ----------- | -------------------------------------------------------------------- |
| PS-0: Contract and inventory          | Frontend lead             | This agreed plan          | Done        | Runtime/design baseline and all surface destinations are recorded.   |
| PS-1: Shared foundations              | Frontend platform         | PS-0                      | Done        | New contracts and canonical base examples pass focused verification. |
| PS-2: Users reference journey         | Users + platform          | PS-1                      | Done        | SF-01 to SF-04 and relevant dialogs meet the new contract.           |
| PS-3: Access migration                | Access + platform         | PS-1; PS-2 reuse contract | Done        | SF-05 to SF-11 and relevant dialogs meet the new contract.           |
| PS-4: Remaining surfaces              | App composition           | PS-1                      | Done        | SF-12 to SF-26 complete without activating deferred features.        |
| PS-5: Future patterns and enforcement | Platform + maintainers    | PS-1; migrated examples   | Not applicable | Deferred by the 2026-10-11 scope adjustment; not implemented.                   |
| PS-6: Completion verification         | Feature owners + reviewer | PS-2 to PS-4              | Done        | Basic checks pass; adjusted scope and deferred work are recorded.   |

PS-4 and future-pattern documentation can advance independently after PS-1.
Do not mix several feature migrations into one unreviewable change. Prefer one
reviewable phase or bounded feature slice per commit/PR; no runtime feature flag
or automatic rollout mechanism is required by this plan.

### 9.2 Prepared planning artifact

- [x] **PS-DOC-01** Create this detailed plan, confirmed-decision register, surface
      tracker, implementation checklist, acceptance criteria, and evidence templates.

### 9.3 PS-0: Contract and inventory

- [x] **PS-000** Refresh source/working-tree baseline; record changed assumptions
      and preserve unrelated work before implementation.
- [x] **PS-001** Reconcile every route, guard branch, editor mode, and dialog with
      section 8; add new surfaces discovered since this baseline.
- [x] **PS-002** Publish the page-pattern handbook and update `DESIGN.md` with the
      agreed foundations, widths, actions, headings, and dedicated-shell exceptions.
- [x] **PS-003** Update token and operational-contract references; distinguish
      target rules from still-unmigrated runtime behavior.
- [x] **PS-004** Record explicit supersession of separated global user presentation
      and top role-submit toolbar rules in the affected older documentation.
- [x] **PS-005** Define route pattern/shell metadata and the coverage manifest;
      resolve Users availability inconsistency without enabling placeholders.

**Gate PS-0:** every surface has a destination, business constraints remain clear,
and there is one discoverable design authority with no contradictory active rule.

Completed 2026-10-10; evidence: [PS-0 verification](../../evidence/page-system-ps0-verification.md)
(EV-004). Coverage complete does not mark any SF/FP visual migration complete.

### 9.4 PS-1: Shared foundations

- [x] **PS-100** Apply semantic foundation tokens, header/gutters/type scales, and
      matching Storybook token references; measure changed contrast pairs.
- [x] **PS-101** Implement `PageShell` with title metadata, one heading, navigation,
      width modes, and native DOM attributes.
- [x] **PS-102** Implement breadcrumb collapse/reveal and accurate current-item
      semantics; support long Vietnamese labels without page overflow.
- [x] **PS-103** Implement typed link/command action descriptors and shared direct
      and overflow rendering with priority, tone, pending, and disabled explanation.
- [x] **PS-104** Implement measured container-responsive action placement; verify
      one interactive copy, stable ordering, and focus across width changes.
- [x] **PS-105** Implement `FormActionBar` with native submit association, inline
      and sticky variants, cancel, unchanged/blocked descriptions, and pending guards.
- [x] **PS-106** Centralize sticky offsets, safe-area padding, reserved footer
      space, stacking, and focus/validation scroll protection.
- [x] **PS-107** Add `PageSection`, `EntitySummary`, and slot-based content-pattern
      composition without importing feature adapters or transport.
- [x] **PS-108** Introduce shared semantic change comparison/baseline support for
      RHF and controlled forms; test meaningful normalization and zero-write guards.
- [x] **PS-109** Add a temporary `PageContainer` compatibility adapter and block
      new consumers; preserve existing callers until migrated.
- [x] **PS-110** Add canonical shell/action/form stories and focused tests for
      empty actions, absent primary, long labels, overflow, disabled, and pending states.

**Gate PS-1:** foundations work independently in Storybook and a test host;
presentation has no business-policy responsibility or duplicate shared API.

Completed 2026-10-10; evidence: [foundation verification](../../evidence/page-system-foundations-verification.md)
(EV-005). Production surfaces remain unmigrated; PS-2 is next.

### 9.5 PS-2: Users reference journey

- [x] **PS-200** Migrate Users list to List composition; page-scoped create action,
      local server search/pagination, labelled results, and preserved return state.
- [x] **PS-201** Migrate onboarding to Wizard composition with common footer,
      validation/review progression, atomic submit, and uncertain-outcome recovery.
- [x] **PS-202** Build unified user identity and Account/Access tab composition;
      extract and reuse Access panel rather than duplicating it.
- [x] **PS-203** Make Account read-first with bounded profile edit and contextual
      status/password dialogs; preserve authorized self-profile behavior.
- [x] **PS-204** Add narrow tab-only navigation handling; preserve both drafts,
      hide/inert inactive panels, and show only the active editor's footer.
- [x] **PS-205** Coordinate shared user revision across independent saves;
      refresh pristine sibling data and preserve/block stale dirty sibling drafts.
- [x] **PS-206** Preserve legacy global Access entry and validated Users/Access
      return destinations without widening delegated authority.
- [x] **PS-207** Verify successful save, no-op/revert, validation, conflict,
      revalidation failure, authorization loss, and guarded cancellation.
- [x] **PS-208** Complete reference browser journey at desktop/narrow widths;
      update affected tests/stories/docs and SF-01 to SF-04 evidence.

**Completion:** PS-200–PS-208 delivered; SF-01–SF-04 verified with EV-006. The legacy
global Access route shares the extracted panel; its frame migration was delivered
subsequently in PS-3 (EV-007).

**Gate PS-2:** one complete Users journey demonstrates the reusable standard,
with separate writes, correct revision recovery, and no draft loss.

### 9.6 PS-3: Access migration

- [x] **PS-300** Migrate global/Property Access lists and Roles tab to one shell,
      local toolbars, correct contextual creation, and preserved list query state.
- [x] **PS-301** Migrate legacy global user access editor to the shared panel/form
      presentation with existing global authority and complete-replacement semantics.
- [x] **PS-302** Migrate delegated member editor; preserve role/additional/effective
      separation, Property scope, target restrictions, and explicit removal.
- [x] **PS-303** Migrate role create/edit; keep grouped permissions and local
      filters, move submission to the footer, and remove obsolete top-submit behavior.
- [x] **PS-304** Apply semantic no-op comparison and submit guards to all Access
      update forms; keep creation and removal independent.
- [x] **PS-305** Standardize persistent conflict/revalidation recovery and block
      stale writes until explicit reload; never let background reads overwrite drafts.
- [x] **PS-306** Preserve protected Owner, self-edit, full capability ceiling,
      lifecycle confirmation, and indirect self-change constraints.
- [x] **PS-307** Verify global/Property/delegate/read-only variants, role creation,
      membership removal, dirty navigation, and long permission-label responsiveness.
- [x] **PS-308** Update SF-05 to SF-11 and related-dialog evidence; remove obsolete
      Access page chrome only after all consuming surfaces migrate.

**Gate PS-3:** Access forms share the standard and retain their domain-specific
authorization and lifecycle constraints.

**Completion:** PS-300–PS-308 delivered; SF-05–SF-11 verified with EV-007.
AccessFrame, BackToAccess and EditorActions were removed after all consumers moved.
Audit/placeholders/auth/recovery/shell migration is recorded separately in PS-4 (EV-008).

### 9.7 PS-4: Remaining current surfaces

- [x] **PS-400** Migrate Audit unavailable page with correct authorization, scope,
      title, and zero Audit-history API requests.
- [x] **PS-401** Migrate all six module placeholders; preserve unavailable state
      and current navigation/authorization boundaries without invented data.
- [x] **PS-402** Migrate administration loading/empty/forbidden/error branches to
      one shell and stable semantic identity; avoid flashing unauthorized actions.
- [x] **PS-403** Align login and startup presentation with new foundations while
      preserving initialization, login, and retry semantics.
- [x] **PS-404** Align catch-all 404 and application error recovery, with correct
      shell exception, browser title, heading, and recovery navigation.
- [x] **PS-405** Align password, lifecycle, membership, and discard dialogs with
      common action/feedback/focus rules without weakening pending/secret guards.
- [x] **PS-406** Update SF-12 to SF-26; explicitly verify shell overlays, the root redirect and
      dedicated-shell exceptions rather than adding unnecessary page wrappers.

**Gate PS-4:** every existing non-reference surface is accounted for and deferred
features remain unavailable and accurately represented.

**Completion:** PS-400–PS-406 delivered; SF-12–SF-26 verified with EV-008.
All production app pages use PageShell. Auth/recovery, redirects and shell overlays
retain their named exceptions. PS-5 is next; compatibility cleanup remains PS-6.

### 9.8 PS-5: Future patterns and enforcement

**Deferred in full on 2026-10-11.** These unchecked tasks are excluded from
the closed scope. Reopen them before claiming future-pattern/enforcement delivery.


- [ ] **PS-500** Add Settings documentation and synthetic examples for independent
      sections, scope, dirty state, blocked Save, and recovery.
- [ ] **PS-501** Add Static Content examples for reading width, headings, local
      contents navigation, long labels/tables, and safe content rendering.
- [ ] **PS-502** Add Dashboard examples for scope/period controls, meaningful groups,
      section states, and accessible data alternatives without production queries.
- [ ] **PS-503** Add BulkActionBar and synthetic review/result/partial-success
      examples; keep unsupported production bulk commands absent.
- [ ] **PS-504** Extend Plop with page-pattern generation and shell/title/action
      defaults; do not overwrite existing files or introduce synthetic domain adapters.
- [ ] **PS-505** Extend dependency restrictions to all new shared layers; prohibit
      feature/transport imports and obsolete-wrapper use in new production pages.
- [ ] **PS-506** Add route-pattern coverage checks for terminal routes, dynamic
      create/detail variants, guard states, and named shell exemptions.
- [ ] **PS-507** Add runtime semantic assertions for page title, one heading/main,
      action/link semantics, inactive-tab behavior, and page overflow.
- [ ] **PS-508** Integrate focused checks into CI, including serial MSW tests,
      application/Storybook verification, and documentation checks for this contract.
- [ ] **PS-509** Extend the new-page/PR checklist and exception record; update
      FP-01 to FP-04 and generator documentation with actual usage examples.

**Gate PS-5:** Not applicable to this closure; retain the original future-adoption
work as deferred. No generator, CI, or future-example completion is claimed.

### 9.9 PS-6: Basic completion verification and documentation closure

The following acceptance scope supersedes the original extended PS-6 gate by
the user's 2026-10-11 instruction to finish basic tests and close the plan.

- [x] **PS-600** Run type, lint, serial unit/integration, and application-build
      checks on the final source; record exact results in EV-009.
- [ ] **PS-601** Deferred: new application/Storybook browser runs, actual
      zoom/reflow, and keyboard acceptance. Prior evidence is preserved.
- [x] **PS-602** Confirm all 26 current surface rows are Done with existing
      PS-0–PS-4 evidence; explicitly exclude future examples and extended acceptance.
- [ ] **PS-603** Deferred: compatibility-wrapper/export removal and obsolete-code
      cleanup. Compatibility consumers remain; no runtime cleanup is claimed.
- [x] **PS-604** Reorganize documentation by purpose, update links and the API
      snapshot test imports, and distinguish current guidance from historical records.
- [x] **PS-605** Check local Markdown links, task-ID uniqueness, final diff
      whitespace, and working-tree scope. Preserve unrelated changes.
- [x] **PS-606** Publish the closure record with basic results, live acceptance
      boundary, and deferred work; close the adjusted plan scope.

**Gate PS-6:** Basic checks and documentation validation pass. The plan is closed
for its adjusted scope, with 12 deferred tasks remaining unchecked and explained.

## 10. Per-page implementation acceptance checklist

Copy this checklist into the page's implementation record or PR and reference its
surface ID. Mark non-applicable entries explicitly with a reason. This is the
review checklist; section 9 remains the single task-completion tracker.

### 10.1 All page types

- [ ] Correct shell policy, content width, page title, and exactly one page heading.
- [ ] Breadcrumb reflects the actual hierarchy and validated return context.
- [ ] One owner for gutters, navigation, and page actions; no nested page frames.
- [ ] Actions match scope; no competing primaries, duplicate Save, or clipped label.
- [ ] Permission-hidden and business-disabled states are distinct and explained.
- [ ] Loading, refreshing, empty, no-results, forbidden, unavailable, and errors
      are supplied where applicable; recovery persists when required.
- [ ] Long Vietnamese labels, names, identifiers, and permission keys remain usable.
- [ ] No page-level horizontal overflow; any table scroll has a label and keyboard path.
- [ ] Focus, labels, keyboard operation, contrast, and reduced motion are verified.
- [ ] No unsupported API, inferred capability union, or synthetic production data.
- [ ] Stories, tests, browser observations, and evidence limitations are recorded.

### 10.2 Forms and editors

- [ ] Visible labels, associated helper/error descriptions, and useful validation focus.
- [ ] Native submit semantics and one action bar for the active editor.
- [ ] Unchanged/reverted update has accessible `Không có thay đổi` and zero writes
      through clicks, Enter, or programmatic submit.
- [ ] Audit reason alone may protect a draft but cannot enable an unchanged update.
- [ ] Pending operations prevent duplicate commands and unsafe navigation.
- [ ] Background reads preserve draft values and expected revision.
- [ ] Conflict blocks further writes; explicit reload/discard performs recovery.
- [ ] Successful write plus failed refresh reports saved-with-recovery.
- [ ] Cancel, entity/scope/route changes, reload, and dialog closure protect drafts.
- [ ] Sticky footer reserves enough room and does not hide focused fields/errors.
- [ ] Secrets, sensitive fields, and risky confirmations preserve domain requirements.

### 10.3 Lists and multi-section workspaces

- [ ] Search/filter changes reset the page while preserving unrelated URL ownership.
- [ ] Empty/no-results/out-of-range behavior is distinct and actionable.
- [ ] Essential identity/status/row actions remain reachable at narrow widths.
- [ ] Independent sections have local actions/state and do not imply a global save.
- [ ] Tabs have correct semantics; inactive content is hidden and non-interactive.
- [ ] List return state and tab state survive expected navigation.
- [ ] Every responsive table decision is recorded in operational UI contracts.

## 11. Verification plan

### 11.1 Meaningful scenarios

| ID    | Scenario                                        | Required assertion                                                                        |
| ----- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| VT-01 | Page without actions                            | No empty action bar; title, heading, and breadcrumb remain correct.                       |
| VT-02 | Zero/one/many actions and absent primary        | Stable order; no artificial primary; correct overflow and no duplicates.                  |
| VT-03 | Container narrows or sidebar changes            | Actions reflow before clipping; primary reachable; focus stays usable.                    |
| VT-04 | Long labels and breadcrumbs                     | Complete labels wrap; ancestor links support keyboard focus; no buttons or page overflow. |
| VT-05 | Link, command, and form submit                  | Correct native semantics, keyboard activation, and form association.                      |
| VT-06 | Unauthorized vs missing business prerequisite   | Hidden vs disabled-with-reason behavior; no authority inferred by UI.                     |
| VT-07 | Long form with sticky header/footer             | Focus and first invalid field remain visible, including narrow/zoomed layout.             |
| VT-08 | Update unchanged, reason-only, edit then revert | Disabled Save and zero writes, including programmatic submit.                             |
| VT-09 | Dirty background refresh                        | Values and expected revision retained; no automatic baseline acceptance.                  |
| VT-10 | Conflict then reload/cancel                     | Draft retained; further writes blocked; explicit recovery accepts fresh data.             |
| VT-11 | Save succeeds but refresh fails                 | Write occurs once; saved warning and persistent recovery shown.                           |
| VT-12 | Account/Access tab switch with two drafts       | Both retained; no discard prompt; inactive panel cannot focus or submit.                  |
| VT-13 | One tab saves while sibling is dirty            | Sibling retained and stale-blocked; no revision token silently advanced.                  |
| VT-14 | Legacy Access entry and list return             | Existing URLs work; validated originating list restored; unsafe return rejected.          |
| VT-15 | Delegated Property access                       | No global account exposure or cross-Property capability union.                            |
| VT-16 | Role/member constraints                         | Inherited/additional grants preserved; Owner/self/ceiling/lifecycle rules unchanged.      |
| VT-17 | Onboarding validation or uncertain result       | Correct repair step, preserved non-secret draft, no blind retry/partial creation.         |
| VT-18 | Unavailable Audit/modules                       | Correct scope/state/title; zero unsupported history/dashboard requests.                   |
| VT-19 | Settings/content/dashboard/bulk stories         | Synthetic state boundaries explicit; real accessible pattern interaction.                 |
| VT-20 | Generated page and route registry               | Template uses correct shell/pattern; coverage catches missing metadata/legacy imports.    |
| VT-21 | Auth/startup/404/app error                      | Correct dedicated-shell behavior, heading/title, focus, and useful recovery.              |

### 11.2 Responsive and accessibility matrix

Verify at 320, 375, 768, 1024, and 1440 CSS-pixel viewport widths, with expanded
and collapsed navigation where applicable. Also constrain the content container
independently of viewport width to exercise action resolution.

Include keyboard-only navigation, long Vietnamese content, 200% zoom and 400%
reflow, reduced motion, dialog focus return, disabled explanations, and sticky
focus visibility. Zoom/reflow claims require actual browser observations, not
only viewport resizing. Data-table horizontal scrolling is an explicit exception
inside a labelled region, not permission for page-level overflow.

Measure text contrast and meaningful control/state boundaries; use the project's
44px frequent-target convention. Do not label a focused checklist as a complete
WCAG conformance audit.

### 11.3 Commands and hosts

Run from `apps` as applicable to the completed slice:

```bash
yarn check-types
yarn lint
yarn test --run --maxWorkers=1 --minWorkers=1
yarn build
yarn build-storybook
yarn playwright test e2e/application-shell.spec.ts e2e/users-workflows.spec.ts e2e/access-integration.spec.ts e2e/role-editor-layout.spec.ts --workers=1
yarn playwright test --config playwright.storybook.config.ts
git diff --check
```

Add newly implemented page-pattern specs to the browser command. Run additional
affected suites when the change warrants them. Do not repeatedly broaden tests
after checks pass without a new change or unresolved concern.

- Application and Storybook are separate hosts and need separate observations.
- Existing Playwright configurations select Edge; ensure the selected browser is
  available in the execution environment and record any configuration adaptation.
- Tests that use shared MSW fixtures run serially. In multi-page mock journeys,
  prefer in-app navigation when reload would reset fixture state.
- Dedicated live suites require the appropriate `BHMS_E2E_*` credentials/dataset.
  Never substitute personal credentials or fabricate a live pass.
- Update CI commands for non-watch execution and the intended browser host as
  part of PS-508; do not assume the existing workflow already satisfies this plan.

## 12. Evidence, blockers, and change records

### 12.1 Evidence ledger

| Evidence ID | Date       | Tasks/surfaces             | Level                            | Result / reference                                                                                                                                                                                             | Limitation                                                                                             |
| ----------- | ---------- | -------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| EV-000      | 2026-10-10 | Planning baseline          | Source                           | Current routes, page frames, Users/Access editor composition, and existing documents inspected.                                                                                                                | Source evidence only.                                                                                  |
| EV-001      | 2026-10-10 | Previous planning baseline | CLI checks                       | `yarn check-types` and `yarn lint` passed during the preceding planning turn.                                                                                                                                  | Not new implementation verification; not rerun by writing this file.                                   |
| EV-002      | 2026-10-10 | Previous planning baseline | Mock browser                     | Representative Users/Access layout review with synthetic credentials and no business writes.                                                                                                                   | Not a complete responsive audit or live backend acceptance.                                            |
| EV-003      | 2026-10-10 | PS-DOC-01                  | Documentation                    | Plan/checklist file created; artifact validation recorded in the task handoff.                                                                                                                                 | No runtime implementation.                                                                             |
| EV-004      | 2026-10-10 | PS-000–PS-005              | Source + focused tests + CLI     | [PS-0 verification](../../evidence/page-system-ps0-verification.md): contract/manifest published; type-check and targeted lint pass; 79 tests pass; document/coverage checks pass.                                            | No UI migration, browser, Storybook or live backend acceptance.                                        |
| EV-005      | 2026-10-10 | PS-100–PS-110              | Source + unit + browser + builds | [Foundation verification](../../evidence/page-system-foundations-verification.md): 384 unit tests; final 16 focused tests; 2 foundation, 3 Storybook, 10 shell and 7 role-layout browser checks; type/lint/build checks pass. | Shared foundations and synthetic examples; no production journey migration or live backend acceptance. |
| EV-006      | 2026-10-10 | PS-200–PS-208; SF-01–SF-04 | Source + unit + browser + builds | [Users verification](../../evidence/page-system-users-verification.md): shared Users journey, independent Account/Access saves, draft/revision recovery, responsive layouts and shared Home/action refinements.               | Synthetic MSW evidence; no live backend acceptance. SF-08 framing remains PS-3.                        |
| EV-007      | 2026-10-10 | PS-300–PS-308; SF-05–SF-11 | Source + unit + browser + builds | [Access verification](../../evidence/page-system-access-verification.md): one shell/footer, semantic guards and revision recovery; 401 unit tests, final 50 focused tests, 50 app browser checks, type/lint/app and Storybook builds. | Synthetic MSW evidence; no live backend acceptance or new Storybook browser acceptance. Remaining surfaces are PS-4. |
| EV-008 | 2026-10-10 | PS-400–PS-406; SF-12–SF-26 | Source + unit + app/Storybook browser + builds | [Remaining-surface verification](../../evidence/page-system-remaining-verification.md): migrated states and dedicated recovery; dialog focus/hiding fixes; 405 unit tests, 61 app and 8 Storybook browser checks, type/lint/builds pass. | Synthetic MSW evidence; no live backend acceptance. Storybook preview used port 6007 because 6006 was occupied. |

| EV-009 | 2026-10-11 | PS-600, PS-602, PS-604–PS-606 | Basic CLI + documentation | [Closure verification](../../evidence/page-system-completion-verification.md): type/lint, 405 tests across 42 files, application build, links, task IDs, and whitespace checks passed; documentation reorganized. | No new browser/Storybook/live acceptance or comprehensive code review. PS-5, PS-601 and PS-603 deferred. |

For new entries include the command/spec or observation, commit/PR where available,
date, outcome, and any environment restriction. Never log secrets in evidence.

### 12.2 Blocker record template

```markdown
### BL-<number>: <concrete blocker>

- Affected tasks/surfaces:
- First observed:
- Evidence:
- What cannot proceed:
- Independent work that can continue:
- Required input or environment change:
- Responsible owner:
- Resolution and evidence:
```

No live-environment availability was revalidated for this documentation task.
Check it only when the relevant verification work begins; do not preemptively
mark all implementation phases blocked.

### 12.3 Exception record template

```markdown
### EX-<number>: <surface/pattern exception>

- Surface ID and owner:
- Standard being varied:
- Concrete task or domain reason:
- Accessibility/responsive behavior:
- Scope and expiry/review condition:
- Tests and evidence:
```

Exceptions must stay explicit and narrow. They are not an alternate design system
or a shortcut around business authorization.

### 12.4 Change log

| Date       | Version | Change                                                                                                                                                                        |
| ---------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-10 | 1.0     | Captured confirmed redesign decisions, detailed contracts, current/future surface inventory, phased implementation tasks, review checklists, and verification/evidence rules. |
| 2026-10-10 | 1.1     | Completed shared foundation tasks PS-100–PS-110, recorded app/Storybook verification and retained production migration boundaries.                                            |
| 2026-10-10 | 1.2     | Completed Users reference journey PS-200–PS-208, marked SF-01–SF-04 Done, recorded independent-write/draft/revision recovery and responsive verification in EV-006.           |
| 2026-10-10 | 1.3     | Completed Access migration PS-300–PS-308, marked SF-05–SF-11 Done, removed old Access chrome, and recorded semantic guards, revision recovery and browser evidence in EV-007. |
| 2026-10-10 | 1.4 | Completed remaining surfaces PS-400–PS-406, marked SF-12–SF-26 Done, aligned dedicated recovery and security dialogs, corrected shared overlay focus/hiding ownership and recorded EV-008. |
| 2026-10-11 | 1.5 | Closed the current-surface/basic-validation scope by user instruction; deferred PS-5 and extended PS-6, recorded EV-009, and reorganized documentation with repaired links. |

## 13. Reference guidance

- [BHMS design contract](../../DESIGN.md).
- [UI token reference](../../ui/ui-token-reference.md).
- [Operational UI contracts](../../ui/operational-ui-contracts.md).
- [UI change template](../../ui/ui-change-template.md).
- [Shared operation feedback](../../ui/notification-feedback.md).
- [Administration module plan](administration-modules-plan.md).
- [Current API integration](../../integration/current-api-integration.md).
- [Live integration testing](../../integration/live-integration-testing.md).
- [PatternFly responsive overflow](https://www.patternfly.org/components/overflow-menu/).
- [PatternFly toolbar guidance](https://www.patternfly.org/components/toolbar/design-guidelines/).
- [WAI breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/).
- [WAI heading structure](https://www.w3.org/WAI/tutorials/page-structure/headings/).
- [WCAG focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

The user-supplied Page Layout & Action Guidelines v1.0 is a reference input to this
plan. Its action scopes, content independence, and responsive intent are retained;
count-only action rules, heading-free interpretation, shared authorization
resolution, and universal AppShell usage are refined by sections 4 and 5. This
file preserves those decisions without depending on the temporary attachment path.
