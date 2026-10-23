# Authenticated live I0–I2 verification

Run from `apps`: `yarn playwright test --config playwright.live.config.ts`.
Mock Playwright excludes `e2e/live`; live Playwright never starts MSW. Tests run
sequentially, with no retries, saved authentication state, screenshots, traces or
videos containing credentials. Missing prerequisites fail the named preflight and
skip the authenticated journeys; that is blocked evidence, not a passing release gate.

Supply environment variables through the local shell/CI secret store:

| Variable | Required value / dataset constraint |
|---|---|
| `BHMS_E2E_DATASET` | `preprovisioned` confirms an isolated test dataset |
| `BHMS_E2E_OWNER_EMAIL`, `BHMS_E2E_OWNER_PASSWORD` | Active global Owner with relevant access capabilities |
| `BHMS_E2E_DELEGATE_EMAIL`, `BHMS_E2E_DELEGATE_PASSWORD` | Existing member with contextual `access.users.manage` and `access.roles.manage` |
| `BHMS_E2E_PROPERTY_ID` | Active readable Property authorized for both actors |
| `BHMS_E2E_MEMBER_ID` | Different, active existing member with a readable assignment; never either acting account or Owner |
| `BHMS_E2E_MEMBER_GRANT` | Known Property-eligible grant in the delegate ceiling, not inherited from the target role; toggling must preserve readability |
| `BHMS_E2E_API_URL` | Optional; defaults to `https://localhost:7296` |
| `BHMS_E2E_PORT` | Optional; defaults to 3000; its localhost origin must already be authorized by backend CORS |

Trust the existing backend HTTPS certificate through the approved local setup.
Do not set `ignoreHTTPSErrors`, weaken CORS or replace real errors with mocks.
Ensure the application port is available. Fixture creation/account lifecycle are
out of scope: ask the dataset maintainer to pre-provision, never reset real access.

Journeys cover live Owner session/global lists, delegate discovery/explicit context,
and a delegated member write with loaded revision. The member test explicitly
restores its original grant with a fresh editor/revision. If a run is interrupted
or restoration fails, review that dedicated member's access before reuse; no access
reset job runs. Do not run these writes against a production account.

Before marking checkpoints complete, extend/record dataset-specific Owner onboarding,
assignment preservation, role mutation/invalidation and protected/escalation/readability/
stale-revision rejection evidence. The implemented mock suite covers these frontend
behaviors but cannot replace their authenticated live acceptance.

## Audit A6 read acceptance

Run only the Audit suite from `apps`:

```powershell
yarn playwright test --config playwright.live.config.ts e2e/live/audit.live.spec.ts --reporter=list
```

The suite uses the existing no-mock, trusted-HTTPS configuration. It performs no
business writes, fixture creation, permission changes, or cleanup mutations.
Its preflight fails with missing variable **names** and skips authenticated
journeys when prerequisites are absent. Credentials are supplied through the
approved shell/CI secret store; no authentication state, traces, video or
screenshots are saved by the live configuration.

In addition to `BHMS_E2E_DATASET=preprovisioned`, the Owner/delegate credential
pairs and `BHMS_E2E_PROPERTY_ID`, provide:

| Variable | Dedicated dataset requirement |
| --- | --- |
| `BHMS_E2E_AUDIT_ONLY_EMAIL`, `BHMS_E2E_AUDIT_ONLY_PASSWORD` | Active P member with `audit.read` and required Property discovery, without Users administration |
| `BHMS_E2E_AUDIT_DENIED_EMAIL`, `BHMS_E2E_AUDIT_DENIED_PASSWORD` | Active P member without `audit.read` |
| `BHMS_E2E_AUDIT_OTHER_PROPERTY_ID` | Q, inaccessible to the delegate and Audit-only actor |
| `BHMS_E2E_AUDIT_GLOBAL_EVENT_ID` | Known Owner-readable event with null Property |
| `BHMS_E2E_AUDIT_PROPERTY_EVENT_ID` | Known event at P, with recorded changes minimized for the delegate and a workflow reference |
| `BHMS_E2E_AUDIT_OTHER_EVENT_ID` | Known event at Q, inaccessible to the delegate |
| `BHMS_E2E_AUDIT_WORKFLOW` | Workflow with at least two Owner-readable events at P, for limit-1 cursor traversal |
| `BHMS_E2E_AUDIT_INACTIVE_ACTOR_ID` | Inactive actor appearing in the first actor-lookup page for P's current seven-day range |

The delegate requires `audit.read` at P, no access to Q, and no detailed change
capabilities for the chosen event. The dataset maintainer must confirm these
relationships; arbitrary production event IDs are not an acceptable substitute.

The prepared journeys cover global/direct event inspection, P masking and scoped
workflow entry, inaccessible Q events, Audit-only actor lookup without Users reads,
cursor-only continuation/Previous/Refresh, and denied-reader no-request behavior.
Before A6 can close, also record live date-boundary, absent/minimized/redacted
snapshot combinations, contextual return, and stale-cursor/authorization behavior
using maintainer-controlled fixture changes. These are not certified by a passing
preflight or by mock tests. Never change real account permissions to induce them.
