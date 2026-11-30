# BHMS frontend overview

The runnable package is `apps` (`bhms-frontend`): React 18, TypeScript, Vite,
React Router, TanStack Query, React Hook Form, Zod, Tailwind, and Radix.
The root forwards setup, development, build, type, lint, and serial-test commands.
Runtime versions and clean setup are in the [setup guide](../development/setup.md).

## Current responsibilities

- `app` composes routes, shell, session/Property context, and the unified
  account/access workspace. The authenticated root loads lazily; the own-password
  form loads on opening with cancellation and focus restoration. Fresh hierarchy snapshots
  are fetched after authorization; forms use notifications and field errors without recovery panels.
- `features/auth` supplies login; `lib/session` owns session contracts, token
  storage, transport adaptation, and actor cache isolation.
- `features/users` owns global accounts, atomic onboarding and access
  administration: the Owner flag and (Property, role) assignments with the fixed
  Manager and CashierAccountant roles. `features/access` owns the current actor's
  Property authority read and capability labels.
- `features/properties` owns Property, Building, and Floor workflows and parent
  validation. Room and Audit have no released UI contract here. Audit and other
  unavailable modules retain explicit placeholder states.
- `features/tenants` owns Tenant create, search and detail under a selected
  Property (checkpoint 3.1). Search criteria travel in the POST body only.
- Shared presentation owns layouts/controls; shared infrastructure owns transport,
  errors, query keys, feedback coordination, and draft mechanics.

Released APIs and BHMS specifications, including DEC-074, remain the business
authority. A Property role never grants global account administration. Routes,
synthetic Storybook examples, and mocks do not establish backend acceptance.

## Implementation entry points

Read [module ownership and adoption](module-boundaries.md),
[structure](project-structure.md), [API layer](api-layer.md),
[state ownership](state-management.md), [page patterns](../ui/page-pattern-handbook.md),
[testing](../development/testing.md), and [deployment](../development/deployment.md).
Navigation/authorization belongs to `app/route-catalog.ts`; terminal-page
presentation belongs to `app/page-catalog.ts`. Keep these catalogs separate.

The [hardening evidence](../evidence/frontend-architecture-hardening-verification.md)
separates local checks, mock coverage, production captures, and pending
GitHub/live/hosting gates. Start from the [documentation index](../README.md).
