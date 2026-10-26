# Audit nested v1 verification — 2026-10-25

The approved coordinated v1 replacement is implemented in the frontend schemas, presentation,
context validation, links, fixtures and mocks. Detail uses actorAccessSnapshot.isRedacted.
Current labels are explicitly read-time data; recorded references and snapshot values retain
precedence and provenance. No legacy flat-response or remembered-name fallback remains.
Event/detail query keys carry nested-v1. Requests and existing directory/metadata routes are unchanged.

## Local verification

Executed from the frontend root (or apps for the explicitly scoped checks) on 2026-10-25:

| Command | Result |
| --- | --- |
| `yarn check-types` | Passed, application and tooling |
| `yarn lint` | Passed, 0 errors; 62 tooling warnings outside the changed Audit files |
| `yarn --cwd apps check-boundaries` | 38 passed |
| `yarn test:ci` | 848 tests passed across 76 files; default one-worker configuration |
| `yarn build` | Passed |
| `yarn --cwd apps check-production` | Passed, 40 artifacts |
| `yarn --cwd apps playwright test e2e/audit-history.spec.ts --workers=1 --reporter=line` | 25 passed against the final fixtures |
| `git diff --check` | Passed |

The initial 24 browser cases and the added nested current-label case passed separately; the
final combined 25-case run also passed. Browser coverage includes 375/768/1024/1440px,
keyboard navigation, current-label provenance, independent masking notices, direct detail entry,
Property/context navigation, cursor traversal and absence of directory enrichment requests.
Build/browser output also included the existing Browserslist age advisory and Node color warnings.
A focused workflow initially timed out under concurrent verification; its exact-code entry helper
now uses user paste rather than typing each character. The complete suite passed with no timeout
increase. No production behavior or assertion was weakened.

## Limits and release

The browser checks use MSW fixtures. They do not establish authenticated live API acceptance.
The [backend evidence](../../../BHMS_Backend/docs/evidence/audit/audit-nested-v1-evidence.md)
records separate real PostgreSQL and HTTP/OpenAPI checks. Deploy both applications in a controlled
cutover, require reload and clear incompatible Audit caches; roll back both versions together.
No deployment, live credential use or production-data operation was performed. The previous A6
live-acceptance boundary remains open.
