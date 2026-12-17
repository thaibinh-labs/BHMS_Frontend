# Module boundaries

```mermaid
flowchart LR
    App[app: routes and composition] --> F[features]
    F --> S[components, hooks, lib, config, utils]
```

- `app` may import features. Features never import `app`.
- Shared folders never import `app` or features.
- A feature owns its pages, forms, API adapter, schemas and query keys.
- ESLint and `yarn --cwd apps check-boundaries` enforce this.

## Between features

Dependencies follow the backend: Properties, then Tenants, Contracts, Billing, Invoices. A
feature never imports a later one; when an earlier page shows later records, `app` passes them in,
for example `ContractDetail` takes `related`.

Only these imports are allowed, each through a small read-only file:

| Consumer | May import | For |
| --- | --- | --- |
| Audit, Users | `access/permission-presentation.ts` | Capability labels |
| Users | `properties/access-reads.ts` | Property picker |
| Contracts | `tenants/tenant-reads.ts` | Finding and creating a Tenant |
| Contracts, Billing | `properties/room-reads.ts` | Room picker |
| Invoices | `contracts/contract-reads.ts` | Active Contracts of a month |

Never export write functions or a whole feature through these files. A new import needs a real
workflow and boundary-check coverage.

Within Properties the layers are `api`, `navigation`, `shared`, `hierarchy`, `rooms`,
`structure`, `property`; a layer imports only the ones before it.

## Routing

| File | Owns |
| --- | --- |
| `config/paths.ts` | Every `/app` path; build links with `appHref` |
| `app/route-catalog.ts` | Navigation and required capabilities |
| `app/page-catalog.ts` | Each page and its lazy loader |

Pages are keyed by Property and record id, so switching drops page state.

## Query keys and writes

- Keys are `['actor', actorId, revision, descriptor, ...params]`, built in each feature's
  `api/<name>-keys.ts`. They never contain credentials.
- Writes go through a `use-<name>-command` hook on `useWriteCommand`, which blocks duplicate
  submits, rechecks authority, handles 429 and refreshes after success
  ([ADR-004](../decisions/adr-004-feature-local-command-hooks.md)).

To add a module, follow [new module](new-module.md).
