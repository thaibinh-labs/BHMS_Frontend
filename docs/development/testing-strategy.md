# Frontend testing strategy

What each test layer proves, when to add a test, and what to leave untested.
Commands and CI jobs are at the end of this page.

## Layers

| Layer | Where | Proves | Does not prove |
| --- | --- | --- | --- |
| Pure unit (Vitest) | `*.test.ts` beside the code | Parsers, Zod contracts, key factories and refresh policies, filter/URL models, presentation mappers, guards such as `room-write` | Rendering, routing, network |
| Component (Vitest + Testing Library) | `*.test.tsx` beside the component | Behavior of one shared control or feature component: states, keyboard, focus, accessible names | Real layout, real API |
| Workflow integration (Vitest + MSW) | Single-page cases beside the page as `src/app/routes/app/<module>/<page>.test.tsx`; cross-page flows and Property pages in `src/app/__tests__/`, with each module's shared setup in `<module>-harness.tsx` | A user flow through real providers, router, query cache and the MSW API: drafts, conflicts, authority races, refresh after commit | Real browser layout; backend behavior |
| MSW handler checks | `src/testing/mocks/*.test.ts` | The mocks still follow the released contract rules other tests rely on (scope, filtering, pagination, redaction) | That the backend does the same |
| Mock browser (Playwright) | `e2e/*.spec.ts` | Real-browser layout, reflow, viewport widths, focus and dialogs against MSW. `@smoke` marks one critical path per area for PR CI | Backend integration |
| Storybook browser | `e2e/storybook/` | Shared components in isolation in a real browser | App wiring |
| Live (Playwright) | `e2e/live/*.live.spec.ts` | Integration with a running backend and provisioned dataset; not in CI | Anything when skipped for missing `BHMS_E2E_*` |

A passing mock test says nothing about the backend.

## When to add a test

- New branching logic in `lib/` or a feature's `api/`/`lib/`: a pure unit test.
- New query key or refresh policy: assert what it matches and what it must not
  (other actor, old revision, other Property/Building).
- New workflow or command: one workflow test for the success path and each recovery
  path the UI exposes (invalid/no-op, conflict, unknown outcome, authority change).
- New layout-sensitive surface: a Playwright check at the widths the design requires.
  Tag `@smoke` only for a critical flow not already in the smoke set.
- New screen: add its route to `e2e/accessibility.spec.ts`, which fails on
  serious or critical axe violations.
- Bug fix: a test at the lowest layer that reproduces it.

## What not to test

- Library behavior (React state, Radix primitives, TanStack Query internals, Zod itself).
- Thin wrappers with no branching, such as a `useState` toggle hook.
- The same rule at several layers. Timing rules (notification lifetime, debounce)
  belong in fake-timer unit tests; browser tests check only what needs a browser.
- Exact tuple or object shapes for their own sake; assert behavior (cache sharing,
  matching, invalidation) instead.
- Copy text in assertions where a role, label or error code identifies the element;
  when text is the point, compare against `translate(...)` rather than an English literal.

## Rules

- No sleeps (`waitForTimeout`), no force-clicks; wait on state with web-first assertions.
- Run Vitest with `yarn test:ci`, which caps workers for the heavy workflow suites;
  an uncapped `yarn vitest run` can time out on them.
- Tests must not import across feature boundaries; build literal descriptor keys
  instead of importing another feature's key factory.

## Commands

From `apps`:

```bash
yarn check-types
yarn lint
yarn check-boundaries
yarn check-generator
yarn test:ci
yarn build
yarn check-production
yarn test-e2e
yarn build-storybook && yarn playwright test --config playwright.storybook.config.ts
```

Install the browser once with `yarn playwright install chromium --with-deps`. Set
`PLAYWRIGHT_PORT` or `PLAYWRIGHT_STORYBOOK_PORT` if the default ports are taken. The production
check needs a fresh build and rejects mock or demo code in it.

## CI

[Pull request checks](../../.github/workflows/react-vite-ci.yml) run types, formatting, lint,
boundary and generator checks, the production build and artifact check, Vitest in 3 shards and
the `@smoke` browser tests. The [full run](../../.github/workflows/e2e-full.yml) adds every mock
browser test and the Storybook checks, after a merge to `main`, nightly, on demand, or on a pull
request labelled `full-e2e`. [Live tests](../integration/live-integration-testing.md) need a
running backend and are run by hand.
