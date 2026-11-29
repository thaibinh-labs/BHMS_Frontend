# ADR-008 — Page-Level Routing

**Status:** Accepted
**Date:** 2026-11-29

## Context

Each module had one dispatcher route file. It chose the page with `useMatch` or a regular
expression on the path, and repeated the "choose a Property" and "invalid id" states of its
neighbours. A page path was written three times: in the page catalog, in the dispatcher and
in the module's link helpers. All pages of a module also shared one chunk.

## Decision

Owner decision of 2026-11-29.

- `config/paths.ts` holds every page path under `/app` as `appPagePaths`. `appHref` builds
  links from those paths and is the only place a page URL is built. The route catalog and
  the page catalog read from it. Features may import `config`, so their link helpers use it
  too.
- Each page registration carries its own lazy loader, which points to one file under
  `app/routes/app/<module>/`. The router no longer has a per-module page loader.
- A module can declare one layout in the router's `moduleLayouts`. `PropertyScopedLayout`
  covers modules whose pages exist only under one Property, and the pages read the Property
  with `usePropertyScope`.
- `CatalogGuard` stays the only route guard. The Users and Audit routes no longer wrap
  themselves in `AdministrationRoute`.

## Consequences

- A new module adds its paths, one file per page and, if it needs one, a layout. It writes
  no dispatcher.
- Pages load as separate chunks.
- Properties keeps its dispatcher for now. `propertyRouteContext` parses Property URLs for
  the switcher, the Property context and return links as well, so splitting those pages
  first needs those consumers to read the matched route.
