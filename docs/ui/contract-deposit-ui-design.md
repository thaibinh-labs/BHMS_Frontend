# Stage 4 UI design: Contract and Deposit

| Metadata      | Value                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type          | design                                                                                                                                                                                                                                                                                                                                                                                      |
| Status        | draft                                                                                                                                                                                                                                                                                                                                                                                       |
| Owner         | Binh Vo                                                                                                                                                                                                                                                                                                                                                                                     |
| Authority     | [Page-pattern handbook](page-pattern-handbook.md), [DESIGN.md](../DESIGN.md), [Operational UI contracts](operational-ui-contracts.md); backend [Contract API contract](../../../BHMS_Backend/docs/integration/contracts/contract-contract.md) and [Tenant API contract](../../../BHMS_Backend/docs/integration/tenants/tenant-contract.md); MG-03, MG-02 and DEC-086 in BHMS_Specifications |
| Last reviewed | 2026-11-23 (workflow revised after the first UI review: readiness model, tab order, create page, Tenant tabs; checked against the backend contracts and MG-03; nothing verified in a browser)                                                                                                                                                                                               |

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

| #   | Workflow                              | Who                                                                       | Screen                       | Backend calls                                |
| --- | ------------------------------------- | ------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------- |
| W1  | Start a draft                         | Owner, Manager                                                            | Create form                  | `POST /contracts` (Idempotency-Key)          |
| W2  | Edit terms of a draft                 | Owner, Manager                                                            | Detail, Terms section        | `PUT /contracts/{id}`                        |
| W3  | Plan members and Occupants            | Owner, Manager                                                            | Detail, Participants section | `PUT .../participants`                       |
| W4  | Record the deposit                    | Owner, Manager, Cashier                                                   | Detail, Deposit panel        | `POST .../deposits` (Idempotency-Key)        |
| W5  | Void a wrong deposit                  | Owner, Manager, Cashier                                                   | Deposit panel, void dialog   | `POST .../deposits/{id}/void`                |
| W6  | Submit for signature, or take it back | Owner, Manager                                                            | Detail header actions        | `POST .../submit`, `.../revise`              |
| W7  | Sign and activate                     | Owner, Manager                                                            | Activation dialog            | `POST .../activate`                          |
| W8  | Confirm the move-in later             | Owner, Manager                                                            | Move-in dialog               | `POST .../move-in`                           |
| W9  | Cancel before activation              | Owner, Manager                                                            | Cancel dialog                | `POST .../cancel`                            |
| W10 | Close an active Contract              | Owner, Manager                                                            | Closure dialog               | `POST .../close`                             |
| W11 | Keep scans of the paper               | Owner, Manager (write), all readers (read)                                | Files panel                  | `POST/GET/DELETE .../attachments`            |
| W12 | Reconcile deposits                    | Cashier, Owner, Manager                                                   | Deposits tab of the module   | `POST /deposits/search`                      |
| W13 | Retire a Tenant                       | Owner, Manager                                                            | Tenant detail                | `POST .../deactivate`, `.../reactivate`      |
| W14 | Read a Tenant's Contracts and stays   | all with `tenant.read` and `contract.read`                                | Tenant detail sections       | `GET .../contract-roles`, `.../occupancies`  |
| W15 | See who lives in a Room               | all with `property.read`; the Contract history also needs `contract.read` | Room detail                  | Room read, `POST /contracts/search {roomId}` |

The normal path is W1, W3, W4, W6, W7, then W8 if nobody arrived yet, then W10 at the end. W9 is the way
out before W7. W5 is the way out of a mistaken W4.

## 3. Navigation

- The route catalog entry `contract-deposit` moves from `unavailable` to available, with
  `requiredCapabilities: ['contract.read']`. The sidebar label is **Hợp đồng và tiền cọc**.
- The module needs a selected Property, like Tenants. Without one, the page shows the shared "select a
  Property" state.
- Destinations (new, to add to the [surface inventory](page-surface-inventory.md)):

| ID    | Path                                           | Surface                                                              | Pattern / shell / width |
| ----- | ---------------------------------------------- | -------------------------------------------------------------------- | ----------------------- |
| SF-30 | `/app/contracts?propertyId=P`                  | Contract list (tab **Hợp đồng**) and deposit list (tab **Tiền cọc**) | list / app / fluid      |
| SF-31 | `/app/contracts/new?propertyId=P`              | Create draft                                                         | form / app / narrow     |
| SF-32 | `/app/contracts/:contractId?propertyId=P&tab=` | Contract detail                                                      | detail / app / wide     |

