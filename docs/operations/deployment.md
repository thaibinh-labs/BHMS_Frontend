# Deploying the BHMS frontend

The supported build is a static SPA served from the origin root (`/`). The package
is `apps`; `vite.config.ts` sets `base: '/'`. Subpath hosting requires separate
routing/base-path design and acceptance.

## Build and publish

1. Use Node 24.16.0 and Yarn Classic 1.22.22. Run root `yarn setup` for a frozen install.
2. Set `VITE_APP_API_URL` to the public production API base URL before building.
   Vite embeds public `VITE_APP_*` values in browser code: include no secrets and
   rebuild when changing the API URL.
3. Run type/lint/boundary and test checks, then `yarn build` and
   `yarn --cwd apps check-production`. Publish only `apps/dist`.
4. Serve frontend/API over HTTPS with valid certificates. Do not publish
   `storybook-static`, environment files, fixtures, or the MSW worker. Production
   cannot enable MSW even if its build-time mocking flag is true.

## Host and API configuration

- Return `index.html` for application navigation, including nested direct loads
  and refreshes. The app is hosted as a Render static site; `render.yaml` holds this
  fallback and the security headers ([ADR-010](../decisions/adr-010-host-on-render.md)). Configure the equivalent on any other
  server.
- A static site created in the Render dashboard does not read `render.yaml`. Either
  manage it with a Blueprint or copy each header and the rewrite into the service's
  Headers and Redirects/Rewrites settings, and repeat after they change. Confirm with
  `curl -sI https://bhms-web.onrender.com/`.
- When the API URL changes, update `VITE_APP_API_URL` and the CSP `connect-src` origin
  together.
- Serve hashed `/assets/*` with correct MIME types and long-lived
  `Cache-Control: public, max-age=31536000, immutable`. Missing assets must return
  404 rather than HTML.
- Serve `index.html` and mutable entry metadata with revalidation
  (`Cache-Control: no-cache`), not immutable caching. Publish atomically and retain
  previous hashed assets long enough for existing sessions to finish lazy loads.
- Configure backend CORS for the exact frontend origin and released methods/headers,
  including bearer Authorization and correlation headers. Allow required preflight
  requests and expose headers consumed by feedback, such as correlation IDs and
  Retry-After. Backend/host configuration owns this setup.
- Keep the API outside SPA fallback, or route a same-origin API prefix to the real
  backend before applying navigation fallback.

## Public demo

`yarn build:demo` builds the app in the `demo` Vite mode. It starts MSW in the browser and
keeps `mockServiceWorker.js`, so the app runs on mock data with no backend, and shows a
banner with the demo sign-in. The production build is unaffected and still passes
`check-production`.

The demo is a second Render static site, `bhms-demo`, configured in the dashboard rather
than `render.yaml`, whose CSP check covers the production site only:

- Root directory `apps`, build command `yarn install --frozen-lockfile && yarn build:demo`,
  publish directory `dist`.
- `VITE_APP_API_URL=https://bhms-demo.onrender.com` and `VITE_APP_ENABLE_API_MOCKING=true`.
- A rewrite (not a redirect) from `/*` to `/index.html`.
- The production security headers, with `connect-src 'self'`.

Check that `/mockServiceWorker.js` returns JavaScript and that a nested URL such as
`/app/rooms` returns 200. The demo needs a browser that allows service workers.

## After a deployment

Check sign-in, opening and refreshing a nested URL, sign-out, API and CORS errors, response
headers, missing assets and loading of new chunks after an update.

See [setup](../development/setup.md) and [testing](../development/testing-strategy.md).
