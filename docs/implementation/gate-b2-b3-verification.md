# Foundation B / Gates B2 and B3 verification

Current UI follow-up (2026-10-07): the shell descriptions include the compact
titleless framing. Gate-specific results below remain historical evidence;
see [current UI verification](./current-ui-verification.md) for the latest checks.

## Gate B2 — operational shell and navigation

- Added `AppShell`, `SidebarNav`, `MobileNav`, titleless `PageContainer`,
  `SidebarBrand`, and `SectionCard`.
- All protected module-entry routes now render in `AppShell` and receive a
  Vietnamese breadcrumb and content-level scope context without a repeated
  page-title band.
- The shell provides grouped desktop navigation, a mobile Sheet navigation surface, PropertyScope selector container, and actor menu.
- Navigation continues to use the route-catalog capability policy; no feature-specific route policy was duplicated.

## Gate B3 — state surfaces and feedback

- Added `LoadingState`, `EmptyState`, `ErrorState`, `ForbiddenState`, `UnavailableState`, and `InlineValidationState`.
- `ErrorState` distinguishes validation, authorization, conflict, and system failures with safe Vietnamese messages and reference codes; no server payload is rendered.
- Module entries use the standard forbidden/unavailable surfaces, preventing blank content areas.
- Added Storybook coverage for the standard state surfaces.

## Verification

- `yarn check-types`
- `yarn lint`
- Focused router, authorization, startup, and module-entry Vitest tests
- `yarn build-storybook`

## Deferred boundaries

- B4 owns form field integration and validation-value preservation.
- B5 owns data-region loading, empty, error, pagination, and filter composition.