Tabs inside the detail are URL tabs in working order: `tong-quan` (default), `nguoi-tham-gia`,
`dieu-khoan`, `tien-coc`, `tep`. The tab is a view choice, not a permission.

## 4. Contract list (SF-30, tab Hợp đồng)

**Columns:** code, room, holder, start date, planned end, rent (VND), status. A row opens the detail.
The holder column shows the name for a user with `contract.manage` and only the phone otherwise
(`holderName` is null for a Cashier). Newest code first, as the API orders it.

**Filter layout:** one grid, four columns from 1024 px and two from 640 px. Every cell is a label above a control of the same height (44 px), and the search and clear buttons share the last cell. The deposit list uses the same grid.

**Filters:** code (contains), room, status (five values), start date range, and holder name. Code, room,
status and dates live in the URL. **The holder name stays out of the URL**, like Tenant search criteria,
and the control is hidden without `contract.manage`, because the API answers `403` for a Cashier.

**Primary action:** **Tạo hợp đồng** (needs `contract.manage`), opening SF-31.

**States:** loading skeleton; empty ("Chưa có hợp đồng" with the create action); filtered-empty with a
clear-filters action; recoverable error with retry; forbidden by the route guard.

## 5. Create draft (SF-31)

A wide page with two columns (`contentWidth="wide"`): six numbered cards on the left in business order,
a sticky summary on the right. One action bar (**Tạo hợp đồng nháp**).

| Card                          | Content                                                                                                                                                                                                                                                                        | Rule shown to the user                                                                                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Phòng                      | Room combobox whose options show the Room status. Under it a note built from `POST /contracts/search {roomId}`: a Contract in force ("Phòng đang có HD-… hiệu lực đến dd/mm/yyyy") and "Phòng này còn n hợp đồng chưa hiệu lực khác". No Room is hidden except `inactive` (O5) | Hint: "Hợp đồng nháp không giữ phòng". Picking a Room with a running Contract shows an information banner ("vẫn tạo được hợp đồng cho khách tiếp theo; chỉ ký được sau khi hợp đồng đó kết thúc") and, when the start date is not after that Contract's planned end, a warning under it |
| 2. Người đứng tên chính       | Tenant combobox that searches as the user types (`POST .../tenants/search`, page size at most 100). Inactive Tenants are disabled with the reason. Footer link **Tenant chưa có trong danh sách?**                                                                             | Checkbox **Người này cũng ở tại phòng**, on by default. After the create succeeds the app saves the holder as the first Occupant with a second call; if that call fails the Contract stays created and the detail shows the open task                                                   |
| 3. Thời hạn                   | Start date (required), planned end (optional)                                                                                                                                                                                                                                  | Shows the length in months; "để trống nếu không thời hạn"                                                                                                                                                                                                                               |
| 4. Tiền thuê và thanh toán    | Rent (prefilled from the Room price), billing day, charge-start basis as two option cards ("Từ ngày bắt đầu hợp đồng" / "Từ ngày dọn vào")                                                                                                                                     | Billing day and basis are required at submit, not at create: they are shown here, marked "cần trước khi gửi ký", and left empty by default                                                                                                                                              |
| 5. Tiền cọc thỏa thuận        | Money input with shortcuts "= 1 tháng", "= 2 tháng", "Không cọc"                                                                                                                                                                                                               | "Đây là số tiền thỏa thuận. Thu tiền ở bước sau."                                                                                                                                                                                                                                       |
| 6. Điều khoản khác và ghi chú | Collapsed, optional                                                                                                                                                                                                                                                            |                                                                                                                                                                                                                                                                                         |

The summary card lists Room, holder, length and rent, then **Còn thiếu để gửi ký** (empty required
fields) and **Sau khi tạo** (add other Occupants, submit, collect the deposit, sign).

**Submit.** One `Idempotency-Key` per form instance, reused on a retry. An unknown outcome locks the form
and offers "Kiểm tra lại". On `201` go to the detail on the **Tổng quan** tab, where the task list shows
the next step. Server field errors map to fields: `PrimaryContractHolderTenantId`, `RoomId`,
`PlannedEndDate`, `BillingDay`, `ChargeStartBasis`, money fields. `409 lifecycle_conflict` (Room
inactive) shows a banner on the Room field. `409 concurrency_conflict` shows "Hệ thống đang bận, thử lại"
and allows a retry that **reuses the same key**.

