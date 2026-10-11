# UI Template Audit — Gate 0

**Status:** completed, 2026-09-26
**Reference:** `C:\Users\binh1\Downloads\layout template\src`
**Target:** the current `apps` React/Vite application.

This audit records how to use the supplied UI template as a design reference.
It does not approve importing template pages, demo records, route semantics, or
runtime dependencies into BHMS.

## Retain

- BHMS app composition, React Router route catalogue, route metadata, and
  capability checks through `SessionPort`.
- Session-backed actor display, login submission, safe redirect, sign-out, and
  mock-data disclosure.
- The current accessible primitive APIs and form behavior, including pending,
  disabled, validation, and error states.
- The present mobile navigation drawer and its close-on-route-change behavior.
- Existing CSS-variable tokens, operational density, Vietnamese UI copy, and
  Storybook, Vitest, and app test infrastructure.

## Adapt

- Ocean Blue semantic palette, rounded surfaces and controls, restrained blue
  tinted surfaces, and the template's split-panel auth composition.
- The fixed desktop sidebar, collapsible navigation presentation, responsive
  drawer, header hierarchy, and one continuous titleless content frame.
- Existing shared primitives and layout components in place; preserve their
  public contracts unless a later gate documents a necessary variant.
- Theme token values in Gate 1; theme state, toggle, and persistence remain
  owned by Gate 2. Gate 2 now provides one app-level owner for that state.

## Exclude

- Template pages, navigation catalog, user/account data, dashboard metrics,
  charts, activity feed, project/team/settings records, and plan-limit card.
- Template login validation, fake submit timer, fake forgot-password behavior,
  and sample account links; BHMS auth remains session-backed.
- Template search results and notification records. Later shell controls may be
  demo-labeled, but must not imply real search or notification data.
- Template-only packages, including `framer-motion`, charting, toast, and
  router dependencies; BHMS already has its own routing, overlay, and feedback
  infrastructure.
- Remote Google Font imports and the template's Oceanly identity. Keep the
  existing BHMS font stack and identity to avoid a runtime font-network
  dependency and product-brand substitution.

## Verified current ownership

| Concern | Current BHMS source of truth | Gate 0 constraint |
| --- | --- | --- |
| Routes and sidebar items | `apps/src/app/route-catalog.ts` | Do not copy the template navigation list or bypass capability filtering. |
| Session and account actions | `apps/src/lib/session` and `apps/src/components/layouts/app-shell.tsx` | Header actor and sign-out continue to use session state. |
| Mobile navigation | `apps/src/components/layouts/mobile-nav.tsx` | Keep the accessible Sheet and route-change close behavior. |
| Login workflow | `apps/src/features/auth/components/login-form.tsx` and `apps/src/app/routes/auth/login.tsx` | Keep schema validation, session submission, safe redirect, and mock disclosure. |
| Shared page frame | `apps/src/components/layouts/page-container.tsx` | Keep breadcrumbs/actions in the white content frame; do not create template-specific feature pages. |
| Property scope selector | `apps/src/components/layouts/app-shell.tsx` | Keep disabled until a property-scope contract is available. |

## Gate 1 visual decisions

- Apply the Ocean Blue direction to semantic brand, action, and neutral surface
  tokens. Use a darker accessible blue for primary actions than the template's
  bright decorative blue.
- Preserve the existing semantic status colors and their meaning. A palette
  change must not alter business-state interpretation.
- Use template-like radii and restrained, blue-tinted elevation while retaining
  BHMS spacing, control heights, table density, and typography roles.
- Define both light and dark token values now. Do not add theme state or a
  toggle until Gate 2.
