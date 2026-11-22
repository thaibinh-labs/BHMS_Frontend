# Stage 4 UI design: Contract and Deposit

| Metadata | Value |
| --- | --- |
| Type | design |
| Status | draft |
| Owner | Binh Vo |
| Authority | [Page-pattern handbook](page-pattern-handbook.md), [DESIGN.md](../DESIGN.md), [Operational UI contracts](operational-ui-contracts.md); backend [Contract API contract](../../../BHMS_Backend/docs/integration/contracts/contract-contract.md) and [Tenant API contract](../../../BHMS_Backend/docs/integration/tenants/tenant-contract.md); MG-03, MG-02 and DEC-086 in BHMS_Specifications |
| Last reviewed | 2026-11-22 (checked against the implemented backend contracts and the MG-03 specification; no code written, nothing verified in a browser) |

This document turns the Stage 4 business workflow and the backend contract into screens. It follows the
[UI change template](ui-change-template.md) for each new surface. It does not create routes, strings or
tokens by itself: each frontend slice adds them with its own evidence.

## 1. Scope

In: the Contract list, create form and detail with participants, deposit, files, activation, move-in,
cancel and closure; the Property deposit list for the Cashier; the Contract roles, stays and status
actions on the Tenant; the occupant count and Contract history on the Room.

Out: ServicePolicyReference (Stage 5), the Debt shown on closure (Stage 6), renewal, transfer and
checkout (Future P2), moving in only some Occupants, any refund or deduction of a deposit.

## 2. Workflows and the screens that carry them

| # | Workflow | Who | Screen | Backend calls |
| --- | --- | --- | --- | --- |
| W1 | Start a draft | Owner, Manager | Create form | `POST /contracts` (Idempotency-Key) |
| W2 | Edit terms of a draft | Owner, Manager | Detail, Terms section | `PUT /contracts/{id}` |
| W3 | Plan members and Occupants | Owner, Manager | Detail, Participants section | `PUT .../participants` |
| W4 | Record the deposit | Owner, Manager, Cashier | Detail, Deposit panel | `POST .../deposits` (Idempotency-Key) |
| W5 | Void a wrong deposit | Owner, Manager, Cashier | Deposit panel, void dialog | `POST .../deposits/{id}/void` |
| W6 | Submit for signature, or take it back | Owner, Manager | Detail header actions | `POST .../submit`, `.../revise` |
| W7 | Sign and activate | Owner, Manager | Activation dialog | `POST .../activate` |
| W8 | Confirm the move-in later | Owner, Manager | Move-in dialog | `POST .../move-in` |
| W9 | Cancel before activation | Owner, Manager | Cancel dialog | `POST .../cancel` |
| W10 | Close an active Contract | Owner, Manager | Closure dialog | `POST .../close` |
| W11 | Keep scans of the paper | Owner, Manager (write), all readers (read) | Files panel | `POST/GET/DELETE .../attachments` |
| W12 | Reconcile deposits | Cashier, Owner, Manager | Deposits tab of the module | `POST /deposits/search` |
| W13 | Retire a Tenant | Owner, Manager | Tenant detail | `POST .../deactivate`, `.../reactivate` |
| W14 | Read a Tenant's Contracts and stays | all with `tenant.read` and `contract.read` | Tenant detail sections | `GET .../contract-roles`, `.../occupancies` |
| W15 | See who lives in a Room | all with `property.read`; the Contract history also needs `contract.read` | Room detail | Room read, `POST /contracts/search {roomId}` |

The normal path is W1, W3, W4, W6, W7, then W8 if nobody arrived yet, then W10 at the end. W9 is the way
out before W7. W5 is the way out of a mistaken W4.

## 3. Navigation

- The route catalog entry `contract-deposit` moves from `unavailable` to available, with
  `requiredCapabilities: ['contract.read']`. The sidebar label is **Hợp đồng và tiền cọc**.
- The module needs a selected Property, like Tenants. Without one, the page shows the shared "select a
  Property" state.
- Destinations (new, to add to the [surface inventory](page-surface-inventory.md)):

| ID | Path | Surface | Pattern / shell / width |
| --- | --- | --- | --- |
| SF-30 | `/app/contracts?propertyId=P` | Contract list (tab **Hợp đồng**) and deposit list (tab **Tiền cọc**) | list / app / fluid |
| SF-31 | `/app/contracts/new?propertyId=P` | Create draft | form / app / narrow |
| SF-32 | `/app/contracts/:contractId?propertyId=P&tab=` | Contract detail | detail / app / wide |

