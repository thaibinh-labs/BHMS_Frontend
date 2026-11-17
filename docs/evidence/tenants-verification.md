# Tenant create, search and detail (checkpoint 3.1) verification

Date: 2026-11-16. Branch `claude/tenant-create-search-detail-80bcfe`.
Contract: backend `claude/happy-gauss-034094` at `f699443`,
`docs/integration/tenants/tenant-contract.md` (status: current). First built
against `ed1b07f`; updated 2026-11-17 for three changed rules: a duplicate
document is a 409 with no `errors` map, binding errors and a missing
`Idempotency-Key` answer before authorization, and a missing required member
is a 400 with no field key.

Scope: Tenant create, search and detail under a selected Property (DEC-082).
Update, deactivate, linking, attachments and any Contract or Occupancy UI are
not built.

## What is covered

| Rule | Where |
| --- | --- |
| Absent key means not visible, null means not provided | `tenant-contracts.test.ts`, detail tests |
| Only the full name is required; field rules; dates in Asia/Ho_Chi_Minh | `tenant-contracts.test.ts` |
| Search criteria only in the POST body, never in the URL or query key | `tenant-keys.test.ts`, list test, Playwright smoke |
| Loading, empty, no-result, forbidden, retry and rate-limit states | `tenant-workflows.test.tsx` (search list) |
| Sensitive inputs and fields hidden without `tenant.sensitive.read` | create and detail tests |
| Possible duplicate phone warning that never blocks create | create test |
| New `Idempotency-Key` per intent; same key and body on resend after an unknown outcome | create test |
| Authority re-checked before the write | create test |
| Duplicate document, 429 with retry time, lifecycle conflict by `ApiError` code | create tests |
| Server field errors mapped by an explicit map; unmapped shown on the form | create test |
| A 400 with no `errors` map shows a generic form message | create test |
| Detail shows the profile only: contact rail, personal details, identity document (number masked until shown), note | detail test, `tenant-detail.test.ts`, Playwright smoke |
| Route guard and Property requirement | `administration-route.test.tsx`, list tests |
| Vietnamese labels; `CCCD` upper-case; label keys built from contract values | `tenant-labels.test.ts` |
| Shared text, email and phone rules (email looser than `z.email()`, as on the server) | `lib/validation-rules.test.ts` |
| Dates picked with the shared date-only `DatePicker`, capped at today | `date-time-picker.test.tsx`, create test |

## Local checks (run 2026-11-16)

- `yarn check-types`, `yarn lint`, `yarn check-boundaries`, `yarn format:check`,
  `yarn check-generator`: pass.
- `yarn test:ci`: 124 files, 1237 tests, pass. Not re-run after the
  2026-11-17 contract update, which touched only Tenant files.
- `yarn build` and `yarn check-production`: pass (60 files).

## Review follow-up (run 2026-11-17)

Shared validation rules, label keys from contract values, and a date-only
`DatePicker` used by the create form.

- `yarn check-types`, `yarn lint`, `yarn check-boundaries`: pass.
- `yarn test:ci`: 125 files, 1244 tests, pass.
- Playwright on MSW, `e2e/tenant-workflows.spec.ts` and
  `e2e/audit-history.spec.ts` (Audit uses the same picker): 39 tests, pass.

## Mock (MSW) runs

- Vitest, `src/app/__tests__/tenant-workflows.test.tsx`: 19 tests, pass
  (re-run 2026-11-17).
- Vitest, `src/testing/mocks/tenant-handlers.test.ts`: 8 tests, pass
  (re-run 2026-11-17). These
  check the mock against the contract; they say nothing about the backend.
- Playwright, `e2e/tenant-workflows.spec.ts`: 2 tests, pass (one `@smoke`
  create → search → detail, one 403 case). `e2e/application-shell.spec.ts` and
  `e2e/remaining-surfaces.spec.ts` were updated for the released route and pass.
  The rest of the Playwright suite was not run.

## Browser observation (2026-11-17, mock)

Detail page (layout A) in the in-app browser against MSW, signed in as the
mock Owner: 1440 px shows the contact rail beside the sections; 375 px stacks
them with no horizontal page scroll. Only console errors were the expected 401
session probes before sign-in. No zoom, keyboard-only or screen-reader pass.

## Live run

Not run: the backend slice is not ready. `e2e/live/tenant.live.spec.ts` is
added and skips itself until `BHMS_E2E_*` values are set. Mock-based tests do
not prove backend integration. 3.1 has no deactivate route, so each live run
leaves one Tenant in the isolated dataset.

## Known limits

- Client length limits count UTF-16 units, the contract counts code points.
  Astral characters reach the limit early on the client; the server decides.
- The mock does not simulate the per-user rate limits or audit; 429 is tested
  with a forced response.
