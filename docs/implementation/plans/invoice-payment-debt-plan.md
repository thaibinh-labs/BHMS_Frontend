# Invoice, Payment and Debt: implementation plan

| Metadata      | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type          | plan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Status        | approved 2026-12-07 with the defaults of section 10                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Owner         | Binh Vo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Authority     | [New module standard](../../architecture/new-module.md), [module boundaries](../../architecture/module-boundaries.md), [page-pattern handbook](../../ui/page-pattern-handbook.md), [Billing UI design](../../ui/billing-ui-design.md); backend [invoice](../../../../BHMS_Backend/docs/integration/billing/invoice-contract.md) and [payment](../../../../BHMS_Backend/docs/integration/billing/payment-contract.md) contracts; MG-05 sections 5 to 9 and 13, DEC-094 and DEC-095 in BHMS_Specifications |
| Last reviewed | 2026-12-07 (approved by the owner with the defaults of section 10; nothing built)                                                                                                                                                                                                                                                                                                                                                                                                                        |

The backend now serves invoices, payments, debt, owner corrections and the move-out settlement. The
route catalog still shows **Hóa đơn, thanh toán và công nợ** as a placeholder. This plan builds that
module, plus the Debt part of AC-MG03-006 on the Contract page, by the
[new module standard](../../architecture/new-module.md). It reuses the Contract and Billing patterns,
and first moves the parts Billing wrote for itself into shared code, because this module needs them
a third time.

## 1. Scope

In:

- Monthly invoice drafts for chosen Contracts; draft edit (manual lines, due date, note), issue and
  cancel.
- Invoice list and detail with settlement status, overdue, the `adjusted` badge and the warnings of a
  draft.
- Payments: record with allocations, allocate later, list with totals, detail.
- Debt: list and totals, oldest due date first.
- Owner corrections: invoice adjustment, cancelling an issued invoice, allocation reversal, void
  with replacement, refund.
- Move-out settlement on an ended Contract.
- A Contract tab with the Contract's invoices and Debt.

Out: Deposit settlement and offset (`[Future P2]`, DEC-094), proof files for a payment (only a
reference in P1), invoice printing or sending, automatic invoice runs, reports (MG-07). The browser
never computes totals, outstanding, settlement status or Debt: it shows what the backend returns.

## 2. Who does what

| Rhythm                  | Job                                                                                | Who                     | Where                                   |
| ----------------------- | ---------------------------------------------------------------------------------- | ----------------------- | --------------------------------------- |
| Every month             | Make drafts for the running Contracts, check the warnings, add manual lines, issue | Owner, Manager          | Hóa đơn → **Lập hóa đơn tháng**         |
| Whenever money comes in | Record a payment and allocate it                                                   | Owner, Manager, Cashier | Invoice detail, Debt row, or Thanh toán |
| Weekly                  | See who owes what and what is overdue                                              | All three               | Công nợ                                 |
| When a Contract ends    | Make the settlement invoice, then issue it                                         | Owner, Manager          | Contract detail (ended)                 |
| Rarely                  | Correct an invoice or a payment                                                    | Owner                   | Invoice or Payment detail               |

## 3. Screens

New surfaces continue the inventory numbering (Billing ended at SF-38). Module path `/app/invoices`,
catalog id `invoice-payment-debt`, with three view tabs: **Hóa đơn**, **Thanh toán**, **Công nợ**.
Each view keeps its filters in its URL, as Contracts and Billing do.

| ID    | Screen                   | Content                                                                                                                                                                                      | Actions                                                                                                              |
| ----- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| SF-39 | Invoice list             | Filters `code`, `roomCode`, `recipient`, `month` (opens on this month), `status`, due range; columns code (or **Nháp**), Room, recipient, month or **Quyết toán**, total, outstanding, settlement status, due date | **Lập hóa đơn tháng** (`invoice.manage`)                                                                             |
| SF-40 | Invoice detail           | Header with status, settlement status, overdue and `adjusted`; total, paid, outstanding and due date first; recipient snapshot; one table of lines by kind followed by the adjustments, so it adds up to the total; prior Debt as information; payments that paid it (gap G1)     | Draft: **Sửa**, **Phát hành**, **Hủy nháp**. Issued: **Ghi nhận thanh toán**; Owner: **Điều chỉnh**, **Hủy hóa đơn** |
| SF-41 | Payment list             | Filters `code`, date range (opens on this month), `method`, `status`, **Chỉ còn tiền chưa phân bổ**; totals cards (count, total, cash, transfer)                                                                   | **Ghi nhận thanh toán**                                                                                              |
| SF-42 | Payment detail           | Amount, method, reference, status, allocated and unallocated; allocations with their reversals; refunds; replaced and replacing payment links                                                | **Phân bổ** when money is unallocated; Owner: **Hoàn phân bổ**, **Hủy thanh toán**, **Hoàn tiền**                    |
| SF-43 | Debt                     | Totals cards (invoices, outstanding, overdue); filters Room, recipient, overdue only, due range, outstanding range; one row per issued invoice with money owed                               | Row: open invoice, **Ghi nhận thanh toán**                                                                           |
| SF-44 | Contract **Hóa đơn** tab | The Contract's invoices and its Debt totals (AC-MG03-006)                                                                                                                                    | Ended Contract: **Lập hóa đơn quyết toán**                                                                           |