Tabs inside the detail are URL tabs: `tong-quan` (default), `dieu-khoan`, `nguoi-tham-gia`,
`tien-coc`, `tep`. The tab is a view choice, not a permission.

## 4. Contract list (SF-30, tab Hợp đồng)

**Columns:** code, room, holder, start date, planned end, rent (VND), status. A row opens the detail.
The holder column shows the name for a user with `contract.manage` and only the phone otherwise
(`holderName` is null for a Cashier). Newest code first, as the API orders it.

**Filters:** code (contains), room, status (five values), start date range, and holder name. Code, room,
status and dates live in the URL. **The holder name stays out of the URL**, like Tenant search criteria,
and the control is hidden without `contract.manage`, because the API answers `403` for a Cashier.

**Primary action:** **Tạo hợp đồng** (needs `contract.manage`), opening SF-31.

**States:** loading skeleton; empty ("Chưa có hợp đồng" with the create action); filtered-empty with a
clear-filters action; recoverable error with retry; forbidden by the route guard.

## 5. Create draft (SF-31)

A narrow form with one action bar (short form, inline actions).

| Field | Control | Rule shown to the user |
| --- | --- | --- |
| Phòng | Combobox of Rooms of the Property that are not inactive (the Room list filters one status at a time, so the picker filters `inactive` out on the client) | Hint: "Hợp đồng nháp không giữ phòng". A Room already held shows its status as a badge but stays selectable, because several drafts may name one Room |
| Ngày bắt đầu | Date | Required; any date |
| Ngày kết thúc dự kiến | Date | Optional; not before the start |
| Người đứng tên chính | Tenant combobox that searches the Property's Tenants as the user types (`POST .../tenants/search`, page size at most 100; the list is never loaded whole) | Inactive Tenants are disabled with the reason. The search returns a phone but no email, so a missing phone is not treated as ineligible on the client: the backend answers `400` on `PrimaryContractHolderTenantId` when the Tenant has neither a phone nor an email. Footer link **Tenant chưa có trong danh sách?** (see 6.5) |
| Tiền thuê (VND) | Money input | Prefilled from the Room price, editable; note "Giá được lưu riêng trong hợp đồng, đổi giá phòng sau này không ảnh hưởng" |
| Ngày chốt, Cách tính tiền, Tiền cọc, Điều khoản, Ghi chú | Optional, collapsed under **Thêm điều khoản** | Required later at submit |

**Submit.** One `Idempotency-Key` per form instance, reused on a retry. An unknown outcome (network cut
after send) locks the form and offers "Kiểm tra lại", as TenantCreate does. On `201` go to the detail on
the **Người tham gia** tab. Server field errors map to fields: `PrimaryContractHolderTenantId`,
`RoomId`, `PlannedEndDate`, `BillingDay`, `ChargeStartBasis`, money fields. `409 lifecycle_conflict`
(Room inactive) shows a banner on the Room field. `409 concurrency_conflict` on create means another
create for this Property won the counter: show "Hệ thống đang bận, thử lại" and allow a retry that
**reuses the same key**.

## 6. Contract detail (SF-32)

### 6.1 Header

Code as the heading, a status chip, the Room, the holder (name and phone, or phone only), and the dates.
Status chips use semantic tokens and always carry the label:

| Status | Label | Token |
| --- | --- | --- |
| `draft` | Nháp | neutral (`bg-muted`) |
| `pending_signature` | Chờ ký | information |
| `active` | Đang hiệu lực | success |
| `ended` | Đã kết thúc | neutral, strong |
| `cancelled` | Đã hủy | destructive surface |

The header also shows a one-line **Room status** while the Contract is active and the Room is
`pending_move_in`: "Đang chờ dọn vào". A `draft` or `pending_signature` Contract shows "Hợp đồng chưa
giữ phòng. Phòng có thể được hợp đồng khác kích hoạt trước" in the header, because activation can lose
the Room.

### 6.2 What each status allows

The detail never invents a rule: every row below is a backend answer shown early.

