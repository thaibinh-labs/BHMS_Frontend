# BHMS Frontend

Package name: `bhms-frontend` (root command facade and runnable application).

[Documentation and implementation entry point](../docs/README.md)

[Pinned setup and CI guidance](../docs/development/setup.md)

## Get Started

Prerequisites:

- Node 24.16.0 (root `.node-version`)
- Yarn Classic 1.22.22

To set up the app execute the following commands.

```bash
cd BHMS_Frontend/apps
cp .env.example .env
yarn install --frozen-lockfile
```

##### `yarn dev`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

##### `yarn build`

Builds the app for production to the `dist` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

See the section about [deployment](https://vitejs.dev/guide/static-deploy) for more information.

## Production and verification

Production serves from `/` and excludes development mocks, fixtures, demo hints,
and the mock service-worker asset. API configuration is public and fixed at build
time. See [deployment guidance](../docs/development/deployment.md).

From the repository root, run `yarn check-types`, `yarn lint`, `yarn test:ci`, and
`yarn build`. From `apps`, also run `yarn check-boundaries` and
`yarn check-production`. Browser and Storybook commands, evidence boundaries,
and live prerequisites are in the [testing guide](../docs/development/testing.md).
