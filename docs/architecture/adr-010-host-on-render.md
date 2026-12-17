# ADR-010 — Host the SPA on Render

**Status:** Accepted
**Date:** 2026-12-16

## Context

The SPA and API are deployed on Render, not on Azure as ADR-003 planned. Render ignores
`staticwebapp.config.json`, so the live site sent no `Content-Security-Policy` or
`Referrer-Policy` header and could be framed. It already sends
`Strict-Transport-Security` and `X-Content-Type-Options: nosniff`. A static site takes
headers from a Blueprint or its dashboard settings, not from the published files.

## Decision

Host the built SPA as a Render static site at base path `/`. `render.yaml` declares the
service, the `/*` rewrite to `/index.html`, the CSP with `frame-ancestors 'none'` and
`Referrer-Policy`. The Azure config is no longer generated. `X-Frame-Options` is not
sent; `frame-ancestors` covers it.

## Consequences

- The header CSP is written out in `render.yaml`. `check-production` fails when it differs
  from the generated meta CSP in anything but the API origin.
- The API origin in the header is not checked against the deployed `VITE_APP_API_URL`; a
  mismatch blocks API calls.
- Unless a Blueprint manages the service, header changes must also be copied into the
  dashboard.