| Status | Edit terms | Edit participants | Deposit | Files | Header actions |
| --- | --- | --- | --- | --- | --- |
| `draft` | yes, except fields locked by a deposit | yes, unless a deposit stands | record, void | add, remove | **Gửi ký** (needs complete terms), **Hủy hợp đồng** |
| `pending_signature` | no | no | record, void | add, remove | **Ký và kích hoạt**, **Quay lại bản nháp**, **Hủy hợp đồng** |
| `active` | no | no | held, read-only | add, remove | **Xác nhận dọn vào** (if the stays are planned), **Kết thúc hợp đồng** |
| `ended` | no | no | held, read-only | read-only | none |
| `cancelled` | no | no | voided history | read-only | none |

Action visibility = status and capability (`contract.manage`, `deposit.record`). The backend decides;
a hidden action is a convenience, and every command still handles `403` and `409`.

### 6.3 Tổng quan tab

Description lists of the read-first facts: dates, rent, agreed deposit, signed date and time once
active, move-in date (`movedInOn`), the end date and closure reason once ended, the cancel reason once
cancelled. A **Chờ ký** Contract shows the activation checklist (6.8) here.

### 6.4 Điều khoản tab

Terms as a read-only description list, with **Sửa điều khoản** opening an edit form while the Contract
is a draft. The form is a full replace: it sends every field and the `version`. A field locked by a
deposit (`RoomId`, `RentAmount`, `AgreedDepositAmount`) is rendered disabled with the text "Đã thu tiền
cọc. Hủy khoản cọc để sửa" and a link to the deposit tab. `termsLocked` from the detail drives this.
`missingTerms` renders as a checklist above the **Gửi ký** action: "Còn thiếu: ngày chốt, cách tính
tiền, tiền cọc thỏa thuận". Zero is a valid deposit, so an empty and a zero field look different.

### 6.5 Người tham gia tab

Two lists on one screen, because a member is not necessarily an Occupant:

- **Thành viên hợp đồng:** the primary holder (one, with a "Đứng tên chính" indicator; the control to
  change it moves the indicator rather than adding a second) and co-tenants.
- **Người ở dự kiến:** the planned Occupants, each with an optional start date (default: the Contract
  start). A counter shows `occupantCount / roomCapacity` and turns to an error state beyond it.

A person can be added from the Property's Tenants (a combobox that searches as the user types, with
inactive Tenants disabled) and appears once per list.

**A person who is not in the list.** The editor cannot create or link a Tenant. The combobox footer
offers **Tạo Tenant mới** (needs `tenant.manage`; opens the Tenant create form of this Property, then
returns here with the draft kept) and, for a Tenant that exists only at another Property, the text "Chỉ
Owner liên kết được Tenant vào Property này" (only the Owner links; the footer has no link action for
other roles).

The editor is a draft that saves as one full replace with the `version`; leaving with unsaved changes
asks for confirmation. Errors map as follows:

| API answer | UI |
| --- | --- |
| `400` on `PrimaryContractHolderTenantId`, `CoTenantIds` or `Occupants` (eligibility) | Marks the list and shows "Mỗi người tham gia phải là Tenant đang hoạt động và đã liên kết với Property này"; the answer does not say which person, so the editor re-validates against its own Tenant list and highlights inactive or unlinked rows |
| `400` on `Occupants` (capacity) | Counter error, save blocked client-side first |
| `409 lifecycle_conflict` with a Contract code | "Người này đang ở trong HD-…" with a link to that Contract; the code is absent when the other Contract is in another Property, so the message stands alone |
| `400` on `Participants` | Locked by a deposit; link to the deposit tab |
| `409 concurrency_conflict` | Reload prompt that keeps the draft |

After activation or cancellation the tab is read-only. **A cancelled or ended Contract still shows the
participants' names**, without a link into the Tenant profile, because the link may have ended.

### 6.6 Tiền cọc tab

States: **chưa thu** (agreed deposit above zero, none recorded), **không có tiền cọc** (agreed zero),
**đã thu** (collected), **đang giữ** (held), and a history list that includes voided records with their
reason, date and amount.

**Ghi nhận tiền cọc** (Cashier included) opens a dialog:

| Field | Behaviour |
| --- | --- |
| Số tiền | Prefilled with the agreed deposit and read-only, because the API requires the exact amount; the dialog says so |
| Ngày thu | Date, default today, not after today |
| Hình thức | Tiền mặt / Chuyển khoản |
| Mã giao dịch | Required for a bank transfer; optional receipt number for cash |