Dialogs:

- **Lập hóa đơn tháng.** Pick the month, then the active Contracts: all are ticked, up to 100. The
  result lists one row per Contract: draft made (link), or the backend's failure reason (already
  invoiced, price missing, nothing to invoice).
- **Sửa nháp.** A page form with a sticky footer, like the Contract terms edit. It holds due date,
  note and the manual lines (kind, description, amount, reason) in an editable list. Generated lines
  are read-only.
- **Phát hành.** Confirms the total and the due date. **Hủy nháp** and **Hủy hóa đơn** ask for a
  reason.
- **Ghi nhận thanh toán.** Amount, date (not in the future), method, reference (required for a
  transfer), note, and allocations to the Contract's issued invoices with money still owed. Opened
  from an invoice, it allocates to that invoice first. The unallocated remainder is shown live.
- **Phân bổ.** The same allocation editor, limited to the payment's unallocated amount.
- **Điều chỉnh.** A signed amount (increase or decrease), description and reason.
- **Hoàn phân bổ.** Reason only.
- **Hủy thanh toán.** Reason, and an optional replacement payment that reuses the record form.
- **Hoàn tiền.** Amount up to the unallocated amount, date, method, reference and reason.
- **Lập hóa đơn quyết toán.** States what happens: leftover drafts are cancelled, prepaid days after
  the end date are taken off, and excess allocations return as unallocated money. The result shows
  the counts and amounts, then a link to the draft or "nothing is owed".

## 4. Reuse before building

Every surface above is built from existing parts:

| Need                                   | Existing part                                                                                                                                                   |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page frame, title, actions, breadcrumb | `components/layouts` (`PageShell`, `PageContent`, `PageActions`, `PageActionBar`, `FormActionBar`)                                                              |
| Lists, filters, pagination, row links  | `components/data-display` (`DataTable`, `DataTablePagination`, `OperationalFilters`, `SearchField`, `TablePrimaryLink`, `TableDetailLink`, `TableActionButton`) |
| Statuses and totals                    | `StatusBadge`, `SummaryCard`, `ImpactNote`                                                                                                                      |
| Loading, empty, error, forbidden       | `components/states` (`QueryState`, `QueryList`, `StateSurface`)                                                                                                 |
| Dialogs and confirmations              | `FormDialog`, `FormDialogBody`, `FormDialogFooter`, `ConfirmationDialog`, `buttonIcons`, `Button action`                                                        |
| Money and date inputs                  | `MoneyInput` and the segmented date field                                                                                                                       |
| Money and date display                 | `formatRent` (renamed in 5.3), `formatDay`, `formatInstant`                                                                                                     |
| Writes                                 | `useWriteCommand`, `sendCreate`, `operation-feedback`, `unsaved-changes`, `form-changes`                                                                        |
| Routing                                | `appPagePaths`, `appHref`, `page-catalog`, `PropertyScopedLayout`, `CatalogGuard`                                                                               |
| Contract page slot                     | `ContractDetail` `related`, filled by the app route as for Billing                                                                                              |
| Tests                                  | `setupWorkflowTests`, a module harness, `describeOpenApiContract`, MSW handlers                                                                                 |

## 5. Shared code to extract first

This module would otherwise copy code that already exists in Billing or Contracts. The rule used
here: a part moves to shared code when this module would be its third copy or its second feature,
and the move changes no screen. Each move migrates its current callers in the same commit.