## 6. Contract detail (SF-32)

### 6.1 Page frame

From top to bottom: identity (code, status chip, Room, holder, dates), the page actions, the tabs, the tab panel. There is no stage bar: the status chip, the task card and the milestones already say where the Contract is. Status chips use semantic tokens and always carry the label:

| Status              | Label         | Token                |
| ------------------- | ------------- | -------------------- |
| `draft`             | Nháp          | neutral (`bg-muted`) |
| `pending_signature` | Chờ ký        | information          |
| `active`            | Đang hiệu lực | success              |
| `ended`             | Đã kết thúc   | neutral, strong      |
| `cancelled`         | Đã hủy        | destructive surface  |

An active Contract whose Room is `pending_move_in` also shows a warning chip **Chờ dọn vào**. The old
alert "Hợp đồng chưa giữ phòng" is gone: it is a normal state of every draft. The same fact is one line in
the Room card, and becomes a blocking task only when the Room is actually not free.

### 6.2 Stages, tasks and tab numbers

Every Contract is in one of four stages. Each stage has tasks that must be done before the next stage;
each task belongs to exactly one tab. One function builds the task list from the detail; the stage bar,
the task card, the numbers on the tabs and the primary action all read it, so they cannot disagree.

| Stage          | Status               | Tasks (tab)                                                                                                                                                                                                                                                           | Primary action                                                         | Consequence                                                                    |
| -------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1. Soạn thảo   | `draft`              | at least one Occupant (Người tham gia); Occupants within capacity (Người tham gia); every participant eligible (Người tham gia); no stay overlapping another (Người tham gia); billing day (Điều khoản); charge-start basis (Điều khoản); agreed deposit (Điều khoản) | **Chốt và gửi ký**, enabled only when every task of this stage is done | Room, people and terms are locked; **Mở lại để sửa** undoes it                 |
| 2. Ký hợp đồng | `pending_signature`  | deposit collected when the agreed deposit is above zero (Tiền cọc); Room free (Tổng quan, Room card)                                                                                                                                                                  | **Ký và kích hoạt**, enabled when no task is open                      | The Contract can no longer be cancelled, only closed; the deposit becomes held |
| 3. Hiệu lực    | `active`             | confirm the move-in when the Room is `pending_move_in` (Tổng quan)                                                                                                                                                                                                    | **Xác nhận dọn vào**                                                   | Occupants start on that day; the Room becomes occupied                         |
| 4. Kết thúc    | `ended`, `cancelled` | none                                                                                                                                                                                                                                                                  | none                                                                   | Read-only; the deposit stays held                                              |

Task state: done (success), open (warning), blocked outside this Contract (destructive; for example the
Room is held by another Contract, with a link to it), or later (muted: a task of the next stage, not
counted). The stage names are Soạn thảo, Ký hợp đồng, Hiệu lực and Kết thúc, so none repeats a status chip. A tab shows the number of open tasks as a warning badge, a red badge when it holds a blocked
task (the overview holds the task card itself, so it has no number), and a tab with nothing to do has no number; plain counts are never shown. A stage-2 task is not counted while the
Contract is a draft, so the draft is never told to do what the next stage needs.

**Where the list comes from.** For a draft the backend returns `activationBlockers` too (it did only for
`pending_signature`), so deposit, Room, eligibility, capacity and stay overlap are known before the
Contract is submitted. `missingTerms` gives the term tasks. The client maps codes to tasks; it never
re-implements the rules. The submit button is disabled in the UI while a stage-1 task is open; the backend
still accepts a submit with complete terms, so this is a guard in the interface, not a new server rule.

**Deposit timing.** Collecting the deposit is allowed in both stages, because a customer often pays first,
but the task sits in stage 2 so the draft is settled before it locks. The record dialog says what it will
lock (6.6).

**What each status allows** (a backend answer shown early; the backend decides):