Idempotency-Key per dialog instance. `409 duplicate_resource` means a deposit already stands (refresh
the panel). `409 lifecycle_conflict` means the Contract moved on or no deposit is agreed.

A standing deposit shows a persistent banner: "Đã thu tiền cọc: tiền thuê, tiền cọc, phòng và người
tham gia đang bị khóa" with **Hủy khoản cọc** (draft or pending only). The void dialog needs a reason
(one line, up to 500 characters) and states the consequence. After activation the deposit is `held`
and the panel shows no void action and no refund action; the text "Tiền cọc được giữ, chưa hoàn hoặc
trừ" explains why.

### 6.7 Tệp tab

Up to five files of 10 MB, image or PDF. The panel shows `n/5`, an add control (drag and drop or
choose), and a list of type, size and upload time (the API keeps no file name, so rows read
"Tệp 1 (PDF, 2,4 MB)"). The client checks size and type before upload and still handles `400`, and
`409` for the sixth file. Download is an authenticated request saved as a file, never a public URL;
images preview inline, PDF and HEIC or TIFF download only (see open question O3). Remove asks for
confirmation. Ended and cancelled Contracts show the list read-only. A Cashier sees the list and
downloads, without add or remove.

### 6.8 Activation (Ký và kích hoạt)

The pending detail shows a checklist from `activationBlockers`, one row per code, each with a link to
where it is fixed. The same codes are the answer if the action is tried anyway.

| Code | Text | Fix |
| --- | --- | --- |
| `deposit_required` | Chưa thu đủ tiền cọc thỏa thuận | Tiền cọc tab |
| `no_occupants` | Chưa có người ở dự kiến | Người tham gia tab (after **Quay lại bản nháp**) |
| `participant_not_eligible` | Có người không còn hợp lệ | Người tham gia tab |
| `capacity_exceeded` | Số người ở vượt sức chứa phòng | Người tham gia tab |
| `stay_overlap` | Có người đang ở nơi khác trong cùng thời gian | Người tham gia tab |
| `room_not_available` | Phòng đã có hợp đồng khác giữ hoặc đã ngừng hoạt động | none; offer **Hủy hợp đồng** |

Fixing a participant problem needs the draft state, so those rows offer **Quay lại bản nháp** first.
**Ký và kích hoạt** is enabled only when the list is empty, but it is never the only guard.

The dialog collects the **Ngày ký** (default today; not after today, not before the start date) and a
choice **Người ở đã dọn vào chưa?**: **Chưa** (Room becomes "đang chờ dọn vào") or **Rồi** with a
**Ngày dọn vào** (default today; same bounds). A summary lists the effects before confirming: Contract
active, deposit held, Room status, and that everyone moves in together. Results:

| Answer | UI |
| --- | --- |
| `200` | Close the dialog, refresh the detail, the Room, the deposit list and the Tenant sections, announce the new Room status |
| `409 lifecycle_conflict` | "Phòng vừa được hợp đồng khác giữ" (or the specific blocker), refresh the detail |
| `409 concurrency_conflict` | Two activations raced or the Contract changed: reload, then let the user retry |
| `400` on `SignedOn` or `MoveInDate` | Field errors |

### 6.9 Xác nhận dọn vào

For an active Contract with planned stays: one date (default today; not after today, not before the
start). Text: "Tất cả người ở dự kiến sẽ dọn vào cùng ngày. Người chưa đến cần được gỡ khỏi kế hoạch
trước khi kích hoạt." Success refreshes the detail and the Room.

### 6.10 Hủy hợp đồng

Reason (required). The dialog states that the Room is not changed and the planned stays are cancelled.
If a deposit stands it does not open a form: it shows "Cần hủy khoản cọc trước" with a link, matching
the backend's `409`. An active Contract never offers cancel; the dialog is not reachable.

### 6.11 Kết thúc hợp đồng

For an active Contract only. Fields: **Ngày kết thúc thực tế** (the first day the Occupants are no
longer there; not after today, not before the start or the move-in; the move-in day itself is valid),
**Phòng sau khi kết thúc** (radio: **Trống** or **Ngừng cho thuê**; the second is disabled with a
reason when nobody moved in, because the Room is then waiting), **Lý do** (required).

