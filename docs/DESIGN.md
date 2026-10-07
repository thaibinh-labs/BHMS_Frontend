# BHMS — Ocean Blue

**Current implementation direction:** 2026-10-07, Ocean Blue compact shell, one light theme.

This design uses a deep-ocean navigation surface and a white operational
workspace. Primary actions use `#023E8A`; hover, active, selection and focus
states use the supplied ocean scale. Typography, whitespace and quiet
separators organize the working content.

The design applies to members, member access and role creation. The application
retains its released routes, Vietnamese labels, authorization boundaries and
API contracts. Access editors use grouped permissions and a separate confirmed
member-removal action. A replacement home screen remains outside this slice.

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

The font stack is Inter, Segoe UI and system sans without a font download.
Actual rendering depends on locally available fonts. Desktop page titles are
28/34px, mobile titles 25/31px, section headings 17/24px, body/table 14/21px,
secondary copy 12/18px. Weights are 400, 500 and 600.

Spacing follows 4, 8, 12, 16, 20, 24, 32, 36 and 48px.
Radii are details 2px, supporting 4px, controls 6px, panels 8px and dialogs
12px. Avatars and switches remain circular/capsule. Ordinary content is
shadow-free; floating overlays use restrained shadows.

## Layout and responsiveness

The application shell fills the viewport. Content gutters are 36px desktop,
24px tablet and 16px phone.
Expanded/collapsed navigation measures 240/72px; the header is 76px.
Navigation becomes the existing drawer below 1024px.

Breadcrumbs, optional actions and content share one light workspace and aligned gutters.
Form controls are 40px on desktop and 44px on narrow screens; icon, menu and
navigation targets remain at least 44px high.
Search and actions wrap on small screens; identity and status remain table
columns, with overflow confined to the table. Permission groups stack below
640px. Editor actions stay in normal document flow and expand on phones.
Long Property names truncate within a shrinking trigger; its chevron remains
visible, and the existing labelled picker reveals the full choice.

## Shared components and interactions

Reuse existing Radix/RHF components and their APIs. Buttons use a flat #023E8A
primary fill, outlined secondary actions, transparent ghosts and ocean text
links. Inputs/selects have white fills and visible control borders.
PageContainer is the titleless content frame: breadcrumbs and optional actions
share the same white canvas as the page content. Scope and availability context
belongs in the page content or state surface; pages do not repeat a standalone
title band.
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
than a failed write. See [shared operation feedback](implementation/notification-feedback.md).

Keyboard focus, inline labels, explicit error text, disabled constraints,
pending-write guards, confirmation and dirty-form recovery remain required.
No critical action depends on hover. Motion respects reduced-motion preferences.
Contrast measurements and browser observations are implementation evidence,
not a claim of a complete WCAG audit.

## Ownership

`apps/src/index.css` owns semantic values; `apps/tailwind.config.cjs` maps them
to reusable utilities. Shared components own variants and states; feature
components own composition. See [UI token reference](implementation/ui-token-reference.md).
The single light theme ignores old dark preferences without removing unrelated
storage. The theme toggle, provider and dark token overrides are removed.