| Status              | Edit terms                             | Edit participants            | Deposit         | Files       | Actions                                                                  |
| ------------------- | -------------------------------------- | ---------------------------- | --------------- | ----------- | ------------------------------------------------------------------------ |
| `draft`             | yes, except fields locked by a deposit | yes, unless a deposit stands | record, void    | add, remove | primary **Chốt và gửi ký**; menu: **Hủy hợp đồng**                       |
| `pending_signature` | no                                     | no                           | record, void    | add, remove | primary **Ký và kích hoạt**; menu: **Mở lại để sửa**, **Hủy hợp đồng**   |
| `active`            | no                                     | no                           | held, read-only | add, remove | primary **Xác nhận dọn vào** (when planned); menu: **Kết thúc hợp đồng** |
| `ended`             | no                                     | no                           | held, read-only | read-only   | none                                                                     |
| `cancelled`         | no                                     | no                           | voided history  | read-only   | none                                                                     |

A disabled primary action always carries its reason ("Còn 2 việc"). Visibility = status and capability
(`contract.manage`, `deposit.record`). A Cashier sees only the tasks the Cashier can do (record the
deposit) and no stage-change action; the participants tab is not offered.

### 6.3 Tổng quan tab

Answers "what is this Contract and how is it going". Order: the task card (stages 1 to 3), then three
summary cards, then the milestone timeline.

- **Task card (Việc cần làm):** the tasks of the current stage with the tab that holds each. There is no link or button that only switches tab: the tab name and its number are the pointer. The only button is **Mở lại để sửa**, an action. The primary action stays in the page header; the card footer holds a one-line hint. When nothing is open: "Đã đủ điều kiện". For `active`, `ended` and `cancelled` it is replaced by one information line.
- **Phòng:** code, status chip, building and floor, Occupants against capacity as a bar, and the line "Hợp
  đồng chưa giữ phòng cho đến khi ký" while the Contract is not active. When other unfinished Contracts name
  the same Room: "Phòng này còn n hợp đồng chưa hiệu lực khác" with links.
- **Người tham gia:** the primary holder (name, phone), counts of co-tenants and Occupants, link to the tab.
  Not rendered without `contract.manage`; the phone alone is shown.
- **Tiền:** rent per month and billing day; the agreed deposit with its state chip (chưa thu, đã thu, đang
  giữ, không có tiền cọc).
- **Mốc thời gian:** one horizontal strip of four steps: Ký hợp đồng, Bắt đầu, Dọn vào, then Kết thúc (or Hủy, or Kết thúc dự kiến). A step is green when done, blue when it is next, grey when later, red for a cancel; a closure or cancel reason sits under its step. Deposit events live in the deposit history, not here.

### 6.4 Người tham gia tab

Answers "who is responsible, who lives in the Room". One card: a toolbar with the capacity (count, bar) and **Thêm người**, then the system `DataTable` with one row per person (name and phone, role badge, stay start) and the row actions **Sửa** and **Gỡ** (the system's icon actions, `TableActionButton`). There is no shared Save or Cancel: each change is its own modal and its own save. The modal applies the change to the server's copy of the list and sends one full replace with the `version`; errors stay inside the modal, and a stale `version` shows "Danh sách vừa thay đổi" with **Tải lại**. **Thêm người** opens a table of Tenants (tick, name, phone, status): 10 load first and **Xem thêm** adds 10 more, or a server search by name or phone replaces the list; people already in the Contract or inactive stay listed with a locked tick and their status, picks survive searches and paging, and the footer says "Đã chọn n · còn m chỗ". It adds them as occupants who do not sign, from the Contract start; roles are changed afterwards in **Sửa**. The table keeps the two facts apart: **Tư cách** (Người đứng tên chính, Người đồng thuê, Người ở cùng) and **Chỗ ở** ("Ở từ …" or "Không ở phòng"). **Sửa** has the same two groups: standing, as option cards with a one-line help each, and residence with the start date; a person who only lives there is always marked as living there, and refuses a count above the capacity. **Gỡ** asks for confirmation. The primary holder has no Gỡ and cannot be demoted; another person is made primary instead. A co-tenant who does not live there gets a soft hint, not an error. When a deposit stands or the Contract is not a draft, the actions are hidden and one line says why.

Errors are shown above the save bar, because the API does not say which person an eligibility error
concerns (the detail carries no Tenant status). A person already in another Contract is named with a link
when the server gives the Contract code (it is absent when the other Contract is in another Property).

| API answer                                                                           | UI                                                                                                          |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `400` on `PrimaryContractHolderTenantId`, `CoTenantIds` or `Occupants` (eligibility) | Marks the rows and shows "Mỗi người tham gia phải là Tenant đang hoạt động và đã liên kết với Property này" |
| `400` on `Occupants` (capacity)                                                      | Capacity bar error; the save is blocked client-side first                                                   |
| `409 lifecycle_conflict` with a Contract code                                        | Row message with a link to that Contract                                                                    |
| `400` on `Participants`                                                              | Locked by a deposit; link to the deposit tab                                                                |
| `409 concurrency_conflict`                                                           | Reload prompt that keeps the draft                                                                          |

A person can be added from the Property's Tenants (combobox that searches as the user types, inactive
disabled). Footer **Tạo Tenant mới** (needs `tenant.manage`; opens the create form, returns with the draft
kept) and, for a Tenant only at another Property, the text "Chỉ Owner liên kết được Tenant vào Property
này". Leaving with unsaved changes asks for confirmation.