The dialog shows what stays: the **held deposit amount** and "Tiền cọc vẫn được giữ, không tự hoàn hoặc
trừ". A line for outstanding Debt reads "Chưa có dữ liệu công nợ ở bản này" until Stage 6 supplies it;
closure never waits on it. For a Contract nobody moved into the dialog says that no stay will be
recorded. There is no refund or deduction control anywhere in this dialog.

## 7. Deposit list (SF-30, tab Tiền cọc)

For reconciliation. Columns: collection date, contract code (link), room, amount, method, reference,
status, voided reason. Filters: status, method, date range, room, contract (URL-owned). Voided and held
records are visible and marked. It is read-only; the actions live on the Contract. A Cashier lands here
by default when the user has `deposit.record` and not `contract.manage`.

## 8. Tenant and Room

**Tenant detail (SF-29).** Two new sections load independently of the profile: **Vai trò hợp đồng**
(from `contract-roles`) and **Lịch sử ở** (from `occupancies`). A failure in one shows its own retry and
never blanks the profile. Both need `tenant.read` and `contract.read`; without the second capability
the sections are not rendered. Codes link to the Contract.

**Status actions.** **Ngừng hoạt động** and **Kích hoạt lại** (needs `tenant.manage`; only the Owner on a
shared Tenant) open a reason dialog. `409 lifecycle_conflict` on deactivate reads "Tenant đang là thành
viên của hợp đồng đang hiệu lực hoặc đang ở trong một phòng" with a link to the Tenant's roles section.
A repeat is a success that changes nothing. An inactive Tenant shows a status chip and is not offered
in participant pickers.

**Edit form.** A `400` on `Phone` from the contact guard is shown on the phone field: "Người đứng tên
chính của hợp đồng cần có số điện thoại hoặc email".

**Link removal.** The existing "end link" error for a participant in an unfinished or running Contract
(`409 lifecycle_conflict`) explains that the Tenant is still in a Contract at this Property.

**Room detail.** `currentOccupantCount` is always a number now; remove the "chưa có dữ liệu" fallback.
Add a **Hợp đồng** section with the Contract history of the Room (`POST /contracts/search {roomId}`),
newest first. The search needs `contract.read`, so the section is not rendered without it, as on the
Tenant detail. Room status labels gain the two orchestrated states already in the API.

## 9. Permissions

| Capability | Owner | Manager | Cashier |
| --- | --- | --- | --- |
| `contract.read` (list, detail, deposits, files, blockers) | yes | yes | yes |
| `contract.manage` (create, edit, participants, submit, revise, activate, move-in, cancel, close, files write, holder-name filter, `members` and `occupants`) | yes | yes | no |
| `deposit.record` (record, void) | yes | yes | yes |
| `tenant.manage` (deactivate, reactivate) | yes | yes | no |

A Cashier sees the terms, the deposit, the files list and the primary holder's phone, and no participant
names. `members` and `occupants` are absent from the response, so the participants tab is not offered.
UI checks are for experience only; each command re-checks authority before the write.

## 10. Error and state mapping

Branch on `ApiError` codes, never on message text.

| Code | Where it appears | Handling |
| --- | --- | --- |
| `validation_failed` | any form | Map `errors` keys to fields; unknown keys become a form-level message |
| `forbidden` | any command | Disable the action, explain the missing capability, refresh the session capabilities |
| `resource_not_found` | detail and sub-resources | Contract not found page; for a file or deposit, refresh the panel |
| `concurrency_conflict` | any versioned command | "Dữ liệu vừa thay đổi" with **Tải lại**; keep the user's draft when it is a form |
| `lifecycle_conflict` | commands | Show the specific message from the response; refresh the detail so statuses and actions update |
| `duplicate_resource` | record deposit | A deposit already stands: refresh the panel |
| Network failure after send on a create | create, record deposit | Unknown outcome: lock, then replay with the **same key** |

Every command that changes status refreshes the Contract detail and the affected neighbours (section 11).
No optimistic update of money or status: the screen waits for the response.

## 11. Data layer

**Feature:** `features/contracts/{api,components,hooks,lib}`, routes in `lib/api-routes.ts`, keys in
`features/contracts/api/contracts-keys.ts` with `module: 'contracts'`. Cross-feature reads (Tenant
picker, Room picker) use the allowlisted surfaces; a new surface needs `check-boundaries` coverage.

**Queries:** `contracts.list`, `contracts.detail`, `contracts.deposits`, and in Tenants
`tenants.contractRoles`, `tenants.occupancies`. Descriptor fields identify the resource and parent ids;
refresh by `queryDescriptor`, never by tuple offset.

