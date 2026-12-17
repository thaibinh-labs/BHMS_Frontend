# BHMS Frontend

Package name: `bhms-frontend` (root command facade and runnable application).

[Documentation and implementation entry point](../docs/README.md)

[Pinned setup and CI guidance](../docs/development/setup.md)

## Get started

Prerequisites: Node 24.16.0 (root `.node-version`) and Yarn Classic 1.22.22.

From the repository root:

```bash
cd apps
yarn install --frozen-lockfile
cp .env.example-e2e .env
yarn dev
```

This starts the app at http://localhost:3000 with mock data (MSW), so no backend
is needed. Sign in as `owner@local`, `manager@local` or `cashier@local` with the
password `demo`. To use the real API instead, copy `.env.example` and see
[backend or mock mode](../docs/development/setup.md#backend-or-mock-mode).

`yarn build` writes the production build to `dist`. It needs `VITE_APP_API_URL`.

## Production and verification

Production serves from `/` and excludes development mocks, fixtures, demo hints,
and the mock service-worker asset. API configuration is public and fixed at build
time. See [deployment guidance](../docs/operations/deployment.md).

From the repository root, run `yarn check-types`, `yarn lint`, `yarn test:ci`, and
`yarn build`. From `apps`, also run `yarn check-boundaries` and
`yarn check-production`. Browser and Storybook commands, evidence boundaries,
and live prerequisites are in the [testing strategy](../docs/development/testing-strategy.md).
