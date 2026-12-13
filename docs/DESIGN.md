# BHMS — Calm enterprise blue page system

**Design authority:** page-system v1.0, agreed 2026-10-10. PS-0 through PS-4
implement the shared foundations and all 26 current surfaces. The rollout is
closed for the basic validation scope on 2026-10-11; future examples and
enforcement are deferred. See the [closure record](evidence/page-system-completion-verification.md).
See [foundation verification](evidence/page-system-foundations-verification.md).
See [Users verification](evidence/page-system-users-verification.md) for the production reference journey.

Use the [page-pattern handbook](ui/page-pattern-handbook.md) for
composition/actions, [coverage manifest](ui/page-surface-inventory.md)
for every surface, and [rollout plan](archive/plans/page-system-plan.md) for
implementation status. This document governs visual foundations for all current
and future patterns; no single feature editor overrides it.

This design uses a deep-ocean navigation surface and a white operational
workspace. Primary actions use `#023E8A`; hover, active, selection and focus
states use the supplied ocean scale. Typography, whitespace and quiet
separators organize the working content.

The design applies to lists, details, forms, wizards, settings, static content,
dashboards and states. Retain BHMS identity, Vietnamese labels, released routes,
authorization boundaries and API contracts. Settings/content/dashboard/bulk
examples do not activate deferred production features. Access editors retain
grouped permissions and a separate confirmed member-removal action.

## Foundation

| Role                        | Token / value                                                                   |
| --------------------------- | ------------------------------------------------------------------------------- |
| Workspace, input, popover   | background / card / input-surface / popover: #FFFFFF                            |
| Ocean scale                 | #03045E, #023E8A, #0077B6, #0096C7, #00B4D8, #48CAE4, #90E0EF, #ADE8F4, #CAF0F8 |
| Brand gradient              | `--brand-gradient`: reserved for authentication and full-page recovery states   |
| Sidebar                     | solid #03045E with #023E8A active items and #0077B6 hover states                |
| Sidebar secondary text      | `brand-muted: #D6EBF2`                                                          |
| Supporting surface          | muted / secondary: pale ocean-tinted surfaces                                   |
| Text / secondary text       | foreground: #172D38 / muted-foreground: #526975                                 |
| Action / hover / pressed    | primary: #023E8A / #0077B6 / #03045E                                            |
| Selected surface            | accent: #CAF0F8                                                                 |
| Structural / control border | border: #DCE5E9 / input: #8196A1                                                |
| Focus                       | ring: #0077B6, 2px with 2px offset                                              |
| Success                     | #176646 on #EEF8F1                                                              |
| Warning                     | #805500 on #FFF7E6                                                              |
| Error                       | #B42332 on #FFF0F1                                                              |

The exact radial and linear gradients live in the semantic
`--brand-gradient` token, exposed as `bg-brand-gradient` for intentional
full-page brand surfaces. The sidebar and primary actions use solid semantic
tokens. No component defines palette literals.

### Chart colours

Charts use `--chart-1` … `--chart-5` (utilities `bg-chart-1` …), which are Ocean scale values, plus
the `border` and `muted-foreground` tokens for grid lines and ticks. Components never hold
a hex or RGB literal; the `components/charts` wrappers read the tokens.

| Token | Value | Role |
| --- | --- | --- |
| `--chart-1` | #023E8A | The accent series: what the chart is about (collected revenue, occupied rooms, oldest debt) |
| `--chart-2` | #8196A1 | Context in grey (invoiced revenue, vacant rooms) |
| `--chart-3` | #0077B6 | Second step of a darker-with-age or ordered scale |
| `--chart-4` | #0096C7 | First step of an ordered scale; a secondary status |
| `--chart-5` | #03045E | Darkest step, for a fifth series or the strongest emphasis |

Each colour is at least 3:1 against white, the graphics threshold. Colour is never the only
carrier: every series has a legend label or a value label, and every chart offers its data as a
table. Emphasis comes from strength, not from another hue: the current period is drawn at full
opacity and earlier ones lighter. One accent series per chart; no pie charts, dual axes or 3-D.

The font stack is Inter, Segoe UI and system sans without a font download.
Actual rendering depends on locally available fonts. Target type roles are
20/28px compact entity identity, 17/24px section headings, 14/21px body/table,
and 12/18px secondary copy. Mobile input text is 16px. Weights are 400, 500 and 600. Do not add generic large title bands to operational pages. The page-title utility now uses the compact identity scale at every breakpoint.

Spacing follows 4, 8, 12, 16, 20, 24, 32, 36 and 48px. Inside a dialog it has four levels:

| Level | Token | Between |
|---|---|---|
| Frame | `card` padding, `form` gaps | Header, body and footer; owned by `FormDialog*`, never set by a feature |
| Blocks | `form` (16px); `card` between columns | Fields, alerts and tables in a column |
| Aside sections | `toolbar` (12px) | The parts of a `DialogAside` |
| Inside a group | `gap-1`, `gap-2` (4/8px) | A label and its hint, an icon and its text, a checkbox and its label |

A dialog never adds its own `max-h-*` or `max-w-*`: the body already scrolls, and a second scroll
area traps the wheel. Lists use `Table` or `divide-y` with `py-table-cell-y`.
Radii are details 2px, supporting 4px, controls 6px, panels 8px and dialogs
12px. Avatars and switches remain circular/capsule. Ordinary content is
shadow-free; floating overlays use restrained shadows.

