# Neutral Audit reference presentation verification

Executed locally on 2026-10-28. The frontend already contained staged Access/User work; its staged
diff is unchanged. These unstaged Audit changes implement the approved
[neutral value/reference contract](../integration/audit-neutral-references.md). Backend enforcement
and PostgreSQL results are recorded [separately](../../../BHMS_Backend/docs/evidence/audit/audit-neutral-reference-evidence.md).

## Commands and results

Run from `apps` unless stated otherwise:

| Command | Result |
| --- | --- |
| `yarn test:ci src/features/audit src/app/__tests__/audit-workflows.test.tsx src/lib/audit-query-keys.test.ts src/lib/session/session-cache-boundary.test.tsx src/testing/mocks/audit-handlers.test.ts` | 157 passed across 12 files |
| `yarn lint` | Passed; 0 errors, 80 existing browser/tooling warnings outside the Audit changes |
| `yarn check-types` | Application and maintained tooling type checks passed |
| `yarn check-boundaries` | 41 passed, including the Audit presenter collaboration surface |
| `yarn build` (repository root) | Production build passed |
| `yarn --cwd apps check-production` (repository root) | Passed; 42 emitted files checked |
| `yarn playwright test e2e/audit-history.spec.ts --grep "neutral references" --workers=1 --reporter=line` | 2 Chromium tests passed at 375px and 1440px |

## Verified behavior

- The API schema accepts contextual current references, rejects malformed IDs, and defaults an
  omitted reference collection to empty for older backend responses.
- Both raw sides decode completely or remain opaque. Null, empty, unknown capability, duplicate
  token/user, malformed assignment, wrong-context and redacted cases retain distinct semantics.
- Vietnamese labels come from frontend presentation and the existing approved Access interface;
  entity names remain returned business data. Names are marked current with recorded IDs, and
  current Role mappings never infer historical permissions.
- References are matched by type/ID/Property. Missing and ambiguous references use ID-only display;
  a Role name at P is not reused at Q. Quotes, controls and formatting characters cannot generate
  an apparent additional assignment block.
- A common-table workflow renders the screenshot's assignment addition, capability labels and
  unchanged Owner status without another Access request. Mock audit-only masking clears the
  reference sidecar together with values.
- Detail cache keys use `neutral-v1`. Old nested/flat entries are isolated while actor revision
  invalidation still clears older keys. Other Audit list keys retain their existing version.
- Two browser cases modify only their browser's synthetic fixture through Vite's development
  module. They assert current names, contextual ID-only fallback, Vietnamese capabilities, no
  additional non-Audit API requests after navigation, and no document overflow at either width.
  No test endpoint, persistent fixture event or production mock control was added.

## Limits

Browser verification uses Vite/MSW and fallback fonts, not an authenticated live backend. React
hydration, stale Browserslist and terminal-color warnings were non-failing. No production deployment,
commit, physical-device acceptance, full unrelated frontend suite or Storybook run was performed.
The backend HTTP and PostgreSQL suite is real-adapter evidence, distinct from these frontend mocks.
