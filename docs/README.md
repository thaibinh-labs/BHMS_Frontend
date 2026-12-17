# BHMS frontend documentation

Start here for future implementation. The runnable application is `apps`.
Backend APIs and BHMS specifications remain the authority for business rules
and authorization; dated snapshots and previous test results are supporting evidence.

## Recommended reading order

1. [Application overview](architecture/application-overview.md).
2. [Current API integration](integration/current-api-integration.md) and
   [implementation strategy](implementation/plans/frontend-implementation-strategy.md).
3. [Design contract](DESIGN.md), [page patterns](ui/page-pattern-handbook.md),
   [operational UI contracts](ui/operational-ui-contracts.md), and
   [change checklist](ui/ui-change-template.md).
4. The relevant implementation plan and its dated verification record.

Audit Access rendering uses [neutral values and references](integration/audit-neutral-references.md)
to keep Vietnamese presentation in the frontend and authorization in the backend.
Its [verification record](evidence/audit-neutral-reference-verification.md) distinguishes local
frontend/mock/browser checks from backend authorization evidence.
The [change-cell refinement](evidence/audit-change-cell-verification.md) records the later readable
business layout and single technical disclosure, with no API change.

The [page-system plan](archive/plans/page-system-plan.md) is closed for
the current surfaces and basic validation scope. Its
[closure record](evidence/page-system-completion-verification.md) identifies
deferred work and the live acceptance boundary.

## Maintenance rules

- Put reusable guidance in architecture, UI, integration, or development.
- Put task tracking in `implementation/plans`; record scope, status, and evidence.
- Put dated verification results in `evidence`; distinguish local, mock, browser,
  and live results.
- Keep superseded analysis in `archive`; do not use it to override current contracts.
- Preserve dated API snapshots in `integration/contracts`; check current backend
  source before treating a snapshot as the current release contract.
- Keep links relative and update references when moving documents.
- Some development guides retain generic template advice. Their historical
  examples do not define BHMS modules or authorization policy.

## Directory index

### Architecture — `architecture/`

Application structure and architectural decisions.

- [forms](architecture/forms.md) — the form recipe for new modules.
- [new-module](architecture/new-module.md) — the checklist every new feature module follows.
- [adr-001-retain-react-vite-architecture](architecture/adr-001-retain-react-vite-architecture.md)
- [adr-002-keep-tokens-in-session-storage](architecture/adr-002-keep-tokens-in-session-storage.md)
- [adr-003-host-on-azure-static-web-apps](architecture/adr-003-host-on-azure-static-web-apps.md)
- [adr-004-feature-local-command-hooks](architecture/adr-004-feature-local-command-hooks.md)
- [adr-005-correlation-id-then-application-insights](architecture/adr-005-correlation-id-then-application-insights.md)
- [adr-006-rhf-zod-forms-for-new-modules](architecture/adr-006-rhf-zod-forms-for-new-modules.md)
- [adr-007-scoped-query-keys-for-new-modules](architecture/adr-007-scoped-query-keys-for-new-modules.md)
- [adr-008-page-level-routing](architecture/adr-008-page-level-routing.md)
- [adr-009-recharts-for-dashboard-charts](architecture/adr-009-recharts-for-dashboard-charts.md)
- [adr-010-host-on-render](architecture/adr-010-host-on-render.md)
- [api-layer](architecture/api-layer.md)
- [application-overview](architecture/application-overview.md)
- [frontend-localization](architecture/frontend-localization.md) — language, validation, formatting, and extension policy.
- [frontend-localization-verification](evidence/frontend-localization-verification.md) — executed checks and acceptance boundaries.
- [error-handling](architecture/error-handling.md)
- [module-boundaries](architecture/module-boundaries.md) — application composition, feature collaboration interfaces, and enforcement checks.
- [project-structure](architecture/project-structure.md)
- [state-management](architecture/state-management.md)

### UI contracts — `ui/`

Reusable page, form, feedback, and token conventions.

- [components-and-styling](ui/components-and-styling.md)
- [notification-feedback](ui/notification-feedback.md)
- [operational-ui-contracts](ui/operational-ui-contracts.md)
- [page-pattern-handbook](ui/page-pattern-handbook.md)
- [page-surface-inventory](ui/page-surface-inventory.md)
- [page-system-foundations](ui/page-system-foundations.md)
- [ui-change-template](ui/ui-change-template.md)
- [ui-inventory](ui/ui-inventory.md)
- [ui-token-reference](ui/ui-token-reference.md)

### API integration — `integration/`

Current integration boundaries, traceability, live testing, and dated contract snapshots.

- [current-api-integration](integration/current-api-integration.md)
- [frontend-traceability](integration/frontend-traceability.md)
- [live-integration-testing](integration/live-integration-testing.md)
- [tenant-attachments](integration/tenant-attachments.md)

