# BHMS UI Token Reference

**Status:** current restrained monochrome contract, 2026-10-01. Supersedes
the initial 18px/24px shape mapping and the Ocean Blue palette revision.
Historical gate evidence remains unchanged.

Source: [DESIGN.md](../DESIGN.md). Reconciliation and ownership:
[design-migration-analysis.md](./design-migration-analysis.md).

`apps/src/index.css` defines RGB-channel tokens; `apps/tailwind.config.cjs`
maps them to semantic utilities, preserving opacity modifiers. Components use
semantic roles rather than raw palette classes. The Ocean ramp has no remaining
source consumers and was removed with its Storybook demonstration.

## Resolved reference rules

- Primary actions use `#0a0a0a` / `#fafafa`, with no shadow. The tonal secondary
  variant is gray-filled; ghost remains transparent for menus/icon actions.
- Only errors/destructive actions use red. Success, warning and information APIs
  remain available with neutral styling and explicit labels/icons. Required-field
  markers are neutral because a requirement is not an error.
- Shape depends on component role: 2px checkbox; 4px badge/menu item/tooltip;
  6px button/input/textarea/select trigger/navigation/tab group; 8px card,
  alert, notification, dropdown/select menu/popover; 12px dialog. Avatars and
  switches remain circular/capsule-shaped. Sheets attached to viewport edges
  remain square. This replaces the reference's blanket pill/card rounding.
- Default in-page containers are flat with one border. `shadow-operational`
  resolves to no shadow; `shadow-raised` is reserved for floating overlays.
  Group related content with spacing and headings before introducing a nested
  container. Avoid stacking decorative cards, border outlines and shadows.
- Muted foreground is darkened from source `#737373` to `#6b6b6b` for readability
  on `#f5f5f5`. Focus retains a 2px neutral ring with offset. Hairline borders
  are not the sole keyboard focus cue. Invalid form controls have red borders.
- Error text uses `destructive-text` (`#b91c1c` in light mode) so it remains
  readable on canvas and red-tinted feedback. Destructive fills stay `#e7000b`.
- The source defines light only. Dark is an application-owned neutral extension;
  existing toggle and `bhms.ui.theme.v1` preference remain intact.
- The allowed Geist/Inter/system fallback stack is used without a new font
  download. Exact Geist rendering is not asserted. Check Vietnamese glyphs on
  the actual deployment platforms before requiring exact font metrics.
- Rentix keeps its original raster mark with CSS grayscale rendering and a
  neutral wordmark. Its existing tonal artwork is a brand-asset exception to the
  no-decorative-imagery rule; no new artwork or colored surface was added.
- Keep compact operational spacing. The reference's `48-80px` showcase section
  range is not copied into CSS or applied to forms/tables.

## Public utilities

| Group | Utilities | Consumers and intent |
| --- | --- | --- |
| Surfaces | `background`, `card`, `popover`, `muted`, `input-surface` | Canvas, content, overlay, subdued context, control fill. `input` still means border. |
| Text and boundaries | `foreground`, `muted-foreground`, `border`, `input` | Readable content and hairline edges. |
| Actions | `primary`, `primary-hover`, `primary-active`, `primary-foreground`, `secondary`, `secondary-foreground`, `accent`, `accent-foreground` | Dark/light inversion, tonal secondary and hover/selection. |
| Compatibility brand | `brand`, `brand-foreground` | Neutral aliases for primary; do not introduce colored branding through these roles. |
| Focus | `ring`, `sidebar-ring` | Visible keyboard rings; native focus and Radix ownership preserved. |
| Status | `success`, `warning`, `information`, `destructive`, `destructive-text` and foreground pairs | Labels/icons retain meaning; only destructive/error is red. |
| Sidebar | `sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-primary-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border` | Navigation surface and active/hover states. |
| Disabled/overlay | `disabled`, `disabled-foreground`, `overlay`, `z-shell`, `z-overlay` | Unavailable presentation and stable layering; native disabled semantics remain authoritative. |
| Shape | `rounded-detail`, `rounded-sm`, `rounded-control`, `rounded-card`, `rounded-overlay` | 2px details, 4px supporting elements, 6px controls, 8px containers, 12px dialogs. Legacy sm/md/lg map to 4px/6px/8px. |
| Composition | `max-w-page`, `p-card`, `p-page`, `gap-section`, `gap-toolbar`, `gap-form` | 1280px page cap, 20px card padding, compact operating rhythm. |
| Type | `text-page-title`, `text-section-title`, `text-body`, `text-label`, `text-table` | 30px/600, 18px/600, 14px body, 14px field label, 14px table. 12px captions/badges are explicit exceptions. |
| Density | `h-control`, `h-touch`, `h-table-row`, `px-table-cell-x`, `py-table-cell-y` | 36px controls, 44px touch token, 44px table-header height, 12px/10px cell padding. Actual body row height follows content. |
| Elevation/motion | `shadow-operational`, `shadow-raised`, `duration-fast`, `duration-standard`, `ease-standard` | Flat in-page surfaces and floating overlay shadow; 150ms/200ms motion. |

