# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The app is in `apps/`. Docs start at [docs/README.md](docs/README.md). Before UI work, read [docs/DESIGN.md](docs/DESIGN.md) and `docs/ui/`. Decisions are in `docs/decisions/`.

## Commands

Run from `apps/`, using Node 24.16.0 and Yarn Classic 1.22.22:

```bash
yarn install --frozen-lockfile
yarn dev
yarn build
yarn generate
```

Checks:

```bash
yarn check-types
yarn lint
yarn check-cycles
yarn check-boundaries
yarn check-generator
yarn test:ci
yarn build
yarn check-production
```

Test in tiers so a change isn't tested longer than it needs:

1. While working: `yarn vitest run <test files>` for the code you touched, or `yarn vitest related <changed files> --run --maxWorkers=50% --minWorkers=1`. A change to a shared file such as `lib/query-keys.ts` pulls in most of the suite, so name the test files instead.
2. Before a commit: `yarn check-types`, `yarn lint`, the related tests, plus `check-boundaries` for new imports across features and `build` and `check-production` for build or config changes.
3. Full `yarn test:ci` (about 2 minutes) and Playwright: once before opening a PR, or leave them to CI. Don't run them again after a fix that touches one area.

Keep Vitest at 50% of the cores: with more workers, the heavy workflow tests in `src/app/__tests__` and `src/app/routes/app` time out at random, even with a 15s timeout. Run long suites in the background.

PR CI also runs `yarn format:check`, unit tests in 3 shards and the `@smoke` Playwright tests. Every e2e test and the Storybook browser checks run in `e2e-full.yml` after merge to `main`, nightly, on demand, or on a PR labelled `full-e2e`. Tag a test `@smoke` only when it covers a critical flow not already in the smoke set; use `smokeAt(width, 1440)` from `e2e/mock-test.ts` for viewport loops.

Single tests:

```bash
yarn vitest run src/lib/api-client.test.ts -t "name"
yarn playwright test e2e/room-workspace.spec.ts
yarn playwright test --config playwright.live.config.ts e2e/live/access.live.spec.ts
```

`yarn test-e2e` runs against MSW. Live specs need a running backend, a provisioned dataset and `BHMS_E2E_*` values, and they aren't in CI (`docs/integration/live-integration-testing.md`). Never set `ignoreHTTPSErrors` or weaken CORS to make them pass.

`VITE_APP_ENABLE_API_MOCKING` switches between MSW and the real API at `VITE_APP_API_URL`. There is no Vite proxy.

## Architecture rules

ESLint enforces these from `apps/architecture-boundaries.cjs`. Import cycles are checked separately by `yarn check-cycles`, which `yarn lint` runs.

- Features can't import `app`. Shared layers can't import `app` or `features`. `components` can't import `api-client` or `react-query`. Production code can't import `testing`.
- Cross-feature imports use only the allowlisted surfaces. A new surface needs a concrete need and boundary-check coverage (`docs/architecture`).
- `features/properties` layers are one-way: `api → navigation → shared → hierarchy → rooms → structure → property`. The Plop generator doesn't know these layers, so check where it writes.

## Patterns

- **New domain:** follow the eight steps in [docs/architecture/new-module.md](docs/architecture/new-module.md): routes and the OpenAPI drift test, Zod schemas, keys in `features/<name>/api/<name>-keys.ts`, a command hook on `useWriteCommand`, page paths in `appPagePaths` with one page file each under `app/routes/app/<module>/` (then switch the route-catalog entry to available so `CatalogGuard` applies), the locale namespace, mock handlers, and tests beside each page. `features/tenants` and `features/contracts` are built this way.
- **API:** only through `lib/api-client.ts`, parsing responses with Zod in `api/`. The client has get, post, put and delete. Use `lossless` parsing where money precision matters.
- **Query keys:** `['actor', actorId, revision, descriptor, ...params]` built with `actorQueryKey` from `lib/query-keys.ts`; the descriptor is `{ module, resource, ...parentIds }`. Each module owns its factory and resource refresh policies in `features/<name>/api/<name>-keys.ts`; match on descriptor fields with `queryDescriptor`, never tuple offsets. Tokens never go in keys, caches or notifications.
- **Mutations:** new modules add a feature-local `use-<name>-command` built on `useWriteCommand` from `lib/write-command.ts`, which re-checks authority before each write, locks a create whose outcome is unknown and refreshes after a committed write. The module hook keeps only its policy. Properties and the Users forms keep their own run loops but share `useAuthorityCheck` and `useRetryCountdown`.
- **Forms:** new module forms use RHF + Zod through `components/ui/form`, with `lib/form-changes`, `form-feedback` and `unsaved-changes`; follow [docs/architecture/forms.md](docs/architecture/forms.md). Existing `useState` forms in Properties and Users stay until they are reworked.
- **Errors:** branch on `ApiError` codes from `lib/api-error.ts`, never on message text.
- **Permissions:** `session.can`, `usePropertyContext().can(...)`, and `requiredCapabilities` in the route catalog.
- **Text:** add user-facing strings to `lib/i18n/locales/{vi,en}`. Vietnamese is the fallback. Only `common`, `app`, `auth` and `validation` ship with the app; a module namespace loads with its routes through the router's `moduleNamespaces` map (ADR-008).
- **Styling:** design tokens only, no palette literals. The app has a single light theme. Banned legacy components: `PageContainer`, `SectionCard`, `Breadcrumb4`.
- **Tests:** no sleeps or force-clicks. Start a `.ts` test that needs no DOM with `// @vitest-environment node`.

## Documentation

- `docs/` describes the current system only. Plans, test results and reviews go in the pull request.
- One topic, one file. Update it in the same pull request as the code.
- Add a decision record in `docs/decisions/` only when a choice would otherwise be questioned later.
- Link a new document from `docs/README.md`.