When the Contract is locked (a deposit stands, or stage 2 and later) the table is read-only with one line
"Khóa vì đã thu cọc" or "Khóa vì đã gửi ký" and a link. After activation the second column shows the stay
status (Dự kiến, Đang ở, Đã rời) with dates. A cancelled or ended Contract still shows the names, without a
link into the Tenant profile.

### 6.5 Điều khoản tab

Answers "what money was agreed". Read view: a card **Tiền thuê và thanh toán** (rent, the Room's list price
beside it, cycle, billing day, charge-start basis with one sentence of explanation), a card **Thời hạn**
with the agreed deposit and its state chip, then **Điều khoản khác** and **Ghi chú nội bộ**. A missing
required term reads "Chưa nhập · cần trước khi gửi ký" in the warning colour; zero deposit reads "Không
có tiền cọc". A locked field shows "Khóa vì đã thu cọc" next to its value with the way to unlock (void the
deposit).

**Sửa điều khoản** edits in place: the same cards, values become inputs, a sticky Save and Cancel bar. It is
a full replace that sends every field and the `version`.

### 6.6 Tiền cọc tab

The tab opens with one state card that follows the deposit's life: **chưa thu** (warning, with **Ghi nhận
tiền cọc**), **đã thu** (information, with the lock line and **Hủy khoản cọc**), **đang giữ** (success) or
**không có tiền cọc** (neutral). Below it the history table with voided records.

States: **chưa thu** (agreed deposit above zero, none recorded), **không có tiền cọc** (agreed zero),
**đã thu** (collected), **đang giữ** (held), and a history list that includes voided records with their
reason, date and amount.

**Ghi nhận tiền cọc** (Cashier included) opens a dialog:

| Field        | Behaviour                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Số tiền      | Prefilled with the agreed deposit and read-only, because the API requires the exact amount; the dialog says so |
| Ngày thu     | Date, default today, not after today                                                                           |
| Hình thức    | Tiền mặt / Chuyển khoản                                                                                        |
| Mã giao dịch | Required for a bank transfer; optional receipt number for cash                                                 |

Idempotency-Key per dialog instance. `409 duplicate_resource` means a deposit already stands (refresh
the panel). `409 lifecycle_conflict` means the Contract moved on or no deposit is agreed.

A standing deposit shows a persistent banner: "Đã thu tiền cọc: tiền thuê, tiền cọc, phòng và người
tham gia đang bị khóa" with **Hủy khoản cọc** (draft or pending only). The void dialog needs a reason
(one line, up to 500 characters) and states the consequence. After activation the deposit is `held`
and the panel shows no void action and no refund action; the text "Tiền cọc được giữ, chưa hoàn hoặc
trừ" explains why.

### 6.7 Tệp tab

Up to five files of 10 MB, image or PDF. The panel shows `n/5` with a bar, and a grid of thumbnails
(images preview, PDF and others show a file icon) next to an add tile (drag and drop or choose) that
disappears at five files. Each tile shows type, size and upload time (the API keeps no file name, so rows read
"Tệp 1 (PDF, 2,4 MB)"). The client checks size and type before upload and still handles `400`, and
`409` for the sixth file. Download is an authenticated request saved as a file, never a public URL;
images preview inline, PDF and HEIC or TIFF download only (see open question O3). Remove asks for
confirmation. Ended and cancelled Contracts show the list read-only. A Cashier sees the list and
downloads, without add or remove.

### 6.8 Activation (Ký và kích hoạt)

The task card (6.2, 6.3) is the checklist; each code of `activationBlockers` is one task with a link to
where it is fixed. The same codes are the answer if the action is tried anyway.

