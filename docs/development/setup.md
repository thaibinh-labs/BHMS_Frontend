# Frontend setup

Use Node **24.16.0** (root `.node-version`) and Yarn Classic **1.22.22**.
The root package is a dependency-free command facade; `apps/yarn.lock` is the
only dependency lockfile. No installation lifecycle hook performs application setup.

From the repository root:

```powershell
yarn setup
Copy-Item apps/.env.example apps/.env
yarn dev
```

`yarn setup` runs `yarn --cwd apps install --frozen-lockfile`. Root `build`,
`check-types`, `lint`, and `test:ci` forward to the application. `yarn --cwd apps test`
remains interactive; `yarn test:ci` runs the non-watch suite on up to 4 workers.
`check-types` aggregates `check-types:app` and `check-types:tooling`; `lint` aggregates
`lint:app`, `lint:tooling` and `check-cycles`. Run those narrower scripts from `apps` while iterating.
There is no automatic Git-hook/lint-staged step; see [project standards](project-standards.md).

## Backend or mock mode

`apps/.env` chooses where data comes from:

| Mode | Copy | `VITE_APP_ENABLE_API_MOCKING` | Needs |
| --- | --- | --- | --- |
| Mock | `.env.example-e2e` | `true` | Nothing else. MSW serves fixture data in the browser; sign in as `owner@local`, `manager@local` or `cashier@local` with `demo`. |
| Backend | `.env.example` | `false` | The backend running (`dotnet run --project src/AppHost` in `BHMS_Backend`) at `VITE_APP_API_URL`, with its CORS allowing `http://localhost:3000`. |

Mocking only runs in development; production builds always call the API. There is
no Vite proxy: the browser calls `VITE_APP_API_URL` directly.

For mock browser checks, stop any development server on the chosen port, then:

```powershell
yarn --cwd apps playwright install chromium --with-deps
yarn --cwd apps test-e2e
yarn --cwd apps test-e2e-storybook
```

Playwright owns its Vite server and enables browser MSW. No PM2 process, standalone
mock API, or mock database file is needed. The default mock and Storybook suites use
bundled Chromium. The separate live configuration still requires dedicated
credentials and a real backend; see [live integration testing](../integration/live-integration-testing.md).

If the default ports are occupied, set `PLAYWRIGHT_PORT` (mock suite; default 3000)
or `PLAYWRIGHT_STORYBOOK_PORT` (Storybook suite; default 6006) to an unused port.
Both configurations start a fresh server and do not reuse an existing process.

CI checks all branches and PR targets when application, workflow, root setup/version,
or contract snapshot files change. It copies environment examples, uses frozen
installs, and uploads reports from application-owned output directories. Local
validation does not establish successful execution on GitHub.

## Component generation

From `apps`, run `yarn generate component` and select the component name and feature,
or choose `components` plus a shared folder. The generator creates the component,
named export, and Storybook story in the existing shared/feature directory layout.
Rendered output is formatted with the application's Prettier configuration.

Run `yarn check-generator` from `apps` (or `yarn --cwd apps check-generator` from the
repository root) to exercise shared, feature, and fallback generation without prompts.
The check uses Plop's installed engine and a temporary workspace with the current
ESLint, boundary, formatting, and TypeScript configuration. It validates generated
output, rejects duplicate generation, and checks cleanup after success/failure.
No fixture components are written into application source. CLI CI runs this check
explicitly after boundary verification.
