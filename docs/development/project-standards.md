# Frontend project standards

Use the shared [BHMS Commit Convention](../../../BHMS_Specifications/00-foundation/commit-convention.md).
Keep changes incremental and preserve released API, authorization and workflow contracts.

## Checks and formatting

`yarn check-types` and `yarn lint` run application and tooling checks from the
repository root. Their `:app` and `:tooling` scripts can be run individually from
`apps` during development. Use [the testing guide](testing.md) for the complete
local, mock-browser, Storybook and CI commands.

[ESLint](../../apps/.eslintrc.cjs) enforces production dependency boundaries,
resolution, cycles, naming and formatting. React Testing Library/Vitest rules apply
to source tests and helpers; Playwright rules apply to E2E sources through their
local configuration. Maintained configuration, scripts and generator implementation
participate in tooling lint; generated output and raw templates do not.

[Prettier](../../apps/.prettierrc) defines formatting; enable format-on-save or run
it explicitly on changed files. Keep related logic together and avoid unrelated
formatting changes. Use `kebab-case` for files and source folders.

[Application TypeScript](../../apps/tsconfig.json) covers `src`.
[Tooling TypeScript](../../apps/tsconfig.tooling.json) covers E2E, Playwright,
Vite and Storybook configuration. Type checks do not replace response validation,
workflow tests or browser acceptance.

## Imports and ownership

Use `@/*` for shared/application imports and local relative paths within a feature.
Follow [module boundaries](../architecture/module-boundaries.md) for cross-feature
collaboration, route ownership, form controllers, authority and cache matching.
Prefer existing primitives and explicit feature policy over generic CRUD abstractions.

## Git workflow

No tracked Git hook or install lifecycle runs checks automatically. The removed
lint-staged setup had no consumer; no Bash wrapper or hook installation is required.
Run the documented checks before committing. CI uses the same aggregate commands,
plus generator, boundary, artifact and browser checks. A local pass does not certify
GitHub CI execution; record unexecuted CI/live acceptance explicitly.
