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