| #    | Repetition today                                                                                                                                                                                                                                                                                                                          | Shared part                                                                                                                                                                  | Callers after the move                 |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 5.1  | `billing-form.tsx` and `billing-fields.tsx` hold a generic dialog form: `useBillingForm` (schema, server field map, duplicate conflict), `BillingForm`, `BillingField`, `BillingControl`, `Labelled`, `WriteProblem` (with the unknown-outcome notice), `DialogButtons`. Nothing in them is about billing. This module has eleven dialogs | `components/ui/form/dialog-form.tsx`: `useDialogForm`, `DialogForm`, `DialogField`, `DialogControl`, `FieldFrame`, `WriteProblem`, `DialogButtons`. Strings move to `common` | Billing dialogs, every dialog here     |
| 5.2  | Reason-only dialogs: Billing's cancel version, plus cancel draft, cancel issued and reverse allocation here                                                                                                                                                                                                                               | `ReasonDialog` on 5.1: title, description, submit label, tone and `run(reason)`                                                                                              | Billing cancel version, the three here |
| 5.3  | `formatRent` formats every amount of money, not only rent. This module shows money in five tables                                                                                                                                                                                                                                         | Rename it `formatMoney`, with one `money` entry in each feature format hook                                                                                                  | Contracts, Billing, Rooms, here        |
| 5.4  | `MonthSelect`, `monthLabel` and `shiftMonth` live in `billing/lib`. Invoices filter and generate by month and come after Billing, but may not import its internals                                                                                                                                                                        | Move them to `lib/business-date.ts` (helpers) and `components/ui/form` (`MonthSelect`)                                                                                       | Billing, here                          |
| 5.5  | `BillingViewTabs` and `ContractsViewTabs` are the same navigating tab bar; this would be the third                                                                                                                                                                                                                                        | `components/layouts/module-view-tabs.tsx` taking `{ value, label, href }[]`                                                                                                  | Billing, Contracts, here               |
| 5.6  | `RecordPickerDialog` and `PickerField` are generic over the row type but live in Contracts. Recording a payment from the Payment list needs a Contract picker                                                                                                                                                                             | Move them to `components/data-display`                                                                                                                                       | Contracts, here                        |
| 5.7  | `blank`, `optional` and `text` are copied in the Billing, Contracts and Tenants schemas, each with its own control-character message; `monthSchema` sits in Billing. This module would be the fourth copy                                                                                                                                 | `blank`, `optional`, `requiredText`, `optionalText` and `monthSchema` in `lib/api-contracts.ts`, with the messages in `validation`                                           | Billing, Contracts, Tenants, here      |
| 5.8  | The Meter, Contract and Deposit lists each copy the same URL filter code: read the draft from the URL, write it back, reset the page. This module adds three lists                                                                                                                                                                        | `useUrlFilters` in `lib/use-url-filters.ts`; checking the draft and personal-data filters stay with the list                                                                 | Meters, Contracts, Deposits, here      |
| 5.9  | Billing and Contracts each define the same date, amount and money-input schemas, and the module adds amounts on every screen                                                                                                                                                                                                              | `dateOnlySchema`, `amountSchema`, `signedAmountSchema` and `moneyInput` in `lib/api-contracts.ts`, with the `validation:` amount messages                                    | Billing, Contracts, here               |
| 5.10 | Meter detail and Contract terms each define the same labelled value of a record; the invoice and payment details add two more                                                                                                                                                                                                             | `Fact` in `components/data-display`; the Audit detail keeps its own row layout                                                                                               | Meters, Contracts, here                |
| 5.11 | The Meter, Contract, Deposit and Invoice lists each build the same filter select with an "any" choice; Payments and Debt add more                                                                                                                                                                                                         | `FilterSelect` in `components/data-display`                                                                                                                                  | Meters, Contracts, Deposits, here      |

Kept local, because only this module uses them:

- `AllocationEditor`, used by record, allocate and void with replacement.
- `InvoiceLinesEditor`, the manual lines of a draft.
- `InvoiceStatusBadge` and `PaymentStatusBadge`, label mappers over `StatusBadge`.
- `use-invoice-format`.

New cross-feature surface: `invoices:contracts` → `contracts/contract-reads.ts`. It exposes
`searchContracts` for the active Contracts of the draft dialog and the Contract picker. No mutation
adapter is exported.

## 6. Data layer

- **Feature** `features/invoices/{api,components,hooks,lib}`, module name `invoices` in
  `QueryDescriptor`, `ContractModule` and `operationOwner`.
- **Routes:** in `lib/api-routes.ts`, under `properties/{id}/invoices`, `/payments` and `/debt`.
- **OpenAPI:** a new dated snapshot taken from the backend branch. `invoices-openapi.test.ts` lists
  every operation of the three paths.
- **Schemas:** strict Zod in `api/invoice-contracts.ts` and `api/payment-contracts.ts`; every amount
  is `lossless`; dates `YYYY-MM-DD` and months `YYYY-MM` stay strings; statuses are mapped to keys,
  never shown raw.
