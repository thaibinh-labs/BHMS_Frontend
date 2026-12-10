# Dialog consistency: verification

Results for the [dialog consistency plan](../implementation/plans/dialog-consistency-plan.md), recorded
2026-12-08 on branch `feat/dialog-consistency`.

## Local checks

| Check | Result |
| --- | --- |
| `yarn check-types` | Pass |
| `yarn format:check` | Pass |
| `yarn check-boundaries` | 58 pass, including the new Invoices → Billing period read surface |
| ESLint on every changed file | Pass |
| `yarn test:ci` | 1637 of 1638 pass. `audit-contextual-links.test.tsx` "Property history…" times out; it also fails on the base commit `95e59c0`, so the branch did not cause it. |
| `dialog-layout.test.ts` | Every feature dialog passes the spacing check; the distinct-action helper self-check passes |

## Browser tests (MSW)

Specs run: `invoice-workflows`, `modal-consistency`, `hierarchy-workflows`, `remaining-surfaces`,
`structure-explorer`, `users-workflows`, `users-workspace`.

- 62 of 65 pass after the shared `dismiss` helper moved to **Đóng**.
- 3 fail in `remaining-surfaces.spec.ts` "unavailable modules retain page semantics": the spec still
  expects the Invoice placeholder title "Hóa đơn, thanh toán và công nợ", which went away when the
  Invoice module became available on `feat/invoice-payment-debt`. The failure is unrelated to dialogs.
- Storybook specs (`e2e/storybook/*`) were not run.

## Browser check

On the mock server at 1440px, the monthly invoice dialog shows the month stepper, the X/Y chosen
summary and the unfinalized-period warning on the left, and the Contracts table with a choose-all box
on the right, with **Đóng** beside **Lập nháp**. A first pass showed a horizontal scrollbar on the
table and a repeated description; both were fixed in `2adfeba`. The payment, void and figures dialogs
were checked by their unit tests only.
