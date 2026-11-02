# BHMS UI Token Reference

**Runtime snapshot:** Calm enterprise blue foundations and all current surfaces implemented; basic validation closure recorded 2026-10-11.
**Target contract:** [DESIGN.md](../DESIGN.md) and the
[page-pattern handbook](page-pattern-handbook.md), agreed 2026-10-10.
PS-1 implements shared tokens/layouts; [foundation APIs](page-system-foundations.md) and [verification](../evidence/page-system-foundations-verification.md) describe current support.
The Ocean Blue palette supersedes monochrome and the earlier gradient shell.

Source: [DESIGN.md](../DESIGN.md).
Values: `apps/src/index.css`; utilities: `apps/tailwind.config.cjs`.

## Runtime-to-target migration

| Concern                       | Current runtime                                                                          | Target                                                                    | Delivery                  |
| ----------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------- |
| Header                        | `h-header`: 64px (applied)                                                               | 64px; shared sticky/scroll offsets                                        | PS-1                      |
| Content gutter                | 16px / 24px / 32px (applied)                                                             | 16px below 640; 24px from 640; 32px from 1024                             | PS-1                      |
| Page heading                  | PageShell has one hidden/compact h1; title utility 20/28; compatibility frames remain titleless; production pages migrated | Required title; one semantic hidden/compact h1; entity 20/28              | PS-1, consumers PS-2–PS-4 |
| Width                         | PageShell width modes implemented; current production surfaces migrated; compatibility consumers retained | fluid; wide max 1280px; narrow max 768px; prose max 72ch                  | PS-1–PS-4                 |
| Form placement                | FormActionBar adopted by Users/Access; old role top toolbar removed                      | Short inline / long sticky footer with reserved space                     | PS-1–PS-3                |
| Mobile input text             | 16px mobile input token applied to input/select/textarea                                 | 16px text; 44px field height                                              | PS-1                      |
| Brand / status                | Existing RGB-channel semantic palette below                                              | Retain by default; any adjustment needs named token and contrast evidence | PS-1                      |
| Spacing / shape / row targets | Existing scale, 2/4/6/8/12px radii, 56px rows, 44px frequent targets                     | Retain; rows expand for content                                           | PS-1                      |

The following table describes existing utilities, not a claim that target values
are adopted by every feature page. Do not compensate for old tokens with feature-local literals.

| Semantic utility                                               | Purpose                                                               |
| -------------------------------------------------------------- | --------------------------------------------------------------------- |
| bg-ocean-950 / bg-sidebar                                      | Solid deep-navy navigation surface                                    |
| bg-primary / hover:bg-primary-hover / active:bg-primary-active | #023e8a / #0077b6 / #03045e action states                             |
| bg-brand-gradient                                              | Intentional full-page brand surfaces such as auth and recovery        |
| bg-background / bg-card                                        | Opaque white workspace and discrete content                           |
| data-layout="content" / PageShell                          | Supported page framing with a semantic title and explicit content width |
| text-brand-foreground / text-brand-muted                       | White and soft cyan text on gradient surfaces                         |
| bg-muted / bg-secondary                                        | Supporting surfaces and tonal secondary buttons                       |
| text-foreground / text-muted-foreground                        | Primary and secondary text                                            |
| bg-primary / hover:bg-primary-hover / active:bg-primary-active | Primary action states                                                 |
| bg-accent / text-accent-foreground                             | Selected navigation and picker options                                |
| border-border / border-input                                   | Structure versus interactive control boundaries                       |
| ring-ring                                                      | Accessible keyboard focus with offset                                 |
| bg-success-surface / text-success                              | Explicit success feedback                                             |
| bg-warning-surface / text-warning                              | Warnings and mock-data notice                                         |
| bg-destructive-surface / text-destructive-text                 | Error and validation feedback                                         |
| bg-information-surface / text-information                      | Informational status                                                  |
| px-content                                                     | Responsive workspace content gutter                                   |
| w-sidebar / w-sidebar-collapsed / h-header                     | 240px / 72px navigation proportions and 64px header                   |
| h-control / min-h-touch                                        | 40px desktop control, 44px narrow/touch target                        |
| h-table-row                                                    | 56px compact body rows; header uses h-control                         |
| rounded-detail/supporting/control/card/overlay                 | 2/4/6/8/12px shape hierarchy                                          |
| shadow-operational / shadow-raised                             | No shadow / floating overlay                                          |
| z-notification                                                 | Notification portal above dialogs, using the shared layer token       |

The `ocean-*` scale mirrors the supplied #03045e → #caf0f8 palette. RGB-channel
variables preserve Tailwind opacity utilities. Status surface tokens
avoid repeating opacity formulas inside individual components. Ordinary controls
use explicit input borders, while hairlines alone never serve as focus cues.
Selected and error states retain labels or structural indicators as well as color.

The UI uses one theme. No component should add a dark override or theme storage
dependency. Font availability affects exact glyph metrics; no font is downloaded.

Reuse existing component APIs and behavior. Shared underline tabs retain Radix
keyboard handling; dialogs retain focus management; forms retain RHF validation,
mutation constraints and accessible errors. Match the reference's proportions
without copying its illustrative business records or proposed unreleased flows.

Shared type roles include `text-page-title` (20/28), `text-section-title` (17/24),
`text-body` (14/21), and `text-metadata` (12/18). Page width values and sticky
geometry live in index.css; Tailwind exposes matching max-width utilities.

## Links and confirmation layouts

- Use `standaloneLinkDecoration` from `@/components/ui/link` for standalone text
  links and link-style actions: no underline at rest, underline on hover and
  `focus-visible`. `Button variant="link"`, shared `Link`, and `TablePrimaryLink`
  apply this convention. Table identity cells may keep decoration limited to the
  primary label through their existing group hover/focus classes.
- Use `proseLinkDecoration` for links embedded in sentences or paragraphs so they
  remain underlined at rest. Select context explicitly; do not apply a global
  anchor rule or change sidebar, tab, breadcrumb, tile, or scope navigation.
- Preserve existing colors, focus indicators, active states, and disabled/loading
  semantics when sharing decoration. The helpers only control text decoration.
- Confirmation forms use `confirmationFieldsClassName` for a single-column
  `gap-form` layout and `confirmationLabelClassName` for acknowledgement labels
  with `gap-toolbar` and a 44px minimum target. `ConfirmationFieldGroup` keeps a
  control and its feedback together with an 8px internal gap.
- Use `InputField reserveErrorSpace={false}` and conditional `FieldError` elements
  in compact confirmations. Errors remain directly below their controls, grow
  with their text, retain stable IDs and conditional `aria-describedby`, and use
  the existing alert announcement. Do not alter validation or the default error
  reservation in create/edit forms.
- Reuse `confirmationFooterClassName` for confirmation footers with wrapping
  labels and 44px minimum button targets. Preserve DOM/action order, dialog roles,
  initial focus, pending-state exit restrictions, and dismissal behavior.
- Lifecycle dialogs use `max-w-lg`; create/edit dialog widths and layouts retain
  their existing values. Test long text, narrow/short viewports, and actual 200%
  browser zoom before accepting visual changes.
