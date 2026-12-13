# BHMS page-pattern handbook

Version: 1.0 · Contract agreed: 2026-10-10 · Rollout: current surfaces complete; basic validation closure recorded 2026-10-11. Future examples/enforcement are deferred.

This is the implementation contract for page composition and interaction. Use
[DESIGN.md](../DESIGN.md) for visual foundations, the
[surface coverage manifest](page-surface-inventory.md) for destinations, and the
[page-system plan](../archive/plans/page-system-plan.md) for task status and acceptance evidence.
Registration in route metadata is a declaration of the target contract, not proof
that a page has adopted it. PS-1 supplies the [shared APIs](page-system-foundations.md) specified below; [verification](../evidence/page-system-foundations-verification.md) records their evidence.

## Authority and migration

The page-system decisions supersede older presentation guidance wherever they
conflict. Existing API/domain contracts and DEC-074 remain authoritative for
business behavior. Historical verification records describe the version tested;
they do not override this contract or prove the new design is implemented.

| Document                                                 | Responsibility                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------------- |
| [DESIGN.md](../DESIGN.md)                                | Visual direction, semantic foundations, widths, hierarchy, responsive shell |
| This handbook                                            | Page/action/form behavior and composition contracts                         |
| [Surface manifest](page-surface-inventory.md)            | Current routes, branches, modes, exceptions and future destinations         |
| [Page-system plan](../archive/plans/page-system-plan.md) | Agreed scope, rollout checklist, gates and evidence ledger                  |
| [Token reference](ui-token-reference.md)                 | Runtime values versus target values during migration                        |
| [Operational contracts](operational-ui-contracts.md)     | URL filter ownership and screen-specific table decisions                    |
| [Filter pattern](filter-pattern.md)                      | Filter layout, primary and secondary fields, apply modes                    |

The original Page Layout & Action Guidelines v1.0 informs breadcrumb-first
navigation and action scope. Its titleless framing is refined here: every content
page has one semantic h1; lists may hide it visually and details retain useful
entity identity. The requested design-taste skill contributes audit/consistency
principles only; its marketing layouts and motion defaults do not apply to this
administration system. Existing product patterns and applicable UI/UX Pro Max
guidance govern operational UI.

## Page ownership and route metadata

`AppShell` owns the authenticated main landmark. `PageShell` renders
inside it and never adds another main. One page shell owns breadcrumbs, heading,
width, gutters and page actions; tabs and feature frames must not repeat those.

```text
AppShell → main
  PageShell
    Breadcrumb navigation + page actions
    One h1 (hidden or compact) + optional entity identity
    Optional tabs / scope context
    Sections / content toolbars / state or results
    One action bar per active form
```

`PageShell` requires a nonempty `title`, and accepts `breadcrumbs`, optional
`actions`, `contentWidth` (`fluid | wide | narrow | prose`),
`headingPresentation` (`hidden | compact`), native DOM attributes and `children`.
Feature components provide entity/task titles when data is authorized and ready;
route metadata provides a safe static fallback during loading or denial. Set the
document title from the same resolved title. Breadcrumb current items use
`aria-current="page"`; ancestor destinations are plain links and long trails wrap.
Breadcrumbs do not use buttons or overflow menus.
Do not truncate the only accessible entity name or use IDs as the default heading.

[page-catalog.ts](../../apps/src/app/page-catalog.ts) declares terminal app paths
and their target `handle.page`: `shell`, `pattern`, `title`, and `width`.
The router consumes these registrations; route/navigation policy
continues to come from [route-catalog.ts](../../apps/src/app/route-catalog.ts).
Neither catalogue grants business authority. Keep feature data fetching and
dynamic titles out of these static registries. Base-page paths and default titles
derive from `getAppRoute(routeId)`. Child path segments and task-specific titles
are explicit in the page catalogue; their module prefix derives from the same
route owner. Renaming a base path or label therefore requires one source edit.

Migration IDs and their route/query/context/editor mappings live only in the
surface manifest and rollout documentation. They have no runtime responsibility
and are not attached to handles. The existing `getNavigationItems(surface)` uses
`sidebar` or `mobile` to identify navigation placement; it is unrelated to those
migration IDs. A documented destination does not create a route or enable a future
tab. Role creation remains `roleId === 'new'` on the
existing role route. New routes require an inventory destination and explicit
pattern/shell declaration. Automated adoption enforcement arrives in PS-5;
PS-0 establishes typed registrations and focused routing coverage.

