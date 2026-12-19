# BHMS Frontend

The web app for BHMS, a boarding-house management system used by owners, managers and cashiers.

It covers properties and rooms, tenants, contracts and deposits, utility billing, invoices,
payments and reports, in Vietnamese and English. The API is in
[BHMS_Backend](https://github.com/thaibinh-labs/BHMS_Backend).

[![CI](https://github.com/thaibinh-labs/BHMS_Frontend/actions/workflows/react-vite-ci.yml/badge.svg?branch=main)](https://github.com/thaibinh-labs/BHMS_Frontend/actions/workflows/react-vite-ci.yml)

**Live demo:** <https://bhms-demo.onrender.com>. Sign in as `owner@local` with the password `demo`.
It runs on sample data in your browser, so changes reset when you reload.

![Dashboard with occupancy, collections, outstanding debt and six months of revenue](docs/images/dashboard.png)

<sub>Sample data.</sub>

## Tech stack

- React 18, TypeScript and Vite
- React Router and TanStack Query
- React Hook Form and Zod
- Tailwind CSS, Radix UI and Recharts
- Vitest, Testing Library, MSW and Playwright

## Project structure

```text
apps/src/
  app/          routes, layout and session
  features/     one folder per business area
  components/   shared UI
  lib/          API client and other shared code
  testing/      mock API and test helpers
docs/           architecture, UI and development guides
```

Features do not import from `app`, and shared code does not import from features. ESLint checks this.

## Getting started

You need Node 24.16.0 and Yarn 1.22.22. No backend is needed.

```bash
cd apps
yarn install --frozen-lockfile
cp .env.example-e2e .env
yarn dev
```

Open <http://localhost:3000> and sign in as `owner@local`, `manager@local` or `cashier@local`
with the password `demo`. The data is mocked and resets when you reload.

To use the real API, see [backend or mock mode](docs/development/setup.md#backend-or-mock-mode).

## Tests

```bash
cd apps
yarn test:ci    # unit and component tests
yarn test-e2e   # browser tests against the mock API
```

## Deployment

The app runs on Render at <https://bhms-web.onrender.com>, connected to the API. The public demo at
<https://bhms-demo.onrender.com> is a separate static site built with `yarn build:demo`; see
[deployment](docs/operations/deployment.md#public-demo).

## Documentation

- [Documentation index](docs/README.md)
- [Project structure](docs/architecture/project-structure.md)
- [Adding a module](docs/architecture/new-module.md)
- [Testing strategy](docs/development/testing-strategy.md)
- [Deployment](docs/operations/deployment.md)
