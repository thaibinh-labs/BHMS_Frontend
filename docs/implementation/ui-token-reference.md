# BHMS UI Token Reference

**Current contract:** Ocean Blue compact light shell, implemented 2026-10-07.
Supersedes the monochrome palette and the previous Ocean Ledger gradient shell.

Source: [DESIGN.md](../DESIGN.md).
Values: `apps/src/index.css`; utilities: `apps/tailwind.config.cjs`.

| Semantic utility                                               | Purpose                                                          |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| bg-ocean-950 / bg-sidebar                                      | Solid deep-navy navigation surface                               |
| bg-primary / hover:bg-primary-hover / active:bg-primary-active | #023e8a / #0077b6 / #03045e action states                        |
| bg-brand-gradient                                              | Intentional full-page brand surfaces such as auth and recovery   |
| bg-background / bg-card                                        | Opaque white workspace and discrete content                      |
| data-layout="content" / PageContainer                          | Titleless white page frame with optional breadcrumbs and actions |
| text-brand-foreground / text-brand-muted                       | White and soft cyan text on gradient surfaces                    |
| bg-muted / bg-secondary                                        | Supporting surfaces and tonal secondary buttons                  |
| text-foreground / text-muted-foreground                        | Primary and secondary text                                       |
| bg-primary / hover:bg-primary-hover / active:bg-primary-active | Primary action states                                            |
| bg-accent / text-accent-foreground                             | Selected navigation and picker options                           |
| border-border / border-input                                   | Structure versus interactive control boundaries                  |
| ring-ring                                                      | Accessible keyboard focus with offset                            |
| bg-success-surface / text-success                              | Explicit success feedback                                        |
| bg-warning-surface / text-warning                              | Warnings and mock-data notice                                    |
| bg-destructive-surface / text-destructive-text                 | Error and validation feedback                                    |
| bg-information-surface / text-information                      | Informational status                                             |
| px-content                                                     | Responsive workspace content gutter                              |
| w-sidebar / w-sidebar-collapsed / h-header                     | 240px / 72px navigation proportions and 76px header              |
| h-control / min-h-touch                                        | 40px desktop control, 44px narrow/touch target                   |
| h-table-row                                                    | 56px compact body rows; header uses h-control                    |
| rounded-detail/supporting/control/card/overlay                 | 2/4/6/8/12px shape hierarchy                                     |
| shadow-operational / shadow-raised                             | No shadow / floating overlay                                     |
| z-notification                                                 | Notification portal above dialogs, using the shared layer token  |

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