Dedicated shells apply to login (`auth`) and startup/session/full-page failures
or 404 (`recovery`). These still use shared foundations, accessible headings,
focus and next-step behavior. The root redirect has `shell: none` with an explicit
redirect exemption. AppRoot is a layout parent, not a terminal page. Ordinary
administration/data states keep the enclosing app shell. A render failure that
replaces AppRoot cannot assume that AppShell or Property context is available.
Use the provider-independent `RecoveryLayout` for these full-page states; it owns
main, title and heading focus. AuthLayout retains the dedicated login composition
and a 28rem form width within the narrow policy. Do not wrap redirects or shell
overlays in PageShell. Security dialogs use stable busy labels, shared footer,
explicit target/effect, dismissal blocked during saves and focus return; lifecycle
confirmation itself counts as a draft.

## Actions and forms

Shared breadcrumb roots use a Home icon with accessible name `Trang chủ`.
Repeated page actions use the shared `backToListAction` and `createPageAction`
presets: ArrowLeft + `Quay lại`, Plus + `Tạo`. The action's full `label`
remains its accessible name and overflow-menu text; `shortLabel` controls only
the visible direct button text. Keep task-specific names descriptive.

| Scope   | Placement                                         | Ownership and examples                         |
| ------- | ------------------------------------------------- | ---------------------------------------------- |
| Page    | Breadcrumb/action row                             | Create, supported entity task, task navigation |
| Content | Adjacent to the affected results/section          | Search, filters, supported sort/refresh        |
| Item    | Labelled row/entity action or menu                | Open record, supported record command          |
| Form    | Sticky footer on pages; pinned footer in dialogs  | Save/cancel or previous/continue/final submit  |
| Bulk    | Selection bar shown only for a nonempty selection | Count, clear, supported configured operation   |

Do not put creation into the search/filter toolbar. At most one primary action
per scope; a scope may have none. Use typed link and command descriptors so
navigation preserves native link semantics and writes remain buttons. Descriptors
carry stable IDs, labels, priority, tone, visibility, disabled reason and pending
state; links require a destination and commands a handler. Features decide
visibility, authorization and pre-write revalidation. Shared renderers only render
those decisions. Never infer permission from role names or action labels.

Render actions by available container width, measuring content rather than only
choosing a viewport breakpoint. Keep the highest-priority action direct where
possible and move secondary actions into an accessible overflow menu in stable
order. Preserve focus when placement changes. Expose one interactive copy only;
inactive duplicate layouts must not remain focusable or accessible. Critical
actions cannot depend on hover. Icon-only controls need an accessible name and
keyboard-accessible tooltip. Disabled reasons remain discoverable.

`FormActionBar` must preserve native submission (`type="submit"`, with `form`
association if outside the form). Every create and edit page uses one common
sticky footer, whatever the form's length; the Access migration removed the role
top-submit toolbar. Order: leading content, Cancel (secondary), then the primary
submit at the right. Below 640px the buttons share one row in equal widths. Reserve its full
height including wrapped actions and safe-area padding; derive offsets from shared
shell tokens. Focused fields, errors, anchors and last content must remain visible
at narrow widths and 200% zoom. Do not duplicate Save at the top and bottom.

### Buttons

One `Button` (`components/ui/button/button.tsx`) serves the whole app. Owner decision, 2026-12-03.

- **Variant says how much an action matters:** `primary` is the one action a screen wants taken,
  `secondary` the other actions, `tertiary` the quiet ones inside content and table rows, `link` a
  link-looking action. `tone="danger"` marks an action that deletes or ends something and combines
  with any variant. There is one size, `md`; `sm` is for dense rows and `icon` for icon-only
  buttons, which need an `aria-label`. `className` is for layout (width, margin), never for colour or height.
- **Verbs come from one list**, `actionDefinitions` in `components/ui/button/button-actions.tsx`:
  `<Button action="save" />` fills the icon, the label and the default weight. `resource` adds the
  thing acted on (`<Button action="create" resource={t('tenants:tenant')} />` reads "Tạo người thuê").
  Children replace the label and keep the icon, for a domain step such as "Ký và kích hoạt".
- **Vocabulary:** Tạo makes a standalone record, Thêm adds a child to a parent, Sửa edits, Lưu
  saves, Xóa deletes data for good, Gỡ removes a link while the record stays, Đổi changes a value
  in place. Đóng dismisses a dialog; Hủy always names what it cancels ("Hủy hợp đồng", "Hủy nháp"),
  because in Vietnamese Hủy reads as both dismiss and cancel (owner decision, 2026-12-08).
- **Where the resource appears:** buttons that open a form or page carry it ("Tạo người thuê");
  buttons inside a dialog or form footer do not, because the title names it ("Tạo", "Lưu"), except a
  cancel, which keeps its object so it cannot be read as dismissing.
  Recovery and clean-up buttons never carry it: "Tải lại" when data may be stale, "Thử lại" when a
  request failed, "Xóa bộ lọc". The message beside them says what is affected.
