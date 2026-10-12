# UI Foundation Inventory

**Status:** Gate U0 baseline, 2026-09-26, with current UI follow-up below.

Page-system update, 2026-10-10: use the [surface coverage manifest](page-surface-inventory.md)
for current routes/branches/dialogs and migration destinations, and the
[handbook](page-pattern-handbook.md) for the target contract. The appearance notes
below are historical/runtime snapshots. Titleless-only framing and the role
top-submit toolbar are superseded as target rules. Users/Access now use PageShell;
the old role toolbar has been removed. Audit, unavailable module entries and
administration guards also use PageShell. Auth/recovery retain dedicated shells;
[remaining-surface verification](../evidence/page-system-remaining-verification.md) records
security dialogs and shell overlays. PageContainer and its legacy adapters have been removed.
**Scope:** the current `apps/src` implementation. This complements the
historical sample cleanup ledger; it is not approval to remove code. The
template-specific retain/adapt/exclude audit is recorded in
[`ui-template-audit.md`](../archive/ui-template-audit.md).

| Area                    | Current public surface                                                                                         | Disposition          | Owner / next evidence                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| Application composition | `AppProviders`, router, route catalogue, startup, session boundary                                             | Retain / adapt       | `app`; preserve provider and route ownership.                                           |
| UI primitives           | Button, input, select, checkbox, dialog, sheet, dropdown, table, form, notification, spinner, tooltip, popover | Retain / adapt       | `components/ui`; audit one API per concept in U2 before replacements.                   |
| Operational composites  | `AppShell`, page frame, `StateSurface`, `DataTable`, `OperationalFilters`, `StatusBadge`                       | Adapt                | layouts, states, data display; promote only from real feature use.                      |
| Feature UI              | Auth login form                                                                                                | Retain / adapt       | `features/auth`; owns login workflow and session interaction.                           |
| Cross-cutting support   | API error/client, React Query, session ports, MSW, test utilities, Storybook                                   | Retain / adapt       | `lib` and `testing`; no business UI ownership.                                          |
| Sample-era APIs         | Legacy form, notification, and component variants still present beside newer primitives                        | Deprecated candidate | Do not add consumers. U2/U4 must name a replacement and migrate callers before removal. |

## Monochrome migration — 2026-10-01

The existing primitive and composite APIs are retained. Their presentation now
follows [ui-token-reference.md](ui-token-reference.md): neutral light/dark
surfaces, role-based 6px controls, 8px cards and 12px dialogs, 20px card padding, 14px operational
text, and aligned 1280px page wrappers. Auth decorative circles and unconsumed
Ocean palette utilities were removed after migrating Badge and token stories.
At that historical checkpoint, Rentix artwork remained the same asset,
displayed in grayscale. The current BHMS branding and Ocean Blue palette
supersede that appearance.

## Current UI follow-up — 2026-10-07

The current application adds contextual access editors, grouped permissions,
explicit member-removal confirmation, numbered table pagination and shared
operation notifications. The compact shell uses `PageShell` with a visually hidden semantic title
framing and `SidebarBrand`; `PageHeader` and the theme provider are removed.
See [current UI verification](../evidence/current-ui-verification.md) for checks of this
implementation, separate from the historical gate evidence.

## Public-layer rules

- `features/**` does not import `app/**`.
- `components/ui/**` does not import app, features, or API/query transport.
- Layout, state, and data-display composites receive data and callbacks; they
  do not import feature adapters or API/query transport.
- `import/no-cycle` applies to every TypeScript source file. Exceptions must be
  documented with owner, expiry gate, and removal evidence.

## Storybook information architecture

Stories use four user-facing categories: `UI`, `Data display`, `Layouts`, and
`States`. A story title describes its component or operational pattern, never
an implementation gate. Storybook router ownership remains global in
`apps/.storybook/preview.tsx`.
