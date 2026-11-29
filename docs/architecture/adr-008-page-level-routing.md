# ADR-008 — Page-Level Routing and Locale Namespaces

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

## Update of 2026-11-29: locale namespaces load with the route

Owner decision of 2026-11-29.

- `common`, `app`, `auth` and `validation` ship in the entry chunk as `coreResources`
  (`lib/i18n/resources.ts`). Every other namespace is listed in `moduleNamespaces` and is a
  separate chunk, fetched by a small i18next backend in `lib/i18n/instance.ts` that calls
  `import()` by language and namespace.
- The router's `moduleNamespaces` map names the namespaces each module's pages render. A
  page's `lazy` waits for its chunk and `loadNamespaces` together, so no page renders before
  its text has loaded. If a namespace fails to load, the route shows its error state
  instead of raw keys. Property, Tenant and Contract pages embed each other's sections, so
  they share one set.
- Code outside a page route that renders module text loads the namespace with its own lazy
  import, as the own-password dialog does with `users`.
- `MessageKey` still covers every namespace, because the catalog types come from type-only
  imports.
- Test setup adds every catalog of both languages synchronously, so tests never wait for a
  namespace.
- Vietnamese stays the fallback language, so an English session also fetches the Vietnamese
  catalog of each namespace it loads. `resources.test.ts` keeps both languages' keys equal,
  so the fallback text is never shown.
- Rollup merges a catalog below `experimentalMinChunkSize` (3.5 kB) into the entry chunk;
  today only `access` is that small. It still loads through the backend.