**Invalidation after a command:**

| Command | Refresh |
| --- | --- |
| create, update, participants, submit, revise, files | contract detail and list |
| record or void deposit | contract detail, deposit list |
| activate, move-in | contract detail and list, deposit list, Room detail and list, Tenant roles and stays |
| cancel | contract detail and list, Tenant roles and stays |
| close | contract detail and list, deposit list, Room detail and list, Tenant roles and stays |
| deactivate, reactivate | Tenant detail and list |

**Schemas.** Zod, strict. `members` and `occupants` are optional keys on the detail (absent for a
Cashier), distinct from `null` values elsewhere. Money is a whole number of VND that can exceed safe
integer range in principle, so parse it losslessly and format with `Intl.NumberFormat('vi-VN')`. Dates
are `YYYY-MM-DD` strings in Asia/Ho_Chi_Minh and are never converted through `Date` time zones; "today"
comes from the same business calendar the app already uses.

**Mutations.** A feature-local `use-contracts-command` on `useOperationFeedback`, re-checking authority
before each write. The API client already has `delete` and `download` (the Tenant files use them).
The file upload sends the raw bytes as the request body; check that the client's request options let a
call set `Content-Type` before FD, and extend them there if not.

**Idempotency.** Create and record-deposit generate a key per form or dialog instance and keep it across
retries of the same intent; a new intent gets a new key.

## 12. Forms, accessibility and responsive behaviour

- RHF with Zod through `components/ui/form`, `lib/form-changes`, `form-feedback` and
  `unsaved-changes`, as in [forms](../architecture/forms.md).
- Every status is text first, color second. Every dialog has a labelled title, a stable busy label,
  focus on the first invalid field after a failed submit, and Escape closes only when nothing is
  pending.
- The date fields use a native-accessible date input with the business-calendar bounds explained in
  helper text, not only in errors.
- The detail uses the wide shell. Below 640 px the tabs become a scrollable tab list, the dialogs fill
  the width, and tables collapse to cards with the code, status and amount first.
- Money is right-aligned and uses tabular figures in lists.

## 13. Text

All strings go in `lib/i18n/locales/{vi,en}` under `contracts.*`; Vietnamese is the fallback. The labels
above are the Vietnamese proposal. Status values, blocker codes and Room statuses are mapped from their
canonical API strings to keys, never shown raw.

## 14. Evidence plan

- Component and MSW tests per surface: loading, empty, validation, forbidden, conflict, recoverable
  error and unavailable, as the template requires.
- MSW scenarios for the contract flow: a happy path, a blocked activation, a lost activation race, a
  deposit that locks and then unlocks, a Cashier view without participants, and a read-only ended
  Contract.
- One live spec per slice against the real backend, recorded in `docs/evidence` and kept apart from
  mock runs. The end-to-end live run covers: create a Contract, plan participants, record a deposit,
  submit, activate with move-in, close, and see the Room return to available with the deposit held.
- Mock-based tests are not integration evidence.

## 15. Frontend slices

They mirror the backend slices so each can be reviewed and run on its own:

| Slice | Scope | Needs backend slice |
| --- | --- | --- |
| FA | Module becomes available; list; create; detail summary and terms; submit and revise | A |
| FB | Participants tab | B |
| FC | Deposit tab, deposit list, locks | C |
| FD | Files tab (raw-bytes upload) | D |
| FE | Activation checklist, activation and move-in dialogs | E |
| FF | Cancel and closure dialogs | F |
| FG | Tenant roles, stays and status actions; Room count and history | G |

## 16. Open questions

| # | Question | Default if unanswered |
| --- | --- | --- |
| O1 | Should the deposit list be a tab of the Contract page or its own sidebar entry? | A tab, because the catalog has one `contract-deposit` module |
| O2 | Should a Cashier land on the Deposits tab by default? | Yes, when the user has `deposit.record` and not `contract.manage` |
| O3 | HEIC and TIFF cannot be previewed in a browser: download only, or convert on upload? | Download only, as in the Tenant files decision still open |
| O4 | Should the holder-name filter be remembered between visits? | No: it is personal data, so it stays in memory only |
| O5 | Should the Room picker on create hide Rooms that already have a running Contract? | No: a draft may name any Room that is not inactive; show the status as a badge |
