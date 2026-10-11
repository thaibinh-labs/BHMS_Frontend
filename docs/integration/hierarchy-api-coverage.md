# Hierarchy API integration coverage

Date: 2026-10-11. Authority: [contract](contracts/openapi-2026-10-09.json),
[delivery plan](../implementation/plans/missing-api-integration-plan.md),
and [administration operation inventory](../implementation/plans/administration-modules-plan.md#3-complete-api-coverage).

Contract coverage is not adapter/UI/live coverage. The exhaustive method/path
set is checked in `apps/src/lib/administration-contract.test.ts`; it contains
exactly the 42 frozen operations. Request schemas are checked against required
wire fields; hierarchy tests additionally verify normalization, numeric bounds,
and response parent identity. Property, Building and Floor management now have
adapters and frontend workflows.
The statuses below distinguish this from real-backend acceptance.

| Operations | Workflow / ownership | Specification | Integration status |
| --- | --- | --- | --- |
| S01–S04 (4) | Session login/refresh/logout/me | WF-AUTH-001, DEC-074 | Existing integration; live acceptance pending |
| A01–A13 (13) | Existing Users/Access; A07 supplies target-P actor context | REQ-PERM-001–016 | Existing integration; D4/D5 acceptance pending |
| U01–U07 (7) | Account creation/detail/profile/status/password | Existing administration plan US-01–06 | Existing integration; D4/D5 acceptance pending |
| S05/S06 (2) | PR-01 Property discovery/detail | REQ-PROP-001, REQ-PROP-005 | Directory/detail integrated; mock-backed acceptance; live pending |
| M01 | PR-02 Property create | REQ-PROP-001, BR-PROP-001, WF-PROP-001 | Adapter/UI integrated; mock-backed acceptance; live pending |
| M02 | PR-03 Property edit | REQ-PROP-001, WF-PROP-001, S2-D13 | Adapter/UI integrated; mock-backed acceptance; live pending |
| M03/M04 (2) | PR-04 Property lifecycle | REQ-PROP-004, BR-PROP-006–007 | Adapter/UI integrated; mock-backed acceptance; live pending |
| M05/M06 (2) | BL-01 Building list/detail | REQ-PROP-002–003, REQ-PROP-005 | List/detail integrated; mock-backed checks; live pending |
| M07 | BL-02 Building create | REQ-PROP-002–003, BR-PROP-002 | Adapter/UI integrated; mock-backed checks; live pending |
| M08 | BL-03 Building edit | REQ-PROP-003, WF-PROP-001, S2-D13 | Adapter/UI integrated; mock-backed checks; live pending |
| M09/M10 (2) | BL-04 Building lifecycle | REQ-PROP-004, BR-PROP-006–007 | Adapter/UI integrated; mock-backed checks; live pending |
| M11/M12 (2) | FL-01 Floor list/detail | REQ-PROP-002–003, REQ-PROP-005 | Adapter/UI integrated; focused checks; live pending |
| M13 | FL-02 Floor create | REQ-PROP-002–003, BR-PROP-002–003 | Adapter/UI integrated; focused checks; live pending |
| M14 | FL-03 Floor edit | REQ-PROP-003, WF-PROP-001, S2-D13 | Adapter/UI integrated; focused checks; live pending |
| M15/M16 (2) | FL-04 Floor lifecycle | REQ-PROP-004, BR-PROP-006–007 | Adapter/UI integrated; focused checks; live pending |

Hierarchy schemas live in `features/properties/api/hierarchy-contracts.ts`.
Building/Floor management workflows are integrated.
42/42 operations now have frontend usage: the existing 26, four Property commands,
six Building operations and six Floor operations. See [Property verification](../evidence/property-management-verification.md).
Room-dependent acceptance remains deferred. All live results remain pending.

See [Building verification](../evidence/building-management-verification.md) and
[Floor verification](../evidence/floor-management-verification.md).
The subsequent [cross-module frontend acceptance](../evidence/hierarchy-frontend-acceptance.md)
adds responsive browser evidence for all Building/Floor management workflows,
shared draft recovery and existing Session/Users/Access regressions. This upgrades
the focused/mock checkpoints above to frontend/browser verified; all live gates
remain pending.
