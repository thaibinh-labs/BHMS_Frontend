# UI shape refinement verification

Date: 2026-10-01

## Purpose

Reduce the visual noise caused by repeating large 18px control and 24px container corners. Apply one shared shape contract across the current frontend while preserving routing, session, authorization, form, and API behavior.

## Implemented contract

| Role | Radius |
| --- | --- |
| Checkbox and small details | 2px |
| Badges, menu items, tooltips, skeletons | 4px |
| Buttons, inputs, selects, navigation, control groups | 6px |
| Cards, alerts, notifications, menus, popovers | 8px |
| Dialogs and confirmation dialogs | 12px |
| Avatars and switches | Full |
| Viewport-attached sheets | Square outer edges |

Default in-page cards use borders without a shadow. Floating overlays retain shadows to communicate their position above the page. Existing spacing, typography, focus treatment, neutral colors, and semantic status colors remain in place.

The values are defined in `apps/src/index.css`, exposed through Tailwind, and registered in the shared class-merging utility. Component families use these shared roles rather than independent measurements. `docs/DESIGN.md` and `ui-token-reference.md` record the current project contract; the earlier migration report retains its historical results with a supersession note.

## Design rationale

[Atlassian radius guidance](https://atlassian.design/foundations/radius) distinguishes small details, interactive controls, containment, and larger overlays. Its scale informed this project's role-based hierarchy; these values are a project choice rather than a universal requirement.

[Atlassian elevation guidance](https://atlassian.design/foundations/elevation/) supports flat default surfaces and reserving stronger elevation for floating layers. Removing default card shadows reduces competing boundaries in dense operational screens.

[Carbon button guidance](https://www.carbondesignsystem.com/building-blocks/core/components/button/guidelines) informs the documented action hierarchy: one dominant action per page or modal, lower-emphasis supporting actions, and consistent sizing within action groups.

## Verification

- Frontend tests: 74 passed across 26 files, including semantic radius class-merging checks.
- Browser checks: eight passed using headless Edge and mock-backed application data. Covered session/navigation behavior, sidebar interactions, theme persistence, and responsive layouts at 1440, 1024, 768, and 375 pixels.
- Changed-source ESLint, application build/type checking, and Storybook build passed.
- Six Storybook stories across 11 theme views reported zero automated color-contrast violations. Four textarea checks were incomplete and require manual evaluation; this was a focused scan, not a complete accessibility audit.
- Computed CSS confirmed 6px input corners and 12px confirmation-dialog corners. Cancelling the confirmation restored focus to its trigger.
- Light/dark operational states, mobile login, and desktop shell screenshots were visually reviewed. No page overflow was reported by the responsive browser checks.

Review artifacts are saved under `C:/Users/binh1/.codex/visualizations/2026/10/01/01a0f58f-ce9a-7640-9824-2caee20a45aa/restrained-shape-review/`. The earlier `monochrome-review/` screenshots remain available for comparison.

## Evidence limits

Browser results use mocks; live backend integration was not verified. Existing build warnings remain, including bundle-size and Storybook addon warnings. Business routes retain their current unavailable-screen behavior. The changes are local and uncommitted, and the earlier implementation work is preserved.
