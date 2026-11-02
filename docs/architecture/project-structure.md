# BHMS project structure

Run commands in `apps`, or use root forwarding scripts. Source is `apps/src`;
`apps/react-vite` and old Discussions/Teams examples are not current modules.

| Location | Responsibility |
| --- | --- |
| `app/index.tsx`, `startup.tsx`, `provider.tsx` | Startup recovery, development-only mocks, session/query providers |
| `app/router.tsx`, `app/routes` | Lazy routes and protected composition |
| `app/route-catalog.ts`, `app/page-catalog.ts` | Navigation/authorization versus terminal-page contracts |
| `app/shell`, `app/users` | Shell and cross-feature workspace/dialog composition |
| `features/auth`, `users`, `access`, `properties` | Domain presentation, APIs, hooks, and workflow policy |
| `components/layouts`, `components/states`, `components/ui` | Page composition, states, accessible primitives |
| `lib/session`, `lib/api-*`, `lib/query-keys.ts` | Session, transport, neutral contract primitives, routes/errors, scoped query identity |
| `lib/operation-feedback.ts`, `lib/form-*`, `lib/unsaved-changes.tsx` | Shared feedback and draft/focus mechanics |
| `config`, `hooks`, `utils` | Feature-independent configuration/utilities |
| `testing` | Test hosts and development-only MSW; never a production feature interface |
| `e2e`, `scripts`, `.storybook` | Browser acceptance, enforcement/artifact checks, component references |

Create only folders a module needs. Domain schemas/policy stay in the feature;
shared code cannot import features or application composition. Compose features
in `app`. Narrow documented interfaces are the only cross-feature exceptions;
see [module boundaries](module-boundaries.md). Use direct feature imports and
supported shared presentation exports. Do not restore removed PageContainer,
Breadcrumb4, or SectionCard adapters.

`lib/api-contracts.ts` contains only neutral UUID/integer/version/page and list
input primitives. Property and Access response contracts live under their owning
feature API folders; Users account request/response contracts live in
`features/users/api/users.ts`. The shared Property context uses a consumer
projection, and app composition joins it with feature-owned reads.

ESLint enforces cycles/ownership across alias, relative, dynamic, and re-export
imports. New feature folders participate in closed-by-default rules. Tests/stories
may compose layers but cannot become production escape hatches. Follow the
[new-module checklist](module-boundaries.md#new-module-checklist).


Properties is organized by workflow under `features/properties`: `property`,
`hierarchy`, `rooms`, and `structure`, with feature-local `shared`, `navigation`,
and `api` layers. Components/hooks/tests live with their owning workflow.
See module-boundaries.md for the enforced import direction.
