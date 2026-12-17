# Visual design

A deep-blue sidebar, a white workspace and one light theme. Page structure and actions are in the
[page patterns](ui/page-pattern-handbook.md).

`apps/src/index.css` owns the values and `apps/tailwind.config.cjs` maps them to utilities.
Components never contain colour literals. See the [token reference](ui/ui-token-reference.md).

## Colours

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

`--brand-gradient` is used only on login and full-page error screens.

## Charts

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

Colour is never the only signal: each series has a label and each chart offers its data as a
table. No pie charts, dual axes or 3-D.

## Type, spacing and shape

- Inter, Segoe UI, then system sans. Weights 400, 500 and 600.
- 20px entity titles, 17px section headings, 14px body, 12px secondary text, 16px inputs on mobile.
- Spacing on a 4px scale. `FormDialog` owns dialog padding.
- Radius: 6px controls, 8px panels, 12px dialogs. No shadows except on floating layers.

## Layout

| Width | Use | Max |
| --- | --- | --- |
| `fluid` | Lists and dashboard | none |
| `wide` | Detail and complex editors | 1280px |
| `narrow` | Forms and wizards | 768px |
| `prose` | Reading | 72ch |

Page gutters are 16px, 24px from 640px and 32px from 1024px. The header is 64px; the sidebar is
240px, 72px collapsed, and becomes a drawer below 1024px.

## Interaction

- Controls are 40px on desktop and 44px on small screens.
- Tables have compact headers and 56px rows, and scroll inside their own region.
- Badges show status as text with colour.
- Notifications expire after three seconds; see [feedback](ui/notification-feedback.md).
- Keyboard focus is always visible, motion respects reduced-motion, and nothing important depends
  on hover.
