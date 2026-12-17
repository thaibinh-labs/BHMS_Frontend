# Documentation

The app is in `apps`. Business rules and authorisation are defined by the BHMS specifications and
the backend.

## Architecture

- [Application overview](architecture/application-overview.md)
- [Project structure](architecture/project-structure.md)
- [Module boundaries](architecture/module-boundaries.md)
- [Adding a module](architecture/new-module.md)
- [API layer](architecture/api-layer.md)
- [State management](architecture/state-management.md)
- [Forms](architecture/forms.md)
- [Error handling](architecture/error-handling.md)
- [Localisation](architecture/frontend-localization.md)

## Decisions

| Record | Decision |
|---|---|
| [ADR-001](decisions/adr-001-retain-react-vite-architecture.md) | Keep React and Vite |
| [ADR-002](decisions/adr-002-keep-tokens-in-session-storage.md) | Keep tokens in session storage |
| [ADR-003](decisions/adr-003-host-on-azure-static-web-apps.md) | Azure Static Web Apps (replaced by ADR-010) |
| [ADR-004](decisions/adr-004-feature-local-command-hooks.md) | Command hooks live in their feature |
| [ADR-005](decisions/adr-005-correlation-id-then-application-insights.md) | Correlation ID first, Application Insights later |
| [ADR-006](decisions/adr-006-rhf-zod-forms-for-new-modules.md) | React Hook Form and Zod for new forms |
| [ADR-007](decisions/adr-007-scoped-query-keys-for-new-modules.md) | Scoped query keys |
| [ADR-008](decisions/adr-008-page-level-routing.md) | One file per page |
| [ADR-009](decisions/adr-009-recharts-for-dashboard-charts.md) | Recharts for charts |
| [ADR-010](decisions/adr-010-host-on-render.md) | Host on Render |

## Development

- [Setup](development/setup.md)
- [Testing strategy](development/testing-strategy.md)
- [Security boundaries](development/security.md)
- [Commit convention](development/commit-convention.md)

## Integration

- [API integration](integration/current-api-integration.md)
- [Audit values and references](integration/audit-neutral-references.md)
- [Tenant attachments](integration/tenant-attachments.md)
- [Live integration testing](integration/live-integration-testing.md)
- Snapshots: [OpenAPI](integration/contracts/openapi-2026-12-10.json),
  [capability catalogue](integration/contracts/capability-catalog-2026-10-09.json)

## Operations

- [Deployment](operations/deployment.md)

## UI

- [Design](DESIGN.md)
- [Page patterns](ui/page-pattern-handbook.md)
- [Operational contracts](ui/operational-ui-contracts.md)
- [Filters](ui/filter-pattern.md)
- [Components and styling](ui/components-and-styling.md)
- [Notifications](ui/notification-feedback.md)
- [Tokens](ui/ui-token-reference.md)
