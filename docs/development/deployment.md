# Deploying the BHMS frontend

The supported build is a static SPA served from the origin root (`/`). The package
is `apps`; `vite.config.ts` sets `base: '/'`. Subpath hosting requires separate
routing/base-path design and acceptance.

## Build and publish

1. Use Node 24.16.0 and Yarn Classic 1.22.22. Run root `yarn setup` for a frozen install.
2. Set `VITE_APP_API_URL` to the public production API base URL before building.
   Vite embeds public `VITE_APP_*` values in browser code: include no secrets and
   rebuild when changing the API URL.
3. Run type/lint/boundary/serial-test checks, then `yarn build` and
   `yarn --cwd apps check-production`. Publish only `apps/dist`.
4. Serve frontend/API over HTTPS with valid certificates. Do not publish
   `storybook-static`, environment files, fixtures, or the MSW worker. Production
   cannot enable MSW even if its build-time mocking flag is true.

## Host and API configuration

- Return `index.html` for application navigation, including nested direct loads
  and refreshes. The app is hosted as a Render static site; `render.yaml` holds this
  fallback and the security headers (ADR-010). Configure the equivalent on any other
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

## Deployment acceptance

Check login, authenticated nested direct URL, refresh, logout/session loss,
API/CORS failures, cache headers, missing assets, and new-version lazy downloads.
Password loading can close without losing the underlying draft; failed downloads
retry through the draft guard. Shell download failure shows recovery controls.

This is deployment preparation. Local builds and intercepted production probes
certify neither hosting nor backend authorization/database/audit behavior. Record
the actual target, public API URL, headers, route checks, and results separately.
See [testing](testing.md), [setup](setup.md), and
[hardening evidence](../evidence/frontend-architecture-hardening-verification.md).
