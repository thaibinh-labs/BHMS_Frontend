# Current UI verification

Update 2026-10-09: [administration foundation verification](administration-foundation-verification.md)
records the split navigation, fixed global Users scope, authorized Audit unavailable
state, and new responsive evidence. The checks below retain their original date.

Date: 2026-10-07. Target: `BHMS_Frontend/apps`.

The current implementation uses the light Ocean Blue visual system, a compact
responsive shell, shared numbered pagination, grouped access permissions,
explicit member-removal confirmation and reusable operation notifications.
The retired ocean design-review directory is removed; its prototype and capture
artifacts are not required to build or test the application.

## Verification

| Check                                                                                                           | Result                             |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `yarn lint`                                                                                                     | Passed in the application checkout |
| `yarn check-types`                                                                                              | Passed                             |
| `yarn build`                                                                                                    | Passed                             |
| `yarn vitest run --maxWorkers=1 --minWorkers=1`                                                                 | 256 tests / 33 files passed        |
| `yarn playwright test e2e/application-shell.spec.ts e2e/access-integration.spec.ts --workers=1 --reporter=line` | 25 mock browser checks passed      |

Commit-boundary snapshots were exported from the Git index without changing the
working sources. The visual, shell, pagination, permission-editor and removal
snapshots passed type checks and their focused tests (8, 21, 3, 19 and 17 tests,
respectively). An initial temporary-snapshot test run required an explicit
test-only API URL. Lint is recorded from the real checkout because sharing its
dependencies through a temporary-directory junction affects import-zone rules.

Existing React `act` warnings, the stale Browserslist database warning and the
production bundle-size warning remain non-blocking. Unit and mock browser
evidence does not prove live backend authorization, database or audit behavior.

## References

- [Current design contract](../DESIGN.md)
- [UI token reference](../ui/ui-token-reference.md)
- [Shared operation feedback](../ui/notification-feedback.md)
