# Invoice, Payment and Debt verification

Date: 2026-12-07. Branch `feat/invoice-payment-debt`.
Contract: backend `feat/invoice-payment-debt` at `58fbde5`,
`docs/integration/contracts/openapi-2026-12-07.json`.
Plan: `docs/implementation/plans/invoice-payment-debt-plan.md`.

Scope: invoice list and monthly drafts, invoice detail and draft editing,
payments with allocation, the Debt view, the Contract invoices tab, Owner
corrections (adjust, cancel issued, reverse allocation, void, refund) and the
move-out settlement invoice.

## Local checks (run 2026-12-07)

- `yarn check-types`, lint on the changed files, `yarn check-boundaries`,
  `yarn format:check`: pass on every commit of the branch.
- `yarn test:ci`: 182 files, 1610 tests. The first run had 2 failures, both
  in tests outside the invoice screens, and both were fixed on this branch:
  - `shell.test.tsx` looked for the invoices sidebar link as a Cashier with
    no Property access. That only worked while the entry was a placeholder.
    The test now uses the Owner.
  - `billing/period.test.tsx` expected last month's reading window to be
    open. It closes on the 5th, so the test failed from the 6th of each
    month. The test now pins the date to the 3rd.
- After the fixes, those two files pass (12 tests). The full suite was not
  re-run.

## Mock browser run (Playwright with MSW, 2026-12-07)

`yarn playwright test e2e/invoice-workflows.spec.ts`: 2 passed.

| Test                                                                              | What it proves                                                                                                                                                                     |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Owner drafts, issues and collects a month invoice, and the debt clears (`@smoke`) | Monthly draft for an active Contract, issue, the invoice listed in Debt with its outstanding amount, a payment from the Debt row allocated in full, Debt empty, the payment listed |
| A payment the server forbids is not recorded and says why                         | A 403 on the payment create keeps the dialog open with the failure, and no payment appears                                                                                         |

The mock starts with no Contract. The spec seeds one active Contract through
the mock modules in the page, as `users-workspace.spec.ts` does for faults.

## Live run

Not run. No backend was running and no `BHMS_E2E_*` values were set. A
live run needs the steps in `docs/integration/live-integration-testing.md`
and a dataset with an active Contract in a Property the test accounts can
reach.
