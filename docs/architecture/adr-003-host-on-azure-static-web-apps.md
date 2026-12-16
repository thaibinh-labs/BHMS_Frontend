# ADR-003 — Host the SPA on Azure Static Web Apps

**Status:** Superseded by ADR-010 (2026-12-16)
**Date:** 2026-11-07

## Context

The app has no hosting configuration. `public/_redirects` is Netlify-style, so no host
applies security headers (`frame-ancestors`, HSTS, `nosniff`) and there is no deploy path.
The backend is planned for Azure Container Apps. The candidates were Azure Static Web Apps,
Netlify and a container running nginx.

## Decision

Host the built SPA on Azure Static Web Apps at base path `/`. The build generates
`dist/staticwebapp.config.json` with a navigation fallback to `/index.html` that excludes
static assets, and response headers for the CSP (including `frame-ancestors 'none'`),
`Strict-Transport-Security`, `X-Content-Type-Options: nosniff` and `Referrer-Policy`.

## Consequences

- `_redirects` is removed. `check-production` requires `staticwebapp.config.json` in `dist`.
- The header CSP is generated from the same policy as the meta CSP, so they can't drift.
- `frame-ancestors` only works as a header, so clickjacking protection depends on this host.
- The deploy pipeline itself is separate work.
