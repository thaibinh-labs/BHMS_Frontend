# Dialog consistency: plan

| Metadata      | Value                                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Type          | plan                                                                                                                                                                           |
| Status        | direction approved by the owner 2026-12-08: one consistent dialog design that stays easy to change, guided by recipes and a few checks rather than a rigid rule set |
| Owner         | Binh Vo                                                                                                                                                                        |
| Authority     | [Page-pattern handbook](../../ui/page-pattern-handbook.md), [operational UI contracts](../../ui/operational-ui-contracts.md) (Dialog sizes), [DESIGN.md](../../DESIGN.md), [forms](../../architecture/forms.md) |
| Last reviewed | 2026-12-08 (built on `feat/dialog-consistency`; see the [verification](../../evidence/dialog-consistency-verification.md))                                                                                                                                                     |

The Invoice and Payment dialogs repeat three faults the older dialogs already show in places:

- A dismiss button and a business action share a verb, such as **Hủy** next to **Hủy nháp**.
- Dialogs that show a lot of information stay in one column.
- Bodies use hand-picked spacing that is not part of the design system.

The rules that should prevent these faults exist, but only as prose in three documents, and no shared
part applies them. This plan moves the stable decisions into the shared dialog parts. It writes the
rest down as recipes, and adds only the checks that catch real faults without blocking reasonable
exceptions.

## 1. Findings

### 1.1 Inventory

There are 36 files that open a dialog (`FormDialog`, `ReasonDialog`, `ConfirmationDialog` or
`RecordPickerDialog`). Counted on 2026-12-08:

| Finding                                                       | Files | Examples                                                                     |
| ------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------- |
| Size `lg`/`xl` but only one column                            | 10    | `record-payment-dialog`, `allocate-dialog`, `drafts-dialog`, `meter-create-dialog`, `service-version-dialog` |
| Two columns through `FormDialogColumns`                       | 2     | `contract-activation`, `contract-ending`                                    |
| Two columns built by hand                                     | 1     | `figures-dialog` (its own grid and side panel)                              |
| Spacing outside the tokens, 12px or more (`gap-3`, `gap-4`, `space-y-4`, `pb-4`, `px-4`, `max-h-*`) | 9 | `drafts-dialog`, `participant-dialogs`, `contract-files`, `user-access-panel`, `own-password-dialog` |
| Small spacing inside one group (`gap-1`, `gap-2`, `space-y-1`, `space-y-2`) | most | label and hint, icon and text, a checkbox and its label: these are correct |
| Dismiss button shares its verb with the action                | 5     | Hủy nháp, Hủy hóa đơn, Hủy thanh toán, Hủy giá, and any dialog that cancels a Contract |

### 1.2 Why the faults come back

1. **A rule creates the clash.** The handbook says "Hủy alone dismisses a dialog; cancelling a
   business object names it". In Vietnamese, *Hủy* means both *dismiss* and *cancel/void*, so every
   cancel dialog ends with two Hủy buttons.
2. **Size and layout are separate decisions.** `size="lg"` promises "a form with its consequences
   beside it", but nothing connects the size to `FormDialogColumns`. Each author picks the width and
   then stacks the content in one column.
3. **The side panel has no shared part.** `ImpactNote` (`rounded-card border bg-muted/40 p-3`) and
   the charge panel in `figures-dialog` (`rounded-t-card border-x bg-muted/40 px-4`) draw the same
   panel twice, with different padding.
4. **Spacing levels are not named.** `--space-form` (16px), `--space-toolbar` (12px) and
   `--space-section` (24px) exist, but no document says which one applies between what. Authors
   therefore fall back to numeric classes.
5. **No check runs.** Reviewing against three prose documents is unreliable.

### 1.3 What other design systems do

| Concern                  | Common practice (Material, Atlassian, Apple HIG, Polaris, Carbon, Ant Design, Stripe, Xero) | Taken here                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Button labels            | The confirm button is a specific verb. The dismiss button never repeats that verb; when the action is itself a cancel, dismiss reads "Keep …" or "Go back". | Dismiss reads **Đóng** by default, and a dialog may override it |
| Complex input            | Short tasks in a modal. Long or multi-step work in a page, drawer or tearsheet.              | A threshold for moving out of a dialog (section 2.5)         |
| Money being entered      | Form on the left, live preview and total on the right (invoice editors)                      | The input + estimate recipe                                  |
| Choosing a month         | A month grid with year navigation, or a ‹ month › stepper                                    | `MonthStepper` for a single month; `MonthSelect` stays for filters |
| Bulk action              | Select all, search, an "X of Y chosen" counter, then a partial-success summary               | The bulk recipe                                              |
| Preconditions            | Say before submitting why the result will be partial or blocked                              | A notice in the dialog                                       |

