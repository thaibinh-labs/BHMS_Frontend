# Frontend review must-fix verification

Date: 2026-11-06. All runs are local. Browser runs use MSW, not the real backend.

| Check | Result |
| --- | --- |
| `yarn check-types`, `check-boundaries`, `check-generator`, `check-production`, `build`, `build-storybook` | Passed |
| `yarn lint`, `format:check` | Passed; lint has 0 errors and 98 existing warnings |
| `yarn test:ci` | 1164 passed in 104 files on Zod 4; 10 validation tests added after that, and 82 focused tests then passed |
| Playwright with MSW, using installed Edge | 208 passed |
| `yarn audit --groups dependencies` | 0 vulnerabilities |
| Real backend via AppHost, `POST /api/v1/users/refresh` with `curl` | Invalid token 401, empty body 400, over the limit 429 |

The Playwright run used a temporary config with `channel: 'msedge'`, because no
Playwright browser is installed on this machine. Earlier runs failed 1–2 tests on
5s assertion timeouts under full parallel load. A failure snapshot showed the login
form had rendered, so the mock config now allows 10s.

Over the rate limit, responses keep the CORS origin header, so browsers can read the
429. The backend sends no `Retry-After`, so login shows the generic wait message.

Not run: live Playwright specs, which need a provisioned dataset and `BHMS_E2E_*`
values. No browser session has exercised refresh against the real backend.
