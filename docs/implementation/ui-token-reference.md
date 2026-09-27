# BHMS UI Token Reference

**Status:** Gates 1–2 baseline, Ocean Blue palette revision, 2026-09-26.

`apps/src/index.css` defines token values and `apps/tailwind.config.cjs` maps
them to the public Tailwind utilities below. Components must use these semantic
roles instead of raw palette classes. A locally unique structural value needs a
written reason in the UI change template.

| Group | Token / utility | Intent and permitted consumers |
| --- | --- | --- |
| Surfaces | `background`, `card`, `popover`, `muted` | Page, contained surface, overlay surface, and subdued context. |
| Content and borders | `foreground`, `muted-foreground`, `border`, `input` | Readable text, secondary text, boundaries, and controls. |
| Brand | `brand`, `brand-foreground` | Compatibility aliases for the template's `primary` / `primary-foreground`; use `primary` for template-matched actions. |
| Actions and focus | `primary`, `primary-hover`, `primary-active`, `primary-foreground`, `secondary`, `destructive`, `ring` | `primary` uses `#2196F3`, hover `#1976D2`, active `#0D47A1`, and white foreground. Focus uses `#2196F3` in light mode and `#64B5F6` in dark mode. |
| Palette | `ocean-50` through `ocean-950` | Stable RGB brand ramp from the template, including `ocean-50` `#E3F2FD`, `ocean-200` `#90CAF9`, `ocean-500` `#2196F3`, and `ocean-900` `#0D47A1`. |
| Sidebar | `sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-primary-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border`, `sidebar-ring` | Sidebar surface, text, primary item, active/hover item, boundary, and focus roles. |
| Operational status | `success`, `warning`, `information`, `destructive` | State labels, icons, and feedback; never infer business lifecycle from the token. |
| Disabled | `disabled`, `disabled-foreground` | Non-interactive visual state; the native disabled attribute remains authoritative. |
| Overlay | `overlay`, `z-shell`, `z-overlay` | Dialog/sheet backdrop and stable shell/overlay layering. |
| Typography | `text-page-title`, `text-section-title`, `text-body`, `text-label`, `text-table` | Page, section, body, helper/label, and table roles. |
| Spacing and sizing | `p-page`, `gap-section`, `gap-toolbar`, `gap-form`, `h-control`, `h-touch`, `h-table-row` | Default operational spacing and control/table density. |
| Elevation and motion | `shadow-operational`, `shadow-raised`, `duration-fast`, `duration-standard`, `ease-standard` | Surfaces and interaction feedback only. |

## Default operational density

- Controls use a 36px base height; touch-first controls may use the 44px
  minimum token.
- Tables use 44px rows, 12px horizontal cell padding, 10px vertical cell
  padding, and the table text role. Lists retain horizontal scrolling unless a
  feature documents another responsive strategy.
- Page, section, toolbar, and form gaps are 24px, 20px, 12px, and 16px.
- Breakpoints remain Tailwind's named `sm`, `md`, `lg`, `xl`, and `2xl`
  breakpoints. A feature owns its responsive decision.

## Theme contract

Gate 1 defines both light and dark semantic token values. Gate 2 adds an
app-level theme provider and an accessible shell toggle. The default is light
when `bhms.ui.theme.v1` is absent or invalid; a selected theme is stored under
that key and applied through the root `.dark` class with Tailwind's
`darkMode: 'class'`. If browser storage is unavailable, the current tab still
applies the selected theme in memory.

## Ocean Blue semantic mappings

Token values follow the template's RGB triplets so Tailwind opacity modifiers
such as `bg-primary/10` work. The Ocean Blue ramp stays constant across themes;
semantic roles switch values between light and dark.

| Role | Light | Dark |
| --- | --- | --- |
| Background / foreground | `#F8FBFF` / `#0F172A` | `#080E1A` / `#E2ECF9` |
| Card and popover | `#FFFFFF` / `#0F172A` | `#0F1728` / `#E2ECF9` |
| Primary / foreground | `#2196F3` / `#FFFFFF` | `#2196F3` / `#FFFFFF` |
| Primary hover / active | `#1976D2` / `#0D47A1` | `#42A5F5` / `#64B5F6` |
| Secondary / foreground | `#E3F2FD` / `#0D47A1` | `#142036` / `#90CAF9` |
| Muted / foreground | `#EDF5FD` / `#5B748A` | `#121C30` / `#94AAC7` |
| Accent / foreground | `#90CAF9` / `#0D47A1` | `#90CAF9` / `#080E1A` |
| Border / input | `#DBEAFA` | `#1E2D48` |
| Focus ring | `#2196F3` | `#64B5F6` |

The BHMS `brand` alias follows the template primary pair for compatibility with
existing shell/auth callers. Button primary, hover, and active classes use the
template's explicit tokens. Badge defaults and status variants use the
template's low-opacity backgrounds and semantic text colors. Cards, inputs,
selects, and avatar fallbacks already use the matching surface and foreground
roles.

| Pair | Contrast target | Revised palette ratio |
| --- | --- | --- |
| `foreground` on `background` | 4.5:1 normal text | 17.20:1 |
| `primary-foreground` on `primary` | 4.5:1 normal text | 3.12:1 (template pair; below target) |
| `brand-foreground` on `brand` | 4.5:1 normal text | 3.12:1 (same compatibility pair) |

The primary foreground pair is copied from the template, but white text on
`#2196F3` falls below the 4.5:1 normal-text target. This is a source-design
accessibility limitation, not an AA pass. Status variants use tinted fills and
semantic colored text as in the template rather than solid status fills.

Storybook splits this contract into `UI/Tokens/Colors`, `Typography`,
`Spacing`, `Sizing`, `Elevation`, `Motion`, and `Layering`. The colours story
covers native keyboard focus. The core primitives retain `focus-visible` ring
classes; overlay focus return remains owned by Radix.