## Light and dark mappings

| Role | Light | Dark extension |
| --- | --- | --- |
| Background / foreground | `#f5f5f5` / `#0a0a0a` | `#0a0a0a` / `#fafafa` |
| Card/popover / foreground | `#ffffff` / `#0a0a0a` | `#171717` / `#fafafa` |
| Sidebar / foreground | `#fafafa` / `#0a0a0a` | `#171717` / `#fafafa` |
| Input fill | `#f5f5f5` | `#262626` |
| Primary / foreground | `#0a0a0a` / `#fafafa` | `#fafafa` / `#0a0a0a` |
| Primary hover / active | `#171717` / `#262626` | `#e5e5e5` / `#d4d4d4` |
| Secondary/muted / foreground | `#f5f5f5` / `#0a0a0a` (secondary) | `#262626` / `#fafafa` (secondary) |
| Muted foreground | `#6b6b6b` | `#a3a3a3` |
| Accent/sidebar active / foreground | `#e5e5e5` / `#0a0a0a` | `#404040` / `#fafafa` |
| Border/input border | `#e5e5e5` | `#404040` |
| Focus ring | `#737373` | `#a3a3a3` |
| Destructive / foreground | `#e7000b` / `#ffffff` | `#ff6467` / `#0a0a0a` |
| Destructive text | `#b91c1c` | `#ff6467` |
| Success / warning / information | `#171717` / `#404040` / `#525252` | `#fafafa` / `#e5e5e5` / `#d4d4d4` |

The default theme is light when the storage key is absent/invalid. Dark is applied
through root `.dark`; blocked storage still allows an in-memory preference.
Explicit `.light` and `.dark` scopes also support isolated Storybook comparisons.

Default cards and other in-page containers have a hairline border and no
shadow. Floating menus, popovers, notifications and dialogs keep the neutral
`shadow-raised` role. Padding remains 20px; touch targets and typography are
independent of corner radius.

Page, section, toolbar and form spacing remain 24px, 20px, 12px and 16px.
Lists retain horizontal scrolling until a feature supplies its own responsive
record. Breakpoints remain Tailwind's `sm`, `md`, `lg`, `xl`, `2xl`.

## Verification contract

Use `UI/Tokens` stories for colors, typography, spacing, sizing/shape, elevation,
motion and layering. Use meaningful variant/state stories for primitives and
operational composites. Source ratios are not full accessibility evidence:
review tinted backgrounds, opacity utilities, keyboard focus, overlays, long
Vietnamese strings and narrow layouts in the browser. Record focused-test,
mock-browser and live-backend evidence separately.

## Shape rationale and references

The values above are BHMS choices, informed by
[Atlassian's role-based radius guidance](https://atlassian.design/foundations/radius).
Controls use a shared shape, smaller details use smaller corners, and larger
containers have a restrained increase in radius. Circles are reserved for
components whose geometry or meaning calls for them.

[Atlassian's elevation guidance](https://atlassian.design/foundations/elevation/)
supports flat bordered containers and reserving elevation for intentional layering.
The exact values are a project decision, not a universal definition of professional
UI. See [shape-refinement-verification.md](./shape-refinement-verification.md) for
implementation and evidence.

For future screens, keep one dominant action in each page or modal context and
use secondary/outline/ghost variants for related supporting actions. Match control
heights within action groups, preserve aligned gutters, and avoid outlining every
nested section. This follows
[Carbon's button hierarchy guidance](https://www.carbondesignsystem.com/building-blocks/core/components/button/guidelines).
Component variant galleries may intentionally show multiple emphasized variants;
they are demonstrations rather than a production action layout.
