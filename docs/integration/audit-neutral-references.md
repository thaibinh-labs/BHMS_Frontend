# Audit neutral values and references

The backend [Audit contract](../../../BHMS_Backend/docs/integration/audit/audit-read-api-contract.md#neutral-detail-references-and-access-values)
owns encodings, directory visibility and HTTP behavior. This frontend change keeps the common
Before/After table and takes ownership of Vietnamese presentation, without translating backend prose.

## Ownership

- Backend returns masked recorded Before/After strings and an additive detail-level `references`
  array. It does not return translated Access descriptions or change persisted audit values.
- Audit owns the small Access decoder/presenter in `audit-access-presentation.ts`. Its exact
  action/resource/field/context allowlist mirrors the documented read encodings, not permission
  mutation logic. It builds a frontend-only typed view model and exact raw technical rows in one
  pass, with one contextual reference index per detail. `AuditChangeValue` renders that model without
  parsing, fetching or authorization. The scalar presenter is independent of Access; composition
  flows in one direction. There is no parallel paragraph formatter or generated-text parser.
- Capability wording comes from Access's approved read-only `permission-presentation` interface.
  No policy internals, mutation components, administration API calls or current Role capability
  queries are imported. Audit does not calculate historical effective permissions.
- Entity names remain returned business data. Only system labels and capability descriptions are
  localized; a Role named `Cashier` is not translated by matching its spelling.

## Rendering rules

The detail schema defaults omitted `references` to `[]`. References contain `type`, `id`, nullable
`propertyId`, and nullable `current` code/name. Build one index per detail using all three identity
key members, normalizing GUID hex case. Conflicting duplicate references use ID-only fallback.

Supported encodings are assignment blocks (`propertyId:roleId:extraCapabilities`, separated by
semicolons), a single nullable Role ID, comma-separated capability keys, and reset staff ID lists.
Both sides must parse completely before a field is formatted. Null remains unrecorded; valid empty
lists receive specific Vietnamese empty-state text. Duplicate Property assignments, zero IDs,
empty list tokens or malformed delimiters preserve both raw sides. Unknown capability keys remain
literal keys, and repeated keys/users remain visible. Older prose is never parsed or translated.

Masked values are handled first and never rendered through the reference index. The common table
renders Property names as primary text, codes as secondary text, and Role/grant facts on separate
labelled lines. Multiple assignments use quiet separators, and capabilities/staff use plain lists.
Names have no artificial JSON quotation marks; controls, formatting characters and line separators
are visibly escaped. All data renders as React text, never HTML.

Resolved IDs and known capability keys are omitted from the business cells. Missing/unavailable
names retain full recorded IDs; unknown capabilities retain their literal keys because those are
the only available descriptions. One note above the table identifies current names only when a
resolved label is shown: `Tên khu trọ, vai trò và nhân viên trong phần quyền là tên hiện tại khi tra cứu.`
All existing rows/states remain; no diff engine or inferred effective permission is added.

One native `Chi tiết kỹ thuật` disclosure below the table starts closed. It reuses the common table
to show original field keys and exact permitted Before/After strings for richly presented Access
fields with nonempty raw content. Null and empty string remain distinguishable through existing
raw-value fallbacks. Hidden, unsupported and malformed fields contribute no technical rows; malformed
fields stay opaque in the main table. Omit the disclosure when there is no technical content. Its
event key resets it closed on event navigation, while normal same-event rerenders preserve native
open state. Existing authority/loading guards remove both business and technical evidence.

Value cells are top-aligned with equal Before/After widths. Small screens keep the named,
keyboard-focusable horizontal table region rather than introducing a separate mobile layout.
No tooltip, dialog, copy control, new API request or shared-component framework is added.

Property assignments, Role names, explicit grants, Role capability mappings and affected reset
staff are distinct facts. Removing a grant does not prove effective access was lost; the Role may
still provide it. No current mapping, profile, directory cache or additional API read reconstructs
historical access. IDs are not used as authorization proofs.

## Compatibility and verification

Audit detail cache keys use `neutral-v1`; list keys retain `nested-v1`. Key recognition and actor
revision invalidation cover both isolation from old cached display responses and clearing legacy
entries on authority changes. Missing reference metadata produces ID-only display; unknown/malformed
values retain opaque fallback. API shapes for individual changes remain unchanged.

Backend and frontend can roll out independently without data migration. Align both artifacts to
get current names; older artifacts can temporarily show raw or ID-only values. No producer,
historical record, shared table or administrative editing flow changes are part of this work.

Verify parser/presentation parity cases, API schema/defaults, raw-value preservation, P/Q Role
isolation, null/empty/redacted states, unknown capabilities, safe names, common-table workflow,
old cache isolation and authority invalidation. Real authorization and identity SQL are verified
in backend PostgreSQL suites; frontend mocks and browser checks do not establish live acceptance.
The [change-cell presentation verification](../evidence/audit-change-cell-verification.md) records
the business/technical separation and responsive keyboard checks.