- **Icons:** every button with text pairs an icon with it; the icon is decorative and the text names
  the action. Exceptions are comboboxes, chips, pickers, `tertiary` and `link` buttons. A test
  (`button-usage.test.ts`) lets the count of icon-less buttons only go down and keeps `<button>` out of screens.
- **While one footer button is busy,** its siblings dim and stop taking clicks (`footerBusy`).

Pending writes block repeat invocation, conflicting commands, and unsafe dismissal.
Keep the action's accessible name alongside progress. Show local field validation
beside fields using the existing inline-validation contract. Focus the first
invalid control or a useful actionable recovery target. API feedback uses the
shared notification mechanisms; stale/conflict/reload controls and blocking
feedback persist after a toast expires. Confirm consequential commands with
target, scope and actual effect; ordinary reversible edits need no extra prompt.

## Pattern selection

| Pattern     | Default width                             | Required composition and interaction                                                                                                                  |
| ----------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list`      | `fluid`                                   | Page creation action; owned search/filter toolbar; results; pagination; preserve list return context                                                  |
| `detail`    | `wide`                                    | Compact entity identity/status; read-first facts in semantic description lists; sections or URL tabs; bounded edit dialogs or separate complex editor |
| `form`      | `narrow`, `wide` for complex editors      | Visible labels; associated help/errors; one submission boundary and action bar; semantic no-op guard and draft recovery                               |
| `wizard`    | `narrow`, widen when the task requires it | Named steps; validate progression; back preserves non-secret values; review; explicit final atomic write                                              |
| `settings`  | `wide`                                    | Grouped navigation/sections; explicit scope; independent Save, dirty baseline and recovery per persisted group                                        |
| `content`   | `prose`                                   | Semantic heading hierarchy, links and lists; long-content anchors clear sticky UI; safe rich-text rendering                                           |
| `dashboard` | `fluid`                                   | Scope/time/freshness where supported; question-based groups; independent region states; accessible alternatives to meaningful charts                  |
| `state`     | `fluid` in app; `narrow` in recovery      | Appropriate loading/empty/no-results/not-found/forbidden/unavailable/error presentation; safe useful next step                                        |

List defaults must distinguish an empty dataset from no matches, an invalid page,
initial loading and safe background refresh. Features map only supported API query
parameters. Each list documents essential columns, small-screen strategy, table
name and row-action keyboard path in the operational contracts. Wide tables scroll
inside a labelled keyboard-scroll region; never introduce page-level overflow or
client-side filtering that pretends to search the entire dataset.

Read-only detail uses text and description lists rather than a wall of disabled
inputs. Put operational facts before technical metadata. Use sections/separators
and discrete cards where grouping helps; avoid nesting every group in a card.

Settings never imply one transactional Save across independent endpoints or
unsupported inheritance. Static content retains the existing sanitization boundary
for untrusted rich text. Dashboard contracts never invent aggregation, currency,
timezone, metrics or production queries, and draw charts only through the wrappers
in `components/charts` ([ADR-009](../architecture/adr-009-recharts-for-dashboard-charts.md)).
Settings/content/dashboard
and bulk patterns are synthetic documentation/Storybook examples in PS-5, not
authorization to add production business features.

Initial bulk examples select current-page stable IDs only, clear on
dataset/scope/filter/page change, and show select/configure/review/confirm/result.
Features own eligibility, partial outcomes and retries. No bulk controls are added
to current lists without a supported business contract.

## Drafts, no-op submissions and recovery

Features project editable values into normalized business values; [shared comparison support](page-system-foundations.md#semantic-change-comparison) works with RHF and controlled forms. RHF `isDirty` alone cannot establish
a meaningful change. Ignore noneditable/display fields; trim/order/normalize only
where the domain contract makes those values equivalent. Disable unchanged update
Save with accessible `Không có thay đổi` and guard the submit path to perform zero
writes. Create and explicit status/password/removal commands have separate rules.

Accept a new baseline only after an authoritative successful response or an explicit
reload. A background refetch must never silently replace a draft. On stale revision,
preserve authorized drafts, block writes and require explicit recovery. Separate
failed writes, successful writes with failed revalidation, and unknown transport
outcomes. Do not replay an uncertain create automatically. Preserve existing
secret-clearing behavior; passwords never enter review, URLs, logs or persistent
browser storage.

## Unified global user workspace

Target URL: `/app/users/:userId?scope=all&tab=account|access`, default `account`.
Implemented by the Users reference journey; see [verification](../evidence/page-system-users-verification.md).
Profile editing is a bounded inline section so its mounted draft survives tab changes;
status/password commands remain dialogs.

The workspace uses `EntitySummary` for the visible name/status row and an accurate
Owner or assigned-Property summary; `PageShell` retains the single semantic h1.
Account facts show the login email once. Account/profile and security sections sit
side by side at the existing large breakpoint and stack below it. Technical
creation/update metadata and redundant session-effect descriptions are omitted.

Shared `FormDialog`, `FormDialogBody` and `FormDialogFooter` own modal spacing,
scrolling, keyboard dismissal and focus return. Idle Cancel, X, Escape and outside
click dismiss immediately without a draft-discard prompt. Feature owners clear
sensitive fields and unmount modal forms so reopening starts clean. Saves block
all exits. Page navigation/context-switch guards and business confirmations remain.
Own-password and administrative reset dialogs share new-password fields and the
existing `PasswordField` visibility control. Their current-password, reason,
confirmation, authority and endpoint requirements stay independent.
`PasswordFields` owns the `initial` and `new` pair presets; creation retains its
required credential fields, while both dialogs use the new-password preset.
Current-password input uses `PasswordField` directly. Password submit actions use
primary blue; account deactivation uses `tone="danger"`.

Access assignment selectors align in two columns from the medium breakpoint.
Assignments use ordinal headings (`Khu trọ 1`, `Khu trọ 2`); the Property selector
retains the identifying label. A compact inherited/additional/effective count line
sits above two independent, initially collapsed disclosures: `Quyền từ vai trò (N)`
and `Quyền bổ sung (N)`. Role permissions are read-only; additional grants have
separate checkboxes. Both use small labels and module groups in two columns from
`sm`, with one column on mobile. Additional-only mode omits category accordions.
The Access-owned read-only disclosure is reused by user creation through onboarding.
Explicit grants already supplied by the role remain editable and are labelled
`Đã có từ vai trò`. Removing them never removes inherited permissions.
Permission controls stay mounted; grant errors reveal the additional disclosure,
and first-invalid focus opens enclosing disclosures before focusing. There is no
effective-permission preview or change-impact summary. Removing an assignment
updates only the draft. Every valid changed Save opens one business confirmation;
cancelling retains the draft, and pending saves block confirmation dismissal and
repeat submission. The shared picker opts into additional-only presentation for
this editor; member and role editor behavior is unchanged.

- Resolve one authorized entity identity/status above Account and Access tabs.
  Account remains read-first with bounded profile editing and security dialogs;
  Access reuses the existing complex editor content extracted from its frame.
- `features/users` owns account/profile/status/password writes. `features/access`
  owns Owner status, assignments, memberships, roles and grants. Keep independent
  forms, Save controls, validation and endpoint payloads. No combined Save.
- Preserve mounted drafts across tabs. Hidden panels cannot be visible, focusable,
  or accidentally submitted; only the active editor exposes its action footer.
- Only a tab-only query change for the exact same pathname/entity/scope and all
  other query values may bypass discard navigation. Entity, scope, other query,
  route changes and explicit reload retain guards. Cancel affects one editor.
- Account and Access may share a target revision. A successful write refreshes a
  pristine sibling from an authoritative read; a dirty sibling retains its draft,
  becomes stale and must recover before writing. Never silently advance its revision.
- Retain `/app/access/users/:userId?scope=all` as a valid entry to the same Access
  panel and retain delegated member routes. Validate `returnTo` through an internal
  same-origin allowlist with scope-compatible Users/Access list query keys; reject
  external destinations, fragments and scope changes.
- Each tab retains its own authority checks. Global account capability is not
  automatically global Access authority. Access self-edit restrictions must not
  prohibit otherwise authorized self-profile editing.

## Non-negotiable boundaries and verification

DEC-074 effective Property scope/capability governs access. Never union capabilities
across Properties or authorize by role name. Global account administration remains
independent of remembered Property availability. Preserve protected Owner rules,
actor ceilings, self-protection, lifecycle effects, explicit membership removal,
rate limits and backend enforcement. The existing provisional protected Owner
mapping/recovery UI policy is not changed by this contract.

Use Vietnamese product copy and shared Radix/RHF primitives with focus management,
visible focus, 44px frequent targets and reduced motion. Verify application and
Storybook separately when those hosts change. Record source, focused tests, mock
browser observations and live integration separately. Unavailable Audit and six
module entries remain honest states without fabricated history/data or new APIs.

For adoption, use the phase checklist and screen acceptance matrix in the plan.
PS-0 proves contract/route coverage only; PS-1 through PS-6 prove implementation,
responsive behavior, accessibility and release acceptance.