## 2. Design

The principle: **shared parts own what must look the same; recipes describe what varies; checks
catch only real faults.** Every shared part keeps an escape: a prop or a class that a reviewer can
see.

### 2.1 Button labels

- `DialogButtons` renders **Đóng** (`common:close`) by default, so a dismiss button can never clash
  with a business verb.
- `DialogButtons` accepts an optional `dismissLabel` for the rare case where another word is
  clearer, such as **Quay lại** in a two-step dialog.
- `ConfirmationDialog` uses the same default.
- The handbook vocabulary changes to: "**Đóng** dismisses a dialog. **Hủy** always names what it
  cancels."
- A business action keeps naming its object in the footer whenever the verb could be read as
  dismissing: **Hủy nháp**, not **Hủy**. Other footer buttons keep the short form (**Lưu**, **Tạo**).

### 2.2 Layout recipes

The size table stays: `size` still means a width, so no existing call has to change. What is added is
the matching structure, as parts the author composes.

| Recipe             | Size        | Structure                                                                                      | Use when                                                             |
| ------------------ | ----------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Confirm            | `sm`        | One sentence, optional reason field                                                            | Issue, publish, any reason step (`ReasonDialog`)                     |
| Form               | `md`        | One column of fields; `FormDialogBody` only                                                    | 1–4 fields and nothing that reacts to them                           |
| Input + aside      | `lg`        | `FormDialogColumns`: inputs left, `DialogAside` right                                          | The input causes something the user should see: consequences, an estimate, a running total |
| Picker             | `xl`        | A searchable table, optionally with an aside                                                   | Choosing records from a list                                         |
| Input + table      | `xl`        | `FormDialogColumns`: a short form left, a table right                                          | Bulk work: choose a month or a payment, then many rows              |

Two columns are justified by **what reacts to the input**, not by a count of fields. Below the `lg`
breakpoint every recipe stacks into one column, with the aside after the inputs.

### 2.3 New and changed shared parts

Each part is promoted only once it has two real consumers. Until then it stays feature-local.

| Part                                   | Where                                                    | Consumers now                                                              | Contents                                                                                                    |
| -------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `DialogAside`                          | `components/ui/dialog/form-dialog.tsx`                   | `ImpactNote`, the charge panel in `figures-dialog`, the drafts summary, the payment allocation total | The muted side panel, with a title, an optional status badge and body slots. `ImpactNote` renders inside it. |
| `DialogButtons` `dismissLabel`         | `components/ui/form/dialog-form.tsx`                     | every form dialog                                                          | Default `common:close`                                                                                      |
| `MonthStepper`                         | `components/ui/form/dialog-form.tsx`                     | invoice drafts, billing period create                                      | ‹ month › with optional `min` and `max`, keyboard arrows, and a label read out to screen readers; `MonthSelect` keeps serving filters |
| Bulk selection (`useSelection` + table header checkbox) | feature-local in `invoices` first           | invoice drafts                                                             | Select all, an "X/Y" counter, search once there are more than 10 rows. Promoted when a second bulk dialog needs it. |
| Bulk result                            | feature-local in `invoices` first                        | invoice drafts                                                             | A table with a status badge for each row, headed "X made · Y failed"                                       |
| Live estimate                          | inside `figures-dialog` first                            | meter readings                                                             | Typed quantity × the saved unit price, marked "Theo số vừa nhập"; the saved figure from the server stays the only authority |

### 2.4 Spacing levels

These levels are written in `DESIGN.md` and applied by the shared parts:

| Level                 | Token                         | Between                                                              |
| --------------------- | ----------------------------- | -------------------------------------------------------------------- |
| Dialog frame          | `card` padding, `form` gaps   | Header, body and footer. Owned by `FormDialog*`; a feature never sets it. |
| Blocks                | `form` (16px)                 | Fields, alerts and tables in a column; the two columns (`card`)      |
| Sections in an aside  | `toolbar` (12px)              | The parts of `DialogAside`                                           |
| Inside a group        | `gap-1`, `gap-2` (4/8px)      | A label and its hint, an icon and its text, a checkbox and its label |

Lists inside a dialog use `Table` or `divide-y` with `py-table-cell-y`. A dialog never adds its own
`max-h-*`: the body already scrolls, and a second scroll area traps the wheel.

### 2.5 When a dialog is the wrong surface

Move the work to a page or a full-height panel when any of these holds:

- The task needs more than one screen of input even in two columns.
- The task has independent steps the user may leave and resume.
- The task opens a second dialog that itself has a form.

Invoice draft editing already follows this. Nothing in the current inventory crosses the threshold.

### 2.6 Checks

