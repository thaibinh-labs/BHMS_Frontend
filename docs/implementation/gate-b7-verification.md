# Foundation B / Gate B7 implementation record

## Implemented mock access journey

- Browser mock session state now begins anonymous and supports the documented
  Owner, Manager, and Cashier demo accounts. It resets to anonymous on sign-out.
- The login page now contains validated username/password fields, pending state,
  safe error feedback, internal-only redirect handling, and a visible mock-data
  notice.
- SessionProvider exposes sign-in through SessionPort; the live HTTP adapter is
  unchanged and remains an unverified proposed contract.
- The application shell exposes the mock-data marker and returns to login after
  sign-out.
- The Playwright suite now starts anonymous and covers login redirect, module
  navigation state, sign-out/reload, and capability-filtered mobile navigation.

## Verification performed

- `yarn check-types` - passed.
- `yarn lint` - passed.
- `yarn test --run` - passed: 16 files / 41 tests.
- `yarn build-storybook` - passed. Existing optional-addon, browser-data, and
  bundle-size warnings remain non-blocking.

## Environment-blocked browser verification

`yarn playwright test` did not execute a browser scenario on this host because
Playwright timed out waiting 30 seconds for the configured Vite web server URL.
This is the same environment boundary recorded for B6. The source must be run
locally or in CI with a reachable `http://127.0.0.1:3000` to collect B7 browser
evidence.

## Evidence boundary

This gate is mock-backed only. It does not establish live bearer login,
token/cookie storage, refresh semantics, or a real current-actor endpoint.