| Code                       | Text                                                                                                                                                              | Fix                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `deposit_required`         | Chưa thu đủ tiền cọc thỏa thuận                                                                                                                                   | Tiền cọc tab                                                                          |
| `no_occupants`             | Chưa có người ở dự kiến                                                                                                                                           | Người tham gia tab (after **Quay lại bản nháp**)                                      |
| `participant_not_eligible` | Có người không còn hợp lệ                                                                                                                                         | Người tham gia tab                                                                    |
| `capacity_exceeded`        | Số người ở vượt sức chứa phòng                                                                                                                                    | Người tham gia tab                                                                    |
| `stay_overlap`             | Có người đang ở nơi khác trong cùng thời gian                                                                                                                     | Người tham gia tab                                                                    |
| `room_not_available`       | Phòng chưa trống: the task names the Contract holding it, e.g. "HD-… đang hiệu lực đến dd/mm/yyyy", with a link; for an inactive Room, "Phòng đã ngừng hoạt động" | Link to the holding Contract; **Hủy hợp đồng** stays in the menu, it is not suggested |

Fixing a participant problem needs the draft state, so those rows offer **Mở lại để sửa** first.
**Ký và kích hoạt** is enabled only when the list is empty, but it is never the only guard.

Every step dialog (submit, record deposit, activate, move in, cancel, close) ends with the same panel
**Sau khi xác nhận**: each change as before → after (status, deposit, Room, Occupants) so the consequence
is known before the click. Recording a deposit in the draft stage adds a warning line that rent, deposit,
Room and participants lock until the deposit is voided. The submit button opens a short confirmation:
Room, participants and terms lock for printing; **Mở lại để sửa** reverses it.

The dialog collects the **Ngày ký** (default today; not after today, not before the start date) and a
choice **Người ở đã dọn vào chưa?**: **Chưa** (Room becomes "đang chờ dọn vào") or **Rồi** with a
**Ngày dọn vào** (default today; same bounds). A summary lists the effects before confirming: Contract
active, deposit held, Room status, and that everyone moves in together. Results:

| Answer                              | UI                                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `200`                               | Close the dialog, refresh the detail, the Room, the deposit list and the Tenant sections, announce the new Room status |
| `409 lifecycle_conflict`            | "Phòng vừa được hợp đồng khác giữ" (or the specific blocker), refresh the detail                                       |
| `409 concurrency_conflict`          | Two activations raced or the Contract changed: reload, then let the user retry                                         |
| `400` on `SignedOn` or `MoveInDate` | Field errors                                                                                                           |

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

**Tenant detail (SF-29).** Two tabs on the URL (`?tab=`): **Hồ sơ** and **Hợp đồng** (from `contract-roles` and `occupancies`). The Contracts tab lists every Contract in three groups: **Đang hiệu lực**, **Sắp tới** (draft and pending signature) and **Đã kết thúc hoặc hủy**. Each card shows the code (a link), status, role, Room, dates and the stays of that Contract. There is no stays tab and no count on the tabs. The two reads load apart, so a failing stays read shows its own retry inside the cards. Both need `tenant.read` and `contract.read`; without the second the tab is not rendered. The header says "Đang ở phòng … theo …" when a stay is active.

**Status actions.** **Ngừng hoạt động** and **Kích hoạt lại** (needs `tenant.manage`; only the Owner on a
shared Tenant) open a reason dialog. `409 lifecycle_conflict` on deactivate reads "Tenant đang là thành
viên của hợp đồng đang hiệu lực hoặc đang ở trong một phòng" with a button that opens the Hợp đồng tab.
A repeat is a success that changes nothing. An inactive Tenant shows a status chip and is not offered
in participant pickers.

**Edit form.** A `400` on `Phone` from the contact guard is shown on the phone field: "Người đứng tên
chính của hợp đồng cần có số điện thoại hoặc email".

**Link removal.** The existing "end link" error for a participant in an unfinished or running Contract
(`409 lifecycle_conflict`) explains that the Tenant is still in a Contract at this Property.

**Room detail.** `currentOccupantCount` is always a number now; remove the "chưa có dữ liệu" fallback.
Add a **Hợp đồng** section with the Contract history of the Room (`POST /contracts/search {roomId}`) in
three groups: **Đang hiệu lực**, **Sắp tới** (draft and pending signature, which do not hold the Room) and
**Đã kết thúc hoặc hủy**, newest first. The search needs `contract.read`, so the section is not rendered without it, as on the
Tenant detail. Room status labels gain the two orchestrated states already in the API.