Only faults that are cheap to detect and always wrong get an automatic check:

| Check                                                                                         | How                                                                                                        | Escape                                                       |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| No two footer buttons start with the same word                                                | `expectDistinctActions(dialog)` in `src/testing`, called in each dialog's existing test                    | None needed                                                  |
| No `max-w-*`, `max-h-*` or spacing of 12px or more as a numeric class in `features/**/*dialog*.tsx` | One Vitest file that reads the sources, next to the existing boundary checks                         | A `// dialog-layout: <reason>` comment on the line, listed in the test output |

Everything else is review, guided by a short dialog checklist in
[ui-change-template](../../ui/ui-change-template.md):

- Which recipe does the dialog use?
- What reacts to the input?
- Which preconditions must the dialog state?
- What does the dismiss button read?

Storybook gets one story for each recipe, so a new dialog starts by copying the nearest one.

## 3. Applying it to the reported dialogs

| Dialog                                    | Recipe          | Change                                                                                                                                                                                                       |
| ----------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lập hóa đơn tháng (`drafts-dialog`)       | Input + table   | Left: `MonthStepper`, then an aside with "Đã chọn X/Y hợp đồng" and a precondition notice when the previous month's billing period is not finalized ("arrears services will be missing"). Right: the Contracts table (Mã HĐ, Phòng, Người đứng tên) with select all; `max-h-80` is removed. The result screen uses the bulk-result table. |
| Hủy nháp and every cancel dialog          | Confirm         | Dismiss reads **Đóng**; nothing changes in the feature code                                                                                                                                                  |
| Room figures (`figures-dialog`)           | Input + aside   | The charge panel keeps its split header grid, so both columns' headers stay level, and uses the aside tokens. Metered and quantity lines are recomputed from typed values, the total follows them, and changed lines are marked. "Chưa cập nhật" changes to "Theo số vừa nhập". A room without saved charges shows the used quantities only, because the unit price comes from saved charge lines. |
| Ghi nhận thanh toán                       | Input + aside   | `xl`. Left: Contract, payment fields, note. Right: the allocation table, and an aside with allocated / unallocated.                                                                                           |
| Phân bổ thanh toán                        | Input + aside   | Left: Contract, the unallocated amount. Right: the allocation table.                                                                                                                                         |
| Hủy thanh toán                            | Input + aside   | Left: reason and the replacement choice. Right: an `ImpactNote` listing the allocations that will be reversed.                                                                                               |
| Quyết toán                                | Input + aside   | The facts and the list of included items move into a `DialogAside`, so `space-y-1` and the bullet list go                                                                                                    |
| Phát hành, Điều chỉnh, reason steps       | Confirm / Form  | Spacing only                                                                                                                                                                                                 |

Older dialogs move to the recipes when a change touches them; this plan does not rewrite them in one
pass. The exception is the 9 files with out-of-scale spacing, which the source check lists. They are
fixed in the stage that adds the check, so the check starts green.

## 4. Stages

Each stage is one commit on one branch and passes tier 2.

1. **Rules.** Update the handbook vocabulary, the dialog section of `operational-ui-contracts.md`
   (recipes, aside, surface threshold), the spacing levels in `DESIGN.md`, the dialog checklist in
   `ui-change-template.md`, and the `DialogButtons` entry in `forms.md`.
2. **Dismiss label.** Change the `DialogButtons` and `ConfirmationDialog` defaults to **Đóng**, add
   `dismissLabel`, and update the tests that look for a **Hủy** button. Add
   `expectDistinctActions` and call it in the cancel dialog tests.
3. **Aside and spacing.**
   - Add `DialogAside` and render `ImpactNote` through it.
   - Add the source check and fix the 9 listed files.
   - Add the recipe stories.
4. **Month stepper.** Add `MonthStepper` and its test, and use it in invoice drafts and billing
   period create.
5. **Invoice dialogs.** Apply section 3 to drafts, record payment, allocate, void and settlement,
   including bulk selection, the bulk result and the precondition notice.
6. **Figures estimate.** Add the live estimate in `figures-dialog` with a test that typing a reading
   updates the line and the total.
7. **Verification.** Run the full suite and the invoice and billing e2e specs, and take screenshots
   of each recipe at desktop width and below `lg`.

## 5. Open decisions

| Decision                                                   | Default if not answered                                                                              |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Latest month the drafts stepper allows                     | The current business month + 1, since an opening invoice can bill the coming month ahead            |
| Source of the precondition notice in drafts                | The billing period list the Billing feature already reads, imported through its public API; `check-boundaries` must pass |
| Whether `RecordPickerDialog` adopts the bulk selection     | No, until a multi-pick is needed                                                                     |
