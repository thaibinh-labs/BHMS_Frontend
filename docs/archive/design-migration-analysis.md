# DESIGN.md migration analysis

Date: 2026-10-01. Status: source audit and proposed implementation sequence.

Implementation follow-up: see [design-migration-verification.md](../evidence/design-migration-verification.md)
for the delivered migration and verification. The findings below retain the
pre-migration baseline.

Historical reference: the monochrome DESIGN.md at the time of this audit.
[DESIGN.md](../DESIGN.md) now defines the Ocean Blue implementation and supersedes
the palette proposals below. Target: the existing `apps` React/Vite application.
This document records the analysis requested before changing the UI. Recommendations
below are proposed adaptations; no runtime styling or behavior was changed by this audit.

## 1. Conclusion and scope

Apply the reference through the existing semantic tokens, shared primitives, and
page composition. The project already has the right architectural layers; a new
component library or framework migration is unnecessary for this visual direction.

The visual change is substantial: Ocean Blue becomes monochrome, interactive
elements become pill-shaped, containers use 24px corners, and elevations become
neutral. The design is a style reference, not a complete BHMS interaction contract.
It describes a component showcase and does not specify operational tables,
permission states, financial workflows, mobile navigation, or a dark palette.

Keep the operational structure and Vietnamese product copy. Retain React 18,
Tailwind 3, Yarn, Radix, component barrels, React Hook Form, Zod, session behavior,
route guards, URL filter ownership, and API contracts. Apply visual changes to
those existing contracts. Do not create business screens solely to demonstrate
the design.

## 2. Verified project baseline