## 9. Permissions

| Capability                                                                                                                                                   | Owner | Manager | Cashier |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------- | ------- |
| `contract.read` (list, detail, deposits, files, blockers)                                                                                                    | yes   | yes     | yes     |
| `contract.manage` (create, edit, participants, submit, revise, activate, move-in, cancel, close, files write, holder-name filter, `members` and `occupants`) | yes   | yes     | no      |
| `deposit.record` (record, void)                                                                                                                              | yes   | yes     | yes     |
| `tenant.manage` (deactivate, reactivate)                                                                                                                     | yes   | yes     | no      |

A Cashier sees the terms, the deposit, the files list and the primary holder's phone, and no participant
names. `members` and `occupants` are absent from the response, so the participants tab is not offered.
UI checks are for experience only; each command re-checks authority before the write.

## 10. Error and state mapping

Branch on `ApiError` codes, never on message text.

| Code                                   | Where it appears         | Handling                                                                                       |
| -------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| `validation_failed`                    | any form                 | Map `errors` keys to fields; unknown keys become a form-level message                          |
| `forbidden`                            | any command              | Disable the action, explain the missing capability, refresh the session capabilities           |
| `resource_not_found`                   | detail and sub-resources | Contract not found page; for a file or deposit, refresh the panel                              |
| `concurrency_conflict`                 | any versioned command    | "Dữ liệu vừa thay đổi" with **Tải lại**; keep the user's draft when it is a form               |
| `lifecycle_conflict`                   | commands                 | Show the specific message from the response; refresh the detail so statuses and actions update |
| `duplicate_resource`                   | record deposit           | A deposit already stands: refresh the panel                                                    |
| Network failure after send on a create | create, record deposit   | Unknown outcome: lock, then replay with the **same key**                                       |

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

| Command                                             | Refresh                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| create, update, participants, submit, revise, files | contract detail and list                                                             |
| record or void deposit                              | contract detail, deposit list                                                        |
| activate, move-in                                   | contract detail and list, deposit list, Room detail and list, Tenant roles and stays |
| cancel                                              | contract detail and list, Tenant roles and stays                                     |
| close                                               | contract detail and list, deposit list, Room detail and list, Tenant roles and stays |
| deactivate, reactivate                              | Tenant detail and list                                                               |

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

| Slice | Scope                                                                               | Needs backend slice |
| ----- | ----------------------------------------------------------------------------------- | ------------------- |
| FA    | Module becomes available; list; create; detail summary and terms; submit and revise | A                   |
| FB    | Participants tab                                                                    | B                   |
| FC    | Deposit tab, deposit list, locks                                                    | C                   |
| FD    | Files tab (raw-bytes upload)                                                        | D                   |
| FE    | Activation checklist, activation and move-in dialogs                                | E                   |
| FF    | Cancel and closure dialogs                                                          | F                   |
| FG    | Tenant roles, stays and status actions; Room count and history                      | G                   |

The 2026-11-23 UI revision is delivered on top of these slices, in this order, each as its own commit:

| Step | Scope                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------ |
| R1   | Task model, stage bar, tab numbers, task card, primary action by stage (backend returns blockers for drafts) |
| R2   | Tổng quan, Người tham gia, Điều khoản, Tiền cọc and Tệp tabs                                                 |
| R3   | Create page and Room picker with the Contracts of each Room                                                  |
| R4   | Tenant tabs and grouped Room history                                                                         |
| R5   | "Sau khi xác nhận" panel in the step dialogs                                                                 |

## 16. Open questions

| #   | Question                                                                             | Default if unanswered                                                          |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| O1  | Should the deposit list be a tab of the Contract page or its own sidebar entry?      | A tab, because the catalog has one `contract-deposit` module                   |
| O2  | Should a Cashier land on the Deposits tab by default?                                | Yes, when the user has `deposit.record` and not `contract.manage`              |
| O3  | HEIC and TIFF cannot be previewed in a browser: download only, or convert on upload? | Download only, as in the Tenant files decision still open                      |
| O4  | Should the holder-name filter be remembered between visits?                          | No: it is personal data, so it stays in memory only                            |
| O5  | Should the Room picker on create hide Rooms that already have a running Contract?    | No: a draft may name any Room that is not inactive; show the status as a badge |
