# BHMS frontend testing

Use Node 24.16.0 and Yarn Classic 1.22.22. The runnable directory is `apps`;
root scripts forward type/lint/build/serial-test commands. See [setup](setup.md).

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

Vitest runs serially for shared MSW fixtures. Pure presentation uses minimal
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
Mock browser specs share e2e/mock-test.ts, which blocks the external rsms.me font
provider. Layout/focus checks therefore use fallback fonts and cannot certify
production Inter font rendering or font-network performance.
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