## Layout and responsiveness

The application shell fills the viewport. Target content gutters are 16px below
640px, 24px from 640px, and 32px from 1024px. Expanded/collapsed navigation
measures 240/72px; the target header is 64px.
Navigation becomes the existing drawer below 1024px.

| Width mode | Target use / constraint                                         |
| ---------- | --------------------------------------------------------------- |
| `fluid`    | Lists, dashboard, app states; all available inner width         |
| `wide`     | Detail and complex permission/multi-section editors; max 1280px |
| `narrow`   | Focused forms and wizard default; max 768px                     |
| `prose`    | Static reading content; max 72ch                                |

Widths apply inside shared gutters, shrink to fit and never create page-level
horizontal scrolling. Header, footer offsets and focus/anchor scroll padding use
the same semantic tokens. The shared runtime now has a 64px header, 32px desktop gutters and PageShell
width modes; legacy feature consumers still await migration.

Breadcrumbs, optional actions and content share one light workspace and aligned gutters.
Form controls are 40px on desktop and 44px on narrow screens; icon, menu and
navigation targets remain at least 44px high.
Search and actions wrap on small screens; identity and status remain table
columns, with overflow confined to the table. Permission groups stack below
640px. Every create and edit page uses one sticky footer with reserved space and
safe-area padding; on a form that fits the screen it simply sits at the end.
Dialog forms keep their pinned dialog footer (owner decision, 2026-11-30). Actions wrap or use measured overflow as
specified by the handbook, retaining one accessible interactive copy.
Long Property names truncate within a shrinking trigger; its chevron remains
visible, and the existing labelled picker reveals the full choice.

## Shared components and interactions

Reuse existing Radix/RHF components and their APIs. Buttons use a flat #023E8A
primary fill, outlined secondary actions, transparent ghosts and ocean text
links. Inputs/selects have white fills and visible control borders.
The target `PageShell` owns breadcrumbs, page actions, width and one semantic h1.
Lists may visually hide that heading; details/forms show compact useful identity
or task context. Scope and availability belong in content/state surfaces without
a repeated title band. `AppShell` alone owns the authenticated main landmark.
`PageContainer` remains a deprecated compatibility adapter for tests/stories;
all current production app pages use PageShell and new consumers are blocked.

Page creation belongs beside navigation, search/filter beside results, item tasks
beside the entity, and submit/cancel in the form action bar. At most one primary
action per scope; feature logic owns authorization, revisions and write semantics.
The root breadcrumb uses Home. Repeated back/create page actions use short text
plus icons from the shared presets while retaining descriptive accessible names.
Global User detail shares Account/Access tabs while retaining independent
feature-owned writes. Legacy Access and delegated routes remain valid. Long role
forms use the shared sticky footer, semantic no-op guards and persistent recovery.

Login uses a dedicated auth shell. Startup/session loading, 404 and full-page
render failures use a recovery shell; ordinary data/authorization states keep the
app shell. RecoveryLayout provides one main, title and focused h1 without
requiring application providers. The login form retains its dedicated 28rem
reading width within the narrow policy. Redirect-only branches have an explicit
no-content exemption.
Tabs use one underline pattern with selected color and a structural baseline.
Tables use compact pale headers, 56px operational rows and quiet horizontal
separators; genuinely wide tables scroll inside their labelled region.
Badges pair status text with semantic surfaces. Avatars use derived initials;
they add no server fields.

Cards remain available for discrete grouped content; headings and separators
organize permission groups without nested cards. Role permissions use an
Accordion with four desktop columns, two from 640px and one on smaller screens.
Filters align right and wrap on narrow screens; accordion headings underline
on hover without changing their background. Dialogs and sheets retain
focus trapping, Escape and focus return, with large close targets.
Notifications, validation, saving, success, conflict, empty and loading states
use the same semantic palette. Shared notifications expire after three active
seconds and show a shrinking bottom progress line. Hover, keyboard focus and
hidden tabs pause the clock. Recovery controls and blocking page states persist
after expiry; saved changes with failed revalidation report a warning rather
than a failed write. See [shared operation feedback](ui/notification-feedback.md).

Keyboard focus, inline labels, explicit error text, disabled constraints,
pending-write guards, confirmation and dirty-form recovery remain required.
No critical action depends on hover. Motion respects reduced-motion preferences.
Contrast measurements and browser observations are implementation evidence,
not a claim of a complete WCAG audit.

## Ownership

`apps/src/index.css` owns semantic values; `apps/tailwind.config.cjs` maps them
to reusable utilities. Shared components own variants and states; feature
components own composition. See [UI token reference](ui/ui-token-reference.md).
The single light theme ignores old dark preferences without removing unrelated
storage. The theme toggle, provider and dark token overrides are removed.

## Supersession and evidence

This contract supersedes earlier titleless-only page framing, 76px/36px target
shell measurements, large generic page titles, separated-only global user
presentation, and top role-submit placement. Shell measurements now use the
shared foundation tokens. Users now shares Account/Access tabs, and long Access
editors use the common footer. Old compatibility consumers remain for deferred cleanup.
Unchanged Ocean Blue palette values above remain the default inputs. Adjustments
require named semantic tokens and measured contrast; do not add feature palette
literals. [PS-0 verification](evidence/page-system-ps0-verification.md) records the
initial contract slice; [foundation verification](evidence/page-system-foundations-verification.md)
and later feature records retain their original tested scope. New implementation
must add its own evidence.
