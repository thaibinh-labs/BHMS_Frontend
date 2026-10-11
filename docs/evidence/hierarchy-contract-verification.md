# Hierarchy contract verification

Date: 2026-10-11. Scope: centralized route builders, hierarchy request/response
schemas, exhaustive frozen operation coverage, and specification traceability.

The supplied OpenAPI SHA-256 remains
`5F5288F65FBC16ED1262661AA88EB7458A3422D6F052D6400BB5F3AE06C80E6B`,
matching the frozen 42-operation contract. Existing plan/index changes were
created in this chat and are included with this related implementation baseline;
no unrelated working-tree changes were present.

- TypeScript: passed.
- Focused Vitest: 64 tests passed across exhaustive operation/request contract
  tests and hierarchy normalization/identity/bounds scenarios.
- Focused ESLint: passed after formatting/import-order fixes.
- `git diff --check`: passed.

Response validation supports uint32 hierarchy revisions and nullable int32 Floor
order without changing opaque account/role revisions. Raw control characters are
rejected before trimming, matching backend validators. Optional blank text becomes
null; printable Unicode business codes remain accepted.

This is contract/focused-test evidence only. Building/Floor adapters and all new
management UI are pending. No browser, live backend, database, or audit-atomicity
acceptance is established here.