Contract snapshots:

- [capability-catalog-2026-10-09.json](integration/contracts/capability-catalog-2026-10-09.json)
- [openapi-2026-10-06.json](integration/contracts/openapi-2026-10-06.json)
- [openapi-2026-10-09.json](integration/contracts/openapi-2026-10-09.json)
- [openapi-2026-10-29.json](integration/contracts/openapi-2026-10-29.json) — supplied Room integration baseline.

### Development — `development/`

Local engineering, testing, and deployment guidance.

- [additional-resources](development/additional-resources.md)
- [deployment](development/deployment.md)
- [performance](development/performance.md)
- [project-standards](development/project-standards.md)
- [commit-convention](development/commit-convention.md) — commit header, scopes, bullet body and no attribution.
- [setup](development/setup.md) — pinned runtime, root commands, mock browser checks, and CI.
- [security](development/security.md)
- [testing](development/testing.md)
- [testing-strategy](development/testing-strategy.md) — what each test layer proves, when to add a test, what not to test.

### Implementation plans — `implementation/plans/`

Work tracking and decisions; read each document status before implementation.

- [frontend-implementation-strategy](implementation/plans/frontend-implementation-strategy.md)
- [dashboard-reports-plan](implementation/plans/dashboard-reports-plan.md) — dashboard, report drilldown and global search: chart library, entry motion, layout, labels and checkpoints (complete for the frontend)
- [dashboard-reports-verification](evidence/dashboard-reports-verification.md) — dated local, mock browser and chunk-size record for the dashboard, drilldowns and search
- [module-delivery-refactor-plan](implementation/plans/module-delivery-refactor-plan.md) — contract checks for every module, shared write mechanics, page-level routing, one-way feature dependencies, locale namespaces per module and smaller workflow tests; delivered 2026-11-29.

### Verification evidence — `evidence/`

Dated results and limitations; historical passes do not establish current live acceptance.

- [module-delivery-refactor-verification](evidence/module-delivery-refactor-verification.md) — OpenAPI drift tests, shared write command, one-way dependencies, page routes, locale namespaces and split workflow tests; entry chunk and suite measurements.
- [access-audit-alignment-verification](evidence/access-audit-alignment-verification.md) — fixed-role access in Users, status routes and audit alignment; failures that predate the change.
- [room-browsing-refinement-verification](evidence/room-browsing-refinement-verification.md) — Property tabs, embedded hierarchy Room lists, shared controls, contextual creation and mock/browser acceptance boundaries.
- [flexible-room-location-p0-p1-verification](evidence/flexible-room-location-p0-p1-verification.md) — preserved baseline, Room contract/filter alignment, execution results, and observed runtime OpenAPI mismatch.

- [modal-consistency-verification](evidence/modal-consistency-verification.md) — shared modal frame, immediate idle dismissal and consistent password forms.

- [user-detail-layout-verification](evidence/user-detail-layout-verification.md) — compact account layout and mounted Access permission disclosures.

- [administration-access-verification](evidence/administration-access-verification.md)
- [administration-foundation-verification](evidence/administration-foundation-verification.md)
- [administration-users-verification](evidence/administration-users-verification.md)
- [audit-api-integration-verification](evidence/audit-api-integration-verification.md) - A0-A5 implementation and frontend gate results; A6 live preflight blocker and evidence limits.
- [frontend-architecture-hardening-verification](evidence/frontend-architecture-hardening-verification.md) — AR0 baseline and AR1 delivery checks, contract drift, production requests, and unresolved browser acceptance.
- [frontend-maintainability-refactor-verification](evidence/frontend-maintainability-refactor-verification.md) — R0/R1 implementation evidence and remaining acceptance boundaries.
- [refactor-baseline](evidence/refactor-baseline.md) — coverage, bundle sizes, login requests, `act` warnings and code counts before the foundations refactor.
- [refactor-verification](evidence/refactor-verification.md) — gate, test, coverage and size results after the foundations refactor, against the baseline.
- [current-ui-verification](evidence/current-ui-verification.md)
- [hierarchy-detail-ui-verification](evidence/hierarchy-detail-ui-verification.md)
- [design-migration-verification](evidence/design-migration-verification.md)
- [gate-1-verification](evidence/gate-1-verification.md)
- [gate-a1-a2-verification](evidence/gate-a1-a2-verification.md)
- [gate-a3-a5-verification](evidence/gate-a3-a5-verification.md)
- [gate-b1-verification](evidence/gate-b1-verification.md)
- [gate-b2-b3-verification](evidence/gate-b2-b3-verification.md)
- [gate-b4-b5-verification](evidence/gate-b4-b5-verification.md)
- [gate-b6-verification](evidence/gate-b6-verification.md)
- [gate-b7-verification](evidence/gate-b7-verification.md)
- [gate-u0-verification](evidence/gate-u0-verification.md)
- [gate-u1-verification](evidence/gate-u1-verification.md)
- [gate-u4-verification](evidence/gate-u4-verification.md)
- [page-system-access-verification](evidence/page-system-access-verification.md)
- [page-system-completion-verification](evidence/page-system-completion-verification.md)
- [page-system-foundations-verification](evidence/page-system-foundations-verification.md)
- [page-system-ps0-verification](evidence/page-system-ps0-verification.md)
- [page-system-remaining-verification](evidence/page-system-remaining-verification.md)
- [page-system-users-verification](evidence/page-system-users-verification.md)
- [building-management-verification](evidence/building-management-verification.md)
- [floor-management-verification](evidence/floor-management-verification.md)
- [hierarchy-frontend-acceptance](evidence/hierarchy-frontend-acceptance.md)
- [hierarchy-contract-verification](evidence/hierarchy-contract-verification.md)
- [property-navigation-verification](evidence/property-navigation-verification.md)
- [property-management-verification](evidence/property-management-verification.md)
- [shape-refinement-verification](evidence/shape-refinement-verification.md)