- **Creates** (drafts, settlement, payment) go through `sendCreate` with an idempotency key.
- **Command hook:** `hooks/use-invoice-command.ts` on `useWriteCommand`; creates run with
  `{ idempotent: true }`.

| Command                         | Refresh                                                             |
| ------------------------------- | ------------------------------------------------------------------- |
| drafts, settlement              | invoice list, Contract **Hóa đơn** tab, Debt                        |
| save draft, issue, cancel draft | invoice detail, invoice list, Debt                                  |
| adjust, cancel issued           | invoice detail, list, Debt, Contract tab                            |
| record, allocate                | payment list and totals, payment detail, every invoice detail, Debt |
| reverse, void, refund           | the same as record                                                  |

Settlement also refreshes the Billing settlement card, through the app-level policy, since both sit
on the Contract page.

## 7. Permissions and errors

| Capability                                                                         | Owner | Manager | Cashier |
| ---------------------------------------------------------------------------------- | ----- | ------- | ------- |
| `invoice.read`: invoices, Debt, Contract tab                                       | yes   | yes     | yes     |
| `invoice.manage`: drafts, edit, issue, cancel draft, settlement                    | yes   | yes     | no      |
| `payment.record`: payments list, record, allocate                                  | yes   | yes     | yes     |
| `invoice.correct`, `payment.correct`: adjust, cancel issued, reverse, void, refund | yes   | no      | no      |

The route requires `invoice.read`. The Payment view is offered with `payment.record`. Errors branch
on `ApiError` codes as in the Billing design (section 11). Specific to this module:

- **`lifecycle_conflict`** on issue, cancel or correction: show the server message and refresh.
- **Unknown outcome** on record payment, drafts or settlement: lock the dialog and resend with the
  same key.
- **`validation_failed`** for an allocation above what is owed: `Allocations` maps to the editor as
  a form-level message.

Money is never updated optimistically.

## 8. Backend gaps

| #   | Gap                                                                                    | Effect                                           | Proposed change                                                                                                       |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| G1  | The invoice detail has no allocations, and the payment search cannot filter by invoice | SF-40 cannot say which payments paid the invoice | Add `allocations` (`paymentId`, payment code, `amount`, `reversed`, date) to the invoice detail, as an additive field |

Fixed in the backend on 2026-12-07 (O4): the invoice detail returns `allocations`, each with `paymentId`, `paymentCode`, `amount`, `reversesAllocationId`, `reversed`, `reason` and `createdAt`, as the [invoice contract](../../../../BHMS_Backend/docs/integration/billing/invoice-contract.md) records.

## 9. Slices

Each slice is one commit on `feat/invoice-payment-debt`, with its own tests, in this order:

| Slice | Scope                                                                                                                                                  | Needs  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| F0    | Shared extractions 5.1 to 5.10 with Billing and Contracts migrated; no visible change                                                                  | —      |
| F1    | Module available: routes, snapshot and drift test, schemas, keys, command hook, namespace, mocks; invoice list; draft dialog with per-Contract results | F0     |
| F2    | Invoice detail; draft edit page; issue; cancel draft                                                                                                   | F1     |
| F3    | View tabs, which need a second view; record payment (from invoice, Debt and Payment list); payment list with totals; payment detail; allocate later    | F2, G1 |
| F4    | Debt view with totals; Contract **Hóa đơn** tab                                                                                                        | F3     |
| F5    | Owner corrections: adjust, cancel issued, reverse, void with replacement, refund                                                                       | F3     |
| F6    | Settlement action and result on an ended Contract                                                                                                      | F4     |
| F7    | Mock Playwright happy path with a 403 case; live run against the backend in `docs/evidence`                                                            | all    |

Tests per slice:

- Parsing tests beside the schemas.
- A command-hook test (blocked, stale, authority change, unknown outcome).
- A key test showing a Property switch cancels the module's queries.
- Page tests through `app/__tests__/invoice-harness.tsx`.
- F0 re-runs the Billing and Contracts page tests that use the moved parts.

## 10. Owner decisions

The owner approved these defaults on 2026-12-07.

| #   | Question                                                                    | Decision                                                                                      |
| --- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| O1  | Draft edit as a page with a sticky footer, or a drawer?                     | Page, like the Contract terms edit; a draft has many lines                                    |
| O2  | Draft dialog: tick every active Contract by default?                        | Yes, with select all and clear                                                                |
| O3  | Where may a payment be recorded?                                            | Invoice detail, Debt row and Payment list; the first two fill the Contract and the allocation |
| O4  | Fix G1 in the backend before F3?                                            | Yes                                                                                           |
| O5  | Extract the shared parts (section 5) in their own commit before the module? | Yes, slice F0                                                                                 |
