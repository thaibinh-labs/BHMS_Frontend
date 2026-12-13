# Frontend project standards

Use the shared [BHMS Commit Convention](commit-convention.md).
Keep changes incremental and preserve released API, authorization and workflow contracts.

## Checks and formatting

`yarn check-types` and `yarn lint` run application and tooling checks from the
repository root. Their `:app` and `:tooling` scripts can be run individually from
`apps` during development. Use [the testing guide](testing.md) for the complete
local, mock-browser, Storybook and CI commands.

[ESLint](../../apps/eslint.config.cjs) enforces production dependency boundaries,
resolution, naming and formatting. `yarn lint` also runs `check-cycles`, which fails on
value import cycles. React Testing Library/Vitest rules apply
to source tests and helpers; Playwright rules apply to E2E sources through their
local configuration. Maintained configuration, scripts and generator implementation
participate in tooling lint; generated output and raw templates do not.

[Prettier](../../apps/.prettierrc) defines formatting; enable format-on-save or run
it explicitly on changed files. Keep related logic together and avoid unrelated
formatting changes. Use `kebab-case` for files and source folders.

Run `yarn format:check` to check maintained code or `yarn format:write` to format
it. Both commands work from the repository root and from `apps`. The scope includes
source, tests, stories, configuration, scripts and generator implementation,
including the root package and CI workflow. Both commands use the same explicit
Prettier configuration. Generated assets, lockfiles, contract snapshots and raw
templates are excluded.
CI checks formatting without rewriting files. Use the existing Prettier editor
configuration for format-on-save.

### Readability and logical spacing

Use two-space indentation, single quotes, semicolons, trailing commas and the
existing 80-column Prettier target. Preserve existing line endings. Prettier owns
mechanical layout; ESLint enforces import separation and padding around block
statements and before returns.

- Separate imports from declarations and standalone functions from one another.
  Keep related types and simple constants together.
- Prefer imports, local types/constants, pure helpers, then the main export when
  dependencies permit. Do not reorder initialization or side-effect imports to
  achieve this layout.
- Within components and hooks, separate context, state/refs, queries, derived
  values, effects, handlers and the final return with one blank line where their
  responsibility changes. Keep related declarations compact; do not insert a
  blank line after every variable.
- Preserve hook order, effect dependencies and execution order. Closely coupled
  setup and synchronization may remain interleaved.
- Name a dense expression or extract a local helper only when it exposes a
  distinct responsibility. Function length alone is not a reason to split it.
  Avoid generic abstractions, unnecessary memoization and new component wrappers.
- Let Prettier lay out JSX. Preserve text spaces, element order, keys, refs and
  accessibility attributes; do not add JSX comments or wrappers for spacing.

Formatting and structural extractions should be reviewed separately. Readability
cleanup must preserve behavior; record functional issues separately instead of
silently fixing them. Use the testing guide's checks and existing workflow tests
for any extraction, including keyboard/focus and localization behavior.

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
