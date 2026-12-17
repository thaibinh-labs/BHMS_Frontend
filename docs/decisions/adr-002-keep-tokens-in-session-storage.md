# ADR-002 — Keep Tokens in sessionStorage with a Strict CSP

**Status:** Accepted
**Date:** 2026-11-07

## Context

The access and refresh tokens are stored in `sessionStorage` (`lib/session/token-store.ts`).
Any script that runs in the page can read them, so a cross-site scripting bug would expose
the session. The reviews found no injection sink, and React escapes rendered text.

The alternative is a refresh token in an httpOnly, SameSite cookie with the access token kept
in memory. That needs cookie authentication on `/users/refresh`, CORS with credentials and
CSRF protection on the backend, which changes the identity contract. A backend-for-frontend
would change it further.

## Decision

Keep both tokens in `sessionStorage` and limit what scripts can run with a strict Content
Security Policy: no inline scripts and no third-party script origins. Review this decision
before public launch.

## Consequences

- The CSP is the main defence. Changes that add a script origin or `unsafe-inline` to
  `script-src` need review. `check-production` enforces the policy on the build.
- Tokens never go into query keys, caches, logs or notifications.
- Each tab has its own session. Logout ends every session on the server, so another tab's
  next refresh fails and signs it out.
- Move to an httpOnly refresh cookie only if the threat model requires it, together with the
  backend contract change.