| Source                                                                       | Observed implementation                                                                                                                   | Migration implication                                                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/package.json`                                                          | React 18, Vite 5, Tailwind 3.4, CVA, Radix, Lucide, Storybook, Vitest, Playwright                                                         | Reuse installed tooling; translate the reference into Tailwind 3 configuration.                                                       |
| `apps/src/index.css`                                                         | RGB semantic variables, Ocean Blue light/dark palettes, 14px body role, 13px table role, 12px label role, 36px controls, 44px touch token | Central starting point for colors, typography, density, and shadows. Body has no explicit global font-size declaration.               |
| `apps/tailwind.config.cjs`                                                   | RGB/opacity helper, semantic utilities, one 14px base radius with derived 12px/10px sizes, Inter stack                                    | Preserve token format; add named radii rather than changing one radius and accidentally reshaping every primitive.                    |
| `apps/src/components/ui`                                                     | Existing Button/Input/Card/Badge/Select/Dialog/Sheet and other primitive families                                                         | Adapt styles and variants in place.                                                                                                   |
| `apps/src/components/layouts`                                                | Desktop collapse, mobile sheet, titleless PageContainer, SidebarBrand, two-column auth layout                                             | Restyle shell and login; retain navigation behavior. Content owns breadcrumbs and optional actions on one white canvas.               |
| `apps/src/lib/theme/theme-provider.tsx`                                      | Light/dark toggle, root `.dark`, stored `bhms.ui.theme.v1` preference                                                                     | A light-only reference cannot automatically replace the existing dark contract.                                                       |
| `apps/src/app/router.tsx`, `route-catalog.ts`, `routes/app/module-entry.tsx` | Catalog-driven protected routes; all seven catalog entries currently unavailable                                                          | The runtime migration surface is login, shell, guards, and unavailable states. Shared table/form patterns can be reviewed in stories. |
| `apps/src/components/data-display`                                           | Presentational DataTable, URL-owned filters, presentation-only StatusBadge                                                                | Preserve component APIs and state meanings.                                                                                           |
| `apps/.storybook/preview.tsx`                                                | Imports application CSS; shared MemoryRouter decorator                                                                                    | Token changes flow into stories automatically; avoid adding nested routers.                                                           |

Verified render paths:

- `/` redirects to `/login`; login uses AuthLayout and the existing login form.
- `/app/*` enters ProtectedRoute, AppRoot, AppShell, and ModuleEntryRoute;
  PageContainer renders the breadcrumb context and permission or unavailable
  feedback on one white content canvas.
- SidebarNav consumes catalog metadata and session capabilities. Its styling
  can change without rewriting the catalog or access checks.
- `index.css` values flow through Tailwind semantic mappings into primitives,
  then into shell, auth, state surfaces, and operational composites.

## 3. Resolve reference inconsistencies first

| Issue in DESIGN.md                                                                                                                                  | Recommended interpretation for BHMS                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ember token says decorative accent; Destructive Action and Do/Don't reserve it for errors/destruction                                               | Use `#e7000b` only for destructive actions and error feedback. Remove the decorative interpretation from the implementation contract.                                                                                                           |
| Radii table/CSS include 6px, 10px, 14px; philosophy prohibits everything except 18px/24px                                                           | Use 18px for button/input/select/badge and 24px for cards/dialog containers. Document small-control, menu-item, tooltip, multiline-input, and edge-attached sheet exceptions. Do not make checkboxes 18px pills.                                |
| Opening text describes white primary fills; component specification uses dark fills; quick guide says `#171717` while button example says `#0a0a0a` | Standardize the primary button on `#0a0a0a` with `#fafafa` text. Keep `#171717` for solid badges and suitable interaction shades.                                                                                                               |
| Input resting fill appears as both `#fafafa` and `#f5f5f5`                                                                                          | Use `#f5f5f5` for controls and `#fafafa` for sidebar/subtle surfaces.                                                                                                                                                                           |
| Secondary Ghost is gray-filled, while current `ghost` means transparent                                                                             | Restyle `secondary` as the tonal gray action; keep `ghost` transparent for icon and menu affordances. Preserve public variant names.                                                                                                            |
| Focus is a 1px `#e5e5e5` ring without offset                                                                                                        | Retain a clearly visible neutral focus ring; treat the hairline as a border, not the sole keyboard-focus cue.                                                                                                                                   |
| Reference is light-only; current theme preference includes dark                                                                                     | Implement the light reference first and retain dark behavior with a separately specified neutral dark palette. Do not silently leave blue dark tokens or remove the toggle. Dark colors remain a proposed extension, not source-derived values. |
| Success/warning/information roles are absent                                                                                                        | Preserve existing variant APIs and text labels. For strict monochrome, style these tones neutrally and distinguish meaning with text/icons; reserve red for errors/destruction. This adaptation needs review in the state stories.              |
| `--section-gap: 48-80px` is a range, not a usable CSS length for `gap`                                                                              | Keep compact operational section/toolbar spacing; use fixed or responsive lengths for any showcase layout. Do not copy this declaration into functional CSS.                                                                                    |
| Tailwind v4 `@theme` example conflicts with the installed v3 configuration                                                                          | Map CSS variables through `tailwind.config.cjs`; no Tailwind upgrade is required.                                                                                                                                                               |

### Contrast and typography caveats

Local sRGB contrast calculations for the source values:

| Foreground / background | Ratio   | Implication against the repository's 4.5:1 normal-text target |
| ----------------------- | ------- | ------------------------------------------------------------- |
| `#0a0a0a` / `#fafafa`   | 18.97:1 | Suitable primary action pair.                                 |
| `#737373` / `#ffffff`   | 4.74:1  | Meets that target on cards.                                   |
| `#737373` / `#fafafa`   | 4.54:1  | Meets that target with little margin.                         |
| `#737373` / `#f5f5f5`   | 4.35:1  | Darken muted text on canvas and filled inputs.                |
| `#e5e5e5` / `#f5f5f5`   | 1.16:1  | Too subtle to rely on as the only focus indication.           |

These calculations concern opaque pairs only, not accessibility conformance.
Opacity utilities such as sidebar foreground `/75`, disabled opacity, and badge
tints must be reviewed on their actual backgrounds.

Geist is preferred by the reference and Inter is explicitly permitted. The
source search found an Inter font-family declaration but no bundled font or
explicit font loading in `apps/src`, `apps/public`, or `apps/index.html`.
Declaring Geist alone would also leave rendering dependent on fallbacks.
Start with the allowed fallback stack; if exact typography is required, add an
explicit font-loading decision and verify Vietnamese glyphs and layout.

Use 14px for operational body, field labels, and table cells. Keep 12px for
caption/badge roles only, reconciling the reference's caption exceptions with
its minimum-body-text rule. A 30px/600 page title suits the current shell;
48px display text belongs only where a real screen needs it.

## 4. Proposed semantic mapping

Keep RGB triplets because `withOpacity` generates `rgb(var(--token) / opacity)`.
Putting hex values directly into those existing variables breaks that contract.

| Existing semantic role                                                      | Proposed light value / rule                                                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `background`                                                                | `245 245 245` (`#f5f5f5`)                                                                                                 |
| `card`, `popover`                                                           | `255 255 255` (`#ffffff`)                                                                                                 |
| `sidebar`                                                                   | `250 250 250` (`#fafafa`)                                                                                                 |
| `foreground`, `card-foreground`, `popover-foreground`, `sidebar-foreground` | `10 10 10` (`#0a0a0a`)                                                                                                    |
| `primary` / `primary-foreground`                                            | `10 10 10` / `250 250 250`                                                                                                |
| `primary-hover`, `primary-active`                                           | Proposed neutral shades, e.g. `23 23 23`, `38 38 38`; verify interaction visibility.                                      |
| `secondary`, `muted`, new `input-surface` role                              | `245 245 245`; input fill needs its own semantic utility even when values match.                                          |
| `secondary-foreground`                                                      | `10 10 10`                                                                                                                |
| `muted-foreground`                                                          | Proposed `107 107 107` (`#6b6b6b`) for canvas safety; source `#737373` remains suitable on white.                         |
| `border`, `input`, `sidebar-border`                                         | `229 229 229` (`#e5e5e5`); `input` continues to mean border, not fill.                                                    |
| `accent`, `sidebar-accent` and their foregrounds                            | Neutral hover/selected surface and dark text; review selected-versus-hover distinction.                                   |
| `ring`, `sidebar-ring`                                                      | Visible neutral tone, proposed `115 115 115`; preserve current ring treatment until browser review supports changes.      |
| `destructive` / `destructive-foreground`                                    | `231 0 11` / white; also check translucent variants.                                                                      |
| `brand` aliases                                                             | Neutral compatibility mapping; logo artwork requires separate inspection.                                                 |
| `success`, `warning`, `information`, chart and disabled roles               | Explicit neutral mappings and readable label/icon differentiation; no blue compatibility leakage.                         |
| Shape and elevation                                                         | Add named 18px control and 24px card radii, 20px card spacing, source neutral card shadow, and zero filled-button shadow. |

Changing `--radius` alone is insufficient: Button small/large variants,
Textarea, Dialog, auth containers, navigation items, and state surfaces use
different utilities. Updating tokens alone also leaves `dark:text-ocean-100`
in Badge and the Ocean palette demonstration in Storybook.

## 5. Reuse and component change ledger

Paths below are relative to `apps/src` unless stated otherwise.

| Classification              | Component / file                                                             | Required work                                                                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Retain                      | Providers, router/catalog, SessionPort, API/query layer, login form behavior | Preserve contracts and authorization behavior.                                                                                                                      |
| Adapt                       | `components/ui/button/button.tsx`                                            | 18px shape across sizes, no filled shadow, monochrome variants; preserve Slot/loading/disabled behavior and transparent ghost actions.                              |
| Adapt                       | `components/ui/input/input.tsx`, Select, Textarea                            | Neutral input fill, appropriate named radius, visible focus; preserve refs, invalid/disabled/read-only semantics.                                                   |
| Adapt                       | `components/ui/card/card.tsx`                                                | 24px radius, neutral hairline/elevation, 20px section padding; adjust existing `p-6` and overrides without double padding.                                          |
| Adapt                       | `components/ui/badge/badge.tsx`, StatusBadge, Alert, notifications           | Solid/soft/outline appearance; neutral non-error states; preserve all variant APIs, labels, and live feedback.                                                      |
| Adapt                       | Dialog, Sheet, popovers, dropdowns, tooltip                                  | Consistent neutral surfaces and elevation; preserve Radix focus trap/return, dismissal, and overlay layering. Edge-attached sheets need explicit shape exceptions.  |
| Adapt                       | `components/layouts/app-shell.tsx`, SidebarNav, MobileNav                    | `#fafafa` sidebar, neutral active states, unchanged collapse/mobile flows; consider solid header fill instead of existing translucent backdrop treatment.           |
| Adapt                       | PageContainer                                                                | Shared content gutters, titleless white framing, breadcrumbs, and wrapping actions; preserve the existing state surfaces.                                           |
| Adapt                       | AuthLayout and state surfaces                                                | Replace blue decorative auth panel with neutral treatment; align surfaces/radii; retain error/forbidden/loading/unavailable messages.                               |
| Adapt                       | Table, DataTable, OperationalFilters, form composites                        | 14px readable operational text and coordinated controls; preserve state rendering, pagination and query ownership. Do not impose 48–80px showcase gaps.             |
| Inspect then adapt          | `components/brand/BHMS-logo.tsx`, `apps/public/brand/BHMS-mark.png`          | Wordmark `x` follows sidebar-primary, but PNG cannot be recolored by token mapping. Review artwork before claiming a fully monochrome identity. Retain BHMS lockup. |
| Replace visual content      | `components/ui/tokens/*.stories.tsx`                                         | Replace Ocean palette samples, reconcile light/dark previews and update typography/shape/elevation documentation.                                                   |
| Remove after consumer audit | Raw Ocean utilities/tokens, obsolete decorative auth elements                | Remove only after checking application, story, and test consumers. No broad deletion is justified by this audit.                                                    |

## 6. Bounded implementation sequence

Use migration labels M0–M4 to avoid confusing this change with prior U/B gates.

| Phase                         | Scope                                                                                                  | Exit criteria                                                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 — Contract reconciliation  | Resolve section 3 and update the authoritative token/foundation documentation with a supersession note | One coherent monochrome contract; explicit dark/status/brand exceptions; original reference provenance retained.                                         |
| M1 — Tokens                   | `index.css`, Tailwind semantic mappings, token stories/reference                                       | Light palette matches the agreed values; neutral dark extension is defined; no broken opacity utilities; font and contrast limits recorded.              |
| M2 — Primitives               | Buttons, controls, cards, badges, overlays and feedback                                                | Named radii/padding consistently applied; loading/disabled/invalid/focus and Radix behavior preserved; existing meaningful focused tests pass.           |
| M3 — Shell and composition    | AppShell, auth, desktop/mobile navigation, page wrappers, state surfaces                               | Login and unavailable-module routes use the design; 1280px wrappers align; long Vietnamese labels and actions remain usable.                             |
| M4 — Verification and handoff | Operational stories, relevant regressions, documentation and consumer audit                            | Browser review at 1440/1024/768/375px; no page overflow except intentional table scrolling; keyboard/focus/contrast reviewed; evidence labeled honestly. |

For implementation, run checks from `apps`, whose scripts own the actual app:

- Type checking and production build: `yarn check-types`, `yarn build`.
- Focused Vitest coverage: Button, form/dialog/confirmation-dialog, layouts,
  state surfaces, DataTable, OperationalFilters, login, router and authorization.
- Lint changed source files and build Storybook after story/token migration.
- Inspect light and neutral dark UI in a browser, including stored dark preference,
  expanded/collapsed sidebar, mobile sheet, dropdowns, form errors and disabled controls.
- Reconcile `apps/e2e/application-shell.spec.ts` selectors with current BHMS
  branding/account labels before treating it as a release check. The file still
  expects old BHMS banner and account button text; static inspection does not
  establish whether those tests currently pass.

Do not create business-list data or enable demo search/property/notification
controls to achieve a visual acceptance criterion. Keep those unavailable until
their existing contract boundaries are satisfied.

## 7. Documentation and evidence

The existing `ui-token-reference.md` and `ui-foundation-plan.md` explicitly
describe Ocean Blue. During implementation update their current contract sections
and mark that palette as superseded. Keep older gate verification reports as
historical evidence; do not rewrite past results to imply monochrome verification.
Review `ui-inventory.md` and `ui-change-template.md` for entries affected by the
migration, and continue to honor `operational-ui-contracts.md`.

Audit evidence: local source inspection, route tracing, repository status, and
computed opaque color-pair ratios. No application tests, browser screenshots,
font rendering checks, live backend checks, or full accessibility audit were run.
The input `docs/DESIGN.md` was untracked at the start and was left intact.
The only new deliverable from this analysis is this document.
