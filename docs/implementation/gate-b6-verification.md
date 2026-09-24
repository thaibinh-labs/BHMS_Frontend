# Foundation B / Gate B6 quality gate

## Quality coverage added

- Added a Playwright application-shell smoke suite for the mock-backed app.
- The desktop scenario checks the shared shell, grouped navigation, module page header, and intentional unavailable state.
- The mobile scenario checks the responsive Sheet navigation.
- Simplified Playwright configuration to run against the mock-backed Vite app without the removed sample-auth storage-state setup. It uses the locally installed Edge Chromium channel when available.

## Verified on this host

- `yarn check-types`
- `yarn lint`
- `yarn test --run` — 14 files / 30 tests passed.
- Existing B1–B5 Storybook production build succeeded before this gate; rerun `yarn build-storybook` in CI with this gate.

## Environment-blocked verification

`yarn playwright test` is not verified on this host. The Playwright binary download did not complete, and while a local Edge channel is available, both Playwright-managed and manually started Vite processes failed to expose `http://127.0.0.1:3000` for browser navigation in this execution environment.

Run locally or in CI:

```powershell
cd apps
yarn playwright test
```

The test is mock-backed; it does not claim a live backend verification.
