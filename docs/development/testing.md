# BHMS frontend testing

Use Node 24.16.0 and Yarn Classic 1.22.22. The runnable directory is `apps`;
root scripts forward type/lint/build/test commands. See [setup](setup.md).
For what each layer should test, see the [testing strategy](testing-strategy.md).

## Required local checks

From the repository root:

```powershell
yarn check-types
yarn lint
yarn --cwd apps check-boundaries
yarn --cwd apps check-generator
yarn test:ci
yarn build
yarn --cwd apps check-production
```

`check-types` checks both `src` and maintained E2E/Playwright/Vite/Storybook sources;
`lint` checks application code plus E2E, configurations, Node scripts and generators, then runs `check-cycles` for import cycles.
From `apps`, use `check-types:app`, `check-types:tooling`, `lint:app`, or `lint:tooling`
for a focused run. Build/report/dependency folders and raw generator templates are
excluded. Unit-test and browser-test lint rules are scoped to their own consumers.
The generator check separately typechecks/lints rendered template output.

`test:ci` uses up to 4 workers: each test file has its own MSW fixtures, and three 4-worker runs on 2026-11-08 were green (about 140 s each). Higher worker counts caused timeouts in the heavy integration files. Pure presentation uses minimal
providers (`testing/test-utils.view` is bare Testing Library render); workflows
use application providers. Architecture checks use Node's test runner, not Vitest.
Artifact checks require a fresh build and reject mock-worker/browser/fixture/demo
markers. When changing mock boot, also build with `VITE_APP_ENABLE_API_MOCKING=true`
to prove compile-time isolation.

## Browser and Storybook

From `apps`:

```powershell
yarn playwright install chromium --with-deps
$env:PLAYWRIGHT_PORT = '4187'
yarn test-e2e --workers=1 --reporter=line
yarn build-storybook
$env:PLAYWRIGHT_STORYBOOK_PORT = '6187'
yarn playwright test --config playwright.storybook.config.ts --reporter=line
```

Use unused ports to preserve existing servers. Mock browsers use Vite development
mode/MSW; Storybook serves its separate build. Neither validates a production API.
The Inter font is self-hosted (`@fontsource-variable/inter`), so browser checks
render the production font without a third-party request.
Synchronize controlled tabs/debounced URLs before subsequent commands; do not
replace assertions with sleeps or force-click overlays.

Cover invalid/no-op writes, duplicate submit/dismissal, conflicts/drafts, authority
races, global/scoped capabilities, parent identity, committed-save refresh failure,
credential clearing, keyboard/focus, and reflow. Test lazy-download recovery against
production output, where mocks and demo credentials must be absent.

Record command, environment, duration, passed/failed/skipped counts, warnings, and
unresolved issues. An isolated rerun is not a clean full-suite pass. The
[hardening record](../evidence/frontend-architecture-hardening-verification.md)
tracks results and existing act/Browserslist/Storybook warnings.

GitHub CI must actually execute before its gate passes. Live acceptance requires
dedicated credentials/dataset and explicit write scope; see
[live integration](../integration/live-integration-testing.md). Mock, production
interception, live backend, and hosted deployment evidence remain distinct.

## CLI CI

Two workflows split fast PR feedback from full coverage. Both share the
[setup action](../../.github/actions/setup/action.yml) and run browser jobs in the
Playwright image whose tag must match the locked `@playwright/test` version.

- [PR checks](../../.github/workflows/react-vite-ci.yml) run on every PR and on
  `main`: types, format, lint, boundary and generator checks, production
  build/artifact checks, Vitest split into 3 shards, and the `@smoke` mock
  browser tests (one critical path per area).
- [Full e2e](../../.github/workflows/e2e-full.yml) runs the whole mock suite in 4
  shards plus the Storybook build and browser checks, after merge to `main`,
  nightly, on demand, and on PRs labelled `full-e2e`. Add the label to PRs that
  change layout, responsive behavior or shared UI.

Live scenarios are typechecked/linted but require a separate, explicitly configured
live run. No Git hook invokes these commands.

## Localization acceptance

Keep the existing Vietnamese baseline deterministic. Use isolated i18n instances for
English/translation tests and Storybook. Verify custom Zod refinements and RHF, server
error snapshots, focus and draft preservation, all HTTP client variants, precision/time
zones, and catalog placeholder/plural integrity. Mock browser fixtures seed a Vietnamese
preference only when none exists; localization scenarios explicitly change it. See the
[localization verification record](../evidence/frontend-localization-verification.md).
