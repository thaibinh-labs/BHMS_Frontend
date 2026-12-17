# Application overview

The web app is a single-page application in `apps`, built with React 18, TypeScript, Vite,
React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS and Radix UI. The root
`package.json` forwards the common commands. See [setup](../development/setup.md).

## Layers

```mermaid
flowchart LR
    app --> features --> shared[components, lib]
```

| Folder | Holds |
|---|---|
| `app` | Routes, the shell, session and Property context |
| `features` | One folder per business area |
| `components` | Shared layouts and controls |
| `lib` | API client, errors, query keys, session, forms and feedback |
| `testing` | Mock API and test helpers |

Features do not import from `app`, and shared folders do not import from `app` or `features`.
See [module boundaries](module-boundaries.md).

## How data reaches a page

```mermaid
flowchart LR
    Page --> Hook[Feature hook: TanStack Query] --> Api[Feature API: Zod check] --> Client[lib/api-client] --> Backend[(Backend API)]
```

Writes take the same path through a command hook, which then refreshes the affected queries.

## Features

| Feature | Owns |
|---|---|
| `auth` | Sign-in |
| `users` | Accounts, the Owner flag and role assignments per Property |
| `access` | The current user's authority on a Property, and capability labels |
| `properties` | Properties, buildings, floors and rooms |
| `tenants` | Tenant profiles and identity documents |
| `contracts` | Contracts and deposits |
| `billing` | Meters, readings, services, prices and charges |
| `invoices` | Invoices, payments and debt |
| `reports` | Dashboard and report drill-down |
| `search` | Search across modules |
| `audit` | Audit log |

## Access

There are three fixed roles: Owner, Manager and Cashier/Accountant. Manager and Cashier roles
are assigned per Property, and a Property role never grants account administration. The backend
decides every request; permission checks in the app only shape what the user sees.

Route and authorisation metadata live in `app/route-catalog.ts`, and page presentation in
`app/page-catalog.ts`.

## Related

[Project structure](project-structure.md) · [API layer](api-layer.md) ·
[state management](state-management.md) · [forms](forms.md) ·
[testing strategy](../development/testing-strategy.md) · [deployment](../operations/deployment.md)
