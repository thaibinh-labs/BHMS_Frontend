# BHMS UI Token Reference

**Status:** Gate U1 baseline, 2026-09-26.

`apps/src/index.css` defines token values and `apps/tailwind.config.cjs` maps
them to the public Tailwind utilities below. Components must use these semantic
roles instead of raw palette classes. A locally unique structural value needs a
written reason in the UI change template.

| Group | Token / utility | Intent and permitted consumers |
| --- | --- | --- |
| Surfaces | `background`, `card`, `popover`, `muted` | Page, contained surface, overlay surface, and subdued context. |
| Content and borders | `foreground`, `muted-foreground`, `border`, `input` | Readable text, secondary text, boundaries, and controls. |
| Brand | `brand`, `brand-foreground` | `#48CAE4` establishes visual recognition in non-action contexts. Dark teal `#083344` is the harmonious foreground on brand surfaces; neither token is the primary action colour. |
| Actions and focus | `primary`, `secondary`, `destructive`, `ring` | `primary` and `ring` use accessible cyan `#0E7490` for actions and keyboard focus. |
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

## Supported-theme checks

The supported v1 theme is the default light theme. The retained `.dark` token
set preserves compatibility only; it is not a persisted theme feature.

## Light Clinical UI decision

The system uses a neutral light canvas: `background` is `#F8FAFC`, contained
surfaces are white, and borders are `#CBD5E1`. `brand` is the brighter cyan
`#48CAE4`, with dark teal `#083344` for text on brand surfaces; it communicates
BHMS identity without being used for primary actions. `primary` and `ring` are
the darker cyan `#0E7490`, paired with white foregrounds to keep primary
actions and focus indicators accessible.

| Pair | Contrast target | Gate U1 result |
| --- | --- | --- |
| `foreground` on `background` | 4.5:1 normal text | 17.06:1 |
| `primary-foreground` on `primary` | 4.5:1 normal text | 5.36:1 |
| `brand-foreground` on `brand` | 4.5:1 normal text | 6.92:1 |
| `destructive-foreground` on `destructive` | 4.5:1 normal text | 5.55:1 |
| `success-foreground` on `success` | 4.5:1 normal text | 5.07:1 |
| `information-foreground` on `information` | 4.5:1 normal text | 6.40:1 |
| `warning-foreground` on `warning` | 4.5:1 normal text | 8.18:1 |

Storybook splits this contract into `UI/Tokens/Colors`, `Typography`,
`Spacing`, `Sizing`, `Elevation`, `Motion`, and `Layering`. The colours story
covers native keyboard focus. The core primitives retain `focus-visible` ring
classes; overlay focus return remains owned by Radix.