- [room-workspace-verification](evidence/room-workspace-verification.md) — historical operational-first workspace and inline Structure verification.
- [flexible-room-location-p2-p6-verification](evidence/flexible-room-location-p2-p6-verification.md) — current location modes, Structure explorer, frontend verification and live prerequisites.
- [minimal-structure-refinement-verification](evidence/minimal-structure-refinement-verification.md) — compact Room/Add tiles, progressive loading, quiet Floor navigation and current refinement evidence.
- [structure-explorer-final-polish-verification](evidence/structure-explorer-final-polish-verification.md) — code/type/status tiles, Floor Tabs, correct empty states and compact Building filters.
- [structure-multiple-building-verification](evidence/structure-multiple-building-verification.md) — independent open Buildings, automatic Floor selection, direct status filtering and compatible navigation state.
- [room-workspace-phase-3-verification](evidence/room-workspace-phase-3-verification.md) — optional scope navigation, Room preview/editor, consecutive creation and execution evidence.

- [Frontend readability verification](evidence/frontend-readability-verification.md) — formatting rules, targeted extractions and verification evidence.

### Historical records — `archive/`

Prior audits, migration analysis, and adaptation records; retained for traceability.

- [cleanup-ledger](archive/cleanup-ledger.md)
- [design-migration-analysis](archive/design-migration-analysis.md)
- [session-openapi-adaptation](archive/session-openapi-adaptation.md)
- [shadcnuikit-source-inventory](archive/shadcnuikit-source-inventory.md)
- [ui-template-audit](archive/ui-template-audit.md)

Completed plans keep their final status and deferred follow-ups; archiving does not claim live acceptance.

- [access-audit-alignment-plan](archive/plans/access-audit-alignment-plan.md) — status routes, access administration in Users with fixed roles, and audit alignment with the backend contract of 2026-11-29; live run open.
- [administration-modules-plan](archive/plans/administration-modules-plan.md)
- [audit-api-integration-plan](archive/plans/audit-api-integration-plan.md) - A0-A5 frontend verified; A6 authenticated acceptance blocked on isolated live fixtures.
- [audit-business-readability-plan](archive/plans/audit-business-readability-plan.md) — business-first Audit List/Detail, collapsed permission evidence, compatible identity fields, and coordinated backend acceptance.
- [flexible-room-location-structure-explorer-plan](archive/plans/flexible-room-location-structure-explorer-plan.md) — paired-location contract alignment and planned Structure explorer; P0/P1 increment tracked separately.
- [frontend-architecture-hardening-plan](archive/plans/frontend-architecture-hardening-plan.md) — architecture findings, ordered refactoring checklists, module boundaries, and acceptance gates.
- [frontend-maintainability-refactor-plan](archive/plans/frontend-maintainability-refactor-plan.md) — follow-up R0–R7 checklist; current execution covers authority hardening in R0/R1.
- [missing-api-integration-plan](archive/plans/missing-api-integration-plan.md) — current OpenAPI gaps, Property/Building/Floor workflows, and staged acceptance checklist.
- [page-system-plan](archive/plans/page-system-plan.md)
- [room-api-integration-plan](archive/plans/room-api-integration-plan.md) — planned six-operation Room integration, confirmed UI decisions, ordered task checklists, and separate frontend/live acceptance gates.
- [room-workspace-phase-3-plan](archive/plans/room-workspace-phase-3-plan.md) — approved hierarchy navigation, URL-driven Room preview/editing, consecutive creation, delivery sequence and acceptance gates.
- [ui-foundation-plan](archive/plans/ui-foundation-plan.md)

- [Audit nested v1 verification](evidence/audit-nested-v1-verification.md) — required nested contract, current-label provenance, local acceptance and coordinated release limits.
