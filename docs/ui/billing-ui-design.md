# Stage 5 UI design: Meters, billing periods, services and charges

| Metadata      | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type          | design                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status        | approved                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Owner         | Binh Vo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Authority     | [Page-pattern handbook](page-pattern-handbook.md), [DESIGN.md](../DESIGN.md), [Operational UI contracts](operational-ui-contracts.md), [Contract and Deposit UI design](contract-deposit-ui-design.md); backend [meter](../../../BHMS_Backend/docs/integration/billing/meter-contract.md), [billing period](../../../BHMS_Backend/docs/integration/billing/billing-period-contract.md), [service](../../../BHMS_Backend/docs/integration/billing/service-contract.md), [Contract service](../../../BHMS_Backend/docs/integration/billing/contract-service-contract.md) and [charge](../../../BHMS_Backend/docs/integration/billing/charge-contract.md) contracts; MG-04 sections 8, 9.2 and 13, DEC-088 to DEC-092 in BHMS_Specifications |
| Last reviewed | 2026-11-30 (approved by the owner with the defaults of section 18; gaps G1 and G2 fixed in the backend; nothing built or verified in a browser)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

This document turns the Stage 5 business workflows and the backend contracts into screens. It follows the
[UI change template](ui-change-template.md) for each new surface and reuses the patterns already proven on
Contracts: module view tabs, a detail page with URL tabs, a task list that drives the primary action, step
dialogs that state their consequence, and RHF forms with a sticky footer. It does not create routes, strings
or tokens by itself; each slice adds them with its own evidence.

## 1. Scope

In: price setup (services, price series and versions), Room Meters (create, edit, replace, deactivate,
history), billing periods (open, reading sheet, corrections), quantity usage, the charge preview with its
blockers, finalizing one ended Contract or the whole period, the services a Contract uses, and the Meters on
the Room detail.

Out: invoices, payment and debt (Stage 6; a finalized period only says where invoicing will start), prepaid
fixed charges (billed with rent by invoicing, DEC-089), master Meters, tiered prices and allowances
(`[Future P2]`, DEC-091), reading reminders and smart meters (`[Future P3+]`), any bulk import from a file.

## 2. Who does what, and how often

The screens are ordered by how often each job happens, so the monthly job is one click from the sidebar.

| Rhythm                             | Job                                                                                                         | Who                     | Where                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------- |
| Once, then rarely                  | Set up services and their prices                                                                            | Owner, Manager          | Dịch vụ và giá                        |
| Once per Room, then rarely         | Install a Meter and its first reading                                                                       | Owner, Manager          | Đồng hồ, or the Room detail           |
| Every month                        | Open the period, walk the Rooms and write the readings, enter quantities                                    | Owner, Manager          | Kỳ thu tiền → period → Ghi chỉ số     |
| Every month, after the last day    | Check the charges, fix what blocks them, finalize                                                           | Owner, Manager          | Period → Phí và chốt kỳ               |
| When a Contract ends               | Handover readings (already in the closure dialog), then finalize that Contract's charges for the settlement | Owner, Manager          | Contract detail                       |
| When prices change                 | Add a new version from a month on                                                                           | Owner, Manager          | Service detail                        |
| When one Contract pays differently | Assign another series or "not applicable" from a month on                                                   | Owner, Manager          | Contract detail → Dịch vụ             |
| When a Meter breaks                | Replace it, with both readings side by side                                                                 | Owner, Manager          | Meter detail                          |
| Any time                           | Read charges, readings and finalized charges                                                                | Owner, Manager, Cashier | Everywhere, read-only for the Cashier |

## 3. Workflows and the screens that carry them

| #   | Workflow                                                         | Screen                                       | Backend calls                                                                                  |
| --- | ---------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| B1  | Create a service with its default series                         | Services list, create dialog                 | `POST /services` (Idempotency-Key)                                                             |
| B2  | Rename a service or a series, add a series, make one the default | Service detail                               | `PUT /services/{id}`, `POST .../series`, `PUT .../series/{id}`, `POST .../series/{id}/default` |
| B3  | Add, edit, publish or cancel a price version                     | Service detail, version dialog               | `POST .../versions`, `PUT .../versions/{id}`, `.../publish`, `.../cancel`                      |
| B4  | Install a Meter                                                  | Meters list or Room detail, create dialog    | `POST /meters` (Idempotency-Key)                                                               |
| B5  | Fix a Meter's code, serial or note                               | Meter detail, edit dialog                    | `PUT /meters/{id}`                                                                             |
| B6  | Replace a Meter                                                  | Meter detail, replace dialog                 | `POST /meters/{id}/replace`                                                                    |
| B7  | Stop or restart a Meter                                          | Meter detail, status dialog                  | `PUT /meters/{id}/status`                                                                      |
| B8  | Open a period                                                    | Periods list, open dialog                    | `POST /billing-periods` (Idempotency-Key)                                                      |
| B9  | Write the periodic readings                                      | Period detail, Ghi chỉ số tab                | `GET .../reading-sheet`, `POST .../readings`                                                   |
| B10 | Correct a reading                                                | Reading sheet, correct dialog                | `POST /meter-readings/{id}/correct`                                                            |
| B11 | Enter or correct a quantity                                      | Period detail, Phí tab                       | `POST .../usages`, `POST .../usages/{id}/correct`                                              |
| B12 | Review charges and clear blockers                                | Period detail, Phí tab                       | `GET .../charges`                                                                              |
| B13 | Finalize an ended Contract                                       | Phí tab row, Contract detail settlement card | `POST .../contracts/{contractId}/finalize`                                                     |
| B14 | Finalize the period                                              | Period detail header                         | `POST .../finalize`                                                                            |
| B15 | Choose what a Contract uses                                      | Contract detail, Dịch vụ tab                 | `GET`/`POST /contracts/{id}/services`                                                          |
| B16 | Read history                                                     | Meter detail, Contract detail                | `GET /meters/{id}`, `POST /meter-readings/search`, `GET /finalized-charges`                    |

The normal first run is B1 and B3 for electricity, water and each other service, then B4 for every Room,
then B8. Every month after that is B8 (from the second period on it has no field), B9, B11, B12, B14.

## 4. Navigation

- The route catalog entry `meter-service` becomes available with `requiredCapabilities: ['billing.read']`,
  `propertyScope: 'required'`. The sidebar label stays **Điện nước và dịch vụ**.
- The base path changes from `/app/meters` to `/app/billing`, because the module is about billing periods
  first and Meters are one of its three views. The route was never available, so no link breaks (O1).
- Three view tabs, like Contracts and Deposits, each with its own URL and filters: **Kỳ thu tiền**
  (default), **Đồng hồ**, **Dịch vụ và giá**.

| ID    | Path                                               | Surface                                       | Pattern / shell / width |
| ----- | -------------------------------------------------- | --------------------------------------------- | ----------------------- |
| SF-33 | `/app/billing?propertyId=P`                        | Periods list (tab Kỳ thu tiền)                | list / app / fluid      |
| SF-34 | `/app/billing/periods/:periodId?propertyId=P&tab=` | Period detail; tabs `chi-so` (default), `phi` | detail / app / wide     |
| SF-35 | `/app/billing/meters?propertyId=P`                 | Meters list (tab Đồng hồ)                     | list / app / fluid      |
| SF-36 | `/app/billing/meters/:meterId?propertyId=P`        | Meter detail                                  | detail / app / wide     |
| SF-37 | `/app/billing/services?propertyId=P`               | Services list (tab Dịch vụ và giá)            | list / app / fluid      |
| SF-38 | `/app/billing/services/:serviceId?propertyId=P`    | Service detail with its series and versions   | detail / app / wide     |

Contract detail (SF-32) gains a tab `dich-vu`; Room detail gains a **Đồng hồ** section. Neither is a new
route.

## 5. Periods list (SF-33)

**Current work card.** When a period is open, a card sits above the table for the oldest open one: "Kỳ
11/2026 · Đang mở", the reading window ("Ghi chỉ số từ 26/11 đến 05/12"), the count of missing readings from
its reading sheet, and one button for the next step: **Ghi chỉ số** while readings are missing, **Kiểm tra
phí** once none is, or the reason it cannot finalize yet ("Chốt được từ 01/12/2026"). This makes the monthly
job one click from the sidebar.

**Table.** Code as "Tháng 11/2026", dates, reading window, status chip (**Đang mở** information, **Đã chốt**
neutral strong). Newest first, as the API orders it; server pagination. A row opens SF-34.

**Primary action: Mở kỳ** (needs `billing.manage`).

- No period yet: a dialog with **Ngày bắt đầu** (default the first day of the current month; the first
  period may start mid-month) and a line that the next periods follow month by month.
- Otherwise: a confirmation, "Mở kỳ 12/2026 (01/12 – 31/12)". The next code and dates come from the
  latest period's end date. Before that start date the action is disabled with "Mở được từ 01/12/2026"
  (DEC-092 rule: the next period opens only once it has started).
- One Idempotency-Key per dialog instance; `409 duplicate_resource` or `lifecycle_conflict` refreshes the
  list and shows the server message.

**First-run state.** With no period, the empty state is a three-step setup list instead of a blank table:
**Dịch vụ và giá** (done when a service exists), **Đồng hồ** (done when a Meter exists), **Mở kỳ đầu tiên**.
Each step links to its view. It reads two cheap queries (services list, Meters search with `pageSize: 1`)
and never blocks: a Property may bill only fixed charges and have no Meter.

## 6. Period detail (SF-34)

### 6.1 Page frame and task model

Identity: "Kỳ 11/2026", status chip, dates, reading window. Two URL tabs in working order: **Ghi chỉ số**
(`chi-so`) and **Phí và chốt kỳ** (`phi`). As on the Contract detail, one function builds the task list from
the reading sheet and the charges; the tab badges and the primary action read it, so they cannot disagree.

| Task                                              | Source                       | Tab           | Blocks finalize |
| ------------------------------------------------- | ---------------------------- | ------------- | --------------- |
| n required readings missing                       | `reading-sheet.missingCount` | Ghi chỉ số    | yes             |
| Room without a Meter for a `metered_room` service | blocker `no_meter`           | Phí           | yes             |
| No price for the month                            | blocker `no_version`         | Phí           | yes             |
| The period is not over                            | `today <= endDate`           | header reason | yes             |
| An earlier period is open                         | periods list                 | header reason | yes             |

**Primary action: Chốt kỳ** (needs `billing.manage`, period open). Disabled with its first reason: "Còn 3
chỉ số", "Còn 2 lỗi về giá", "Chốt được từ 01/12/2026", "Cần chốt kỳ 10/2026 trước". The client reads these
facts from the API and never re-computes a charge; the backend still decides.

### 6.2 Ghi chỉ số tab

A grid built for walking the Rooms with a phone or typing from a paper list.

**Toolbar.** One **Ngày ghi** for the batch, default today when today is inside the reading window, else the
window's nearest end. Rows inherit it; a Meter read on another day is rare and is fixed with Sửa (O2).
Utility filter (Tất cả, Điện, Nước), a **Chỉ hiện dòng còn thiếu** switch and a Room code search. The sheet
is the whole dataset, so these filters run on the client honestly.

**Rows,** ordered by Room code, electricity before water, so the order follows the walk:

| Column       | Content                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Phòng        | Room code; the cell spans the Room's two rows                                                   |
| Đồng hồ      | Meter code with a utility icon; links to SF-36                                                  |
| Chỉ số trước | Previous value and its date, muted, read-only                                                   |
| Chỉ số mới   | Numeric input (`inputMode="numeric"`), or the recorded value with a **Sửa** icon action         |
| Tiêu thụ     | Live preview `new − previous` with the unit (kWh, m³)                                           |
| Trạng thái   | **Đã ghi** (success), **Còn thiếu** (warning, only when `required`), **Không bắt buộc** (muted) |

- Enter and ArrowDown move to the next input, ArrowUp to the previous; the focused row stays visible above
  the sticky footer.
- Client checks as the user types: whole number, not below the previous value. The error sits under the
  input and a negative consumption turns red.
- The sticky footer says "Đã nhập n chỉ số" with **Hủy thay đổi** and **Lưu chỉ số**. Save sends only the
  valid typed rows in one request (max 500); a row that fails the client check stays typed and is not sent.
  Accepted rows turn **Đã ghi** after the sheet refreshes; rejected rows keep the typed value with their
  reason, and one status line says "Đã lưu 18 chỉ số, 2 dòng lỗi".
- Leaving with unsaved values asks for confirmation (shared unsaved-changes guard).
- Below 640 px the table scrolls sideways inside its labelled region. A card per row for phones is a later
  refinement, once the sheet is used on site.

| Rejection `reason`    | Text under the row                                         |
| --------------------- | ---------------------------------------------------------- |
| `already_recorded`    | Đồng hồ đã có chỉ số kỳ này; tải lại và dùng Sửa           |
| `value_invalid`       | Chỉ số nhỏ hơn chỉ số trước                                |
| `date_invalid`        | Ngày ghi ngoài đợt ghi chỉ số hoặc trước chỉ số giao phòng |
| `meter_not_active`    | Đồng hồ đã ngừng hoặc đã được thay                         |
| `meter_not_found`     | Không còn đồng hồ này; tải lại bảng                        |
| `repeated_in_request` | Dòng bị trùng trong lần lưu                                |

**Sửa chỉ số** (open period, `billing.manage`) opens a dialog: the current value read-only, the new value,
the date (inside the window), the reason (required), and the consumption before → after. It creates a new
reading; the old one becomes superseded.

**Read-only cases.** A finalized period, or a user without `billing.manage`, sees values without inputs. A
date before the reading window disables entry with "Đợt ghi chỉ số mở từ 26/11".

### 6.3 Phí và chốt kỳ tab

**Summary tiles:** total of the arrears charges, Contracts in the period, Contracts already finalized, open
blockers.

**Blocker list** (only when there is one), grouped by Room then service as MG-04 9.2 asks, each with the
way out:

| Code              | Text                                                     | Fix                                             |
| ----------------- | -------------------------------------------------------- | ----------------------------------------------- |
| `missing_reading` | P101 · Điện: thiếu chỉ số cuối kỳ                        | Opens Ghi chỉ số filtered to P101               |
| `no_meter`        | P101 · Điện tính theo chỉ số nhưng phòng chưa có đồng hồ | **Thêm đồng hồ** dialog with the Room filled in |
| `no_version`      | P101 · Internet: bảng giá chưa có giá cho tháng 11/2026  | Link to the service detail                      |

**Contracts table:** Room, Contract code (link), total, state (**Đã chốt**, **Chưa chốt**, **Có n lỗi**).
A row expands to its charge lines:

| Column             | Content                                                                           |
| ------------------ | --------------------------------------------------------------------------------- |
| Dịch vụ            | Service name (joined from the services list by `serviceId`), code muted           |
| Cách tính          | Method label                                                                      |
| Số lượng × Đơn giá | e.g. "30 kWh × 3.500 đ", "12/30 ngày × 100.000 đ", "2 người·ngày …"               |
| Thành tiền         | VND, right-aligned, tabular figures                                               |
| Diễn giải          | The server `explanation`; metered lines list their segments ("100 → 130, 30 kWh") |

- A `quantity` line shows **Nhập số lượng** when no usage exists, and **Sửa** with the current quantity
  when one does (the Contract's `usages` give the id to correct, gap G1). Dialog: quantity (whole number ≥ 0), and a
  reason for a correction. `409 duplicate_resource` refreshes the tab.
- An ended Contract that is not final shows **Chốt riêng** (needs `billing.manage`; the Contract's `actualEndDate` says it ended, gap G2). Its dialog
  lists the Contract's charges and total and says the period finalization will not charge it again.

**Chốt kỳ dialog** ends with the shared **Sau khi xác nhận** panel: n Contracts and the total stored for
good; the period accepts no more reading, correction or quantity; price versions used are locked; move-in and
closure dated in this period are refused; invoices are created in the Invoices module (one line, "chưa có ở
bản này" until Stage 6). It sends the period `version`.

| Answer                     | UI                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------- |
| `200`                      | Close, refresh the period, the list and the charges, announce "Đã chốt kỳ 11/2026" |
| `409 lifecycle_conflict`   | Show the server message and refresh, so the task list shows what changed           |
| `409 concurrency_conflict` | "Kỳ vừa thay đổi" with **Tải lại**                                                 |

**Finalized period:** everything is read-only, the header shows "Đã chốt", the tiles keep their totals.

## 7. Meters

### 7.1 Meters list (SF-35)

Filters in the URL: code, Room, utility, status (Đang dùng, Ngừng dùng, Đã thay).
Columns: code (link), Room, utility, latest reading (value + unit, date muted), status chip. Server
pagination. Primary action **Thêm đồng hồ** (needs `billing.manage`).

### 7.2 Create dialog

| Field                    | Behaviour                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Phòng                    | Room picker over the Properties `room-reads` surface; an empty Property says to create Rooms first                                          |
| Loại                     | Option cards **Điện (kWh)** / **Nước (m³)**; a utility the Room already has an active Meter for is disabled with "Phòng đã có đồng hồ điện" |
| Mã đồng hồ               | Required; suggested as `<Room code>-D` or `<Room code>-N`, editable                                                                         |
| Số serial, Ghi chú       | Optional                                                                                                                                    |
| Ngày lắp, Chỉ số ban đầu | Date (default today) and a whole number; the dialog says that consumption counts from this reading                                          |

Footer: **Lưu và thêm tiếp** and **Thêm đồng hồ**, the consecutive-create pattern of the Room workspace.
After **Lưu và thêm tiếp** the dialog moves to the same Room's other utility when it has none, with its code
suggested and the reading focused, or clears the Room for the next one. Each Meter is its own request with
its own Idempotency-Key. Setting up 30 Rooms stays in one dialog.

### 7.3 Meter detail (SF-36)

Identity: code, utility, status chip, Room (link). Facts: serial, unit, note, and the replacement chain
("Thay cho …", "Đã được thay bằng …" as links). Page actions: **Thay đồng hồ** first, because a broken
Meter is the common reason to open the page, then **Sửa** (code, serial, note), and in the menu **Ngừng dùng**
or **Dùng lại**; all need `billing.manage`. A replaced Meter has none.

**Lịch sử chỉ số:** date, context (**Ban đầu**, **Định kỳ**, **Dọn vào**, **Trả phòng**, **Thay đồng hồ –
cũ**, **Thay đồng hồ – mới**), value, status. A corrected reading is struck through and marked **Đã sửa**;
the Meter detail does not carry the correction reason, which the reading sheet shows (F3).

**Thay đồng hồ dialog** (MG-04 9.2): one date and reason, then two columns side by side, **Đồng hồ cũ**
(final reading, at least the latest value) and **Đồng hồ mới** (code, serial, initial reading). The
consequence panel: the old Meter becomes **Đã thay**, the new one starts counting from its initial
reading, the period adds both.

**Ngừng sử dụng dialog:** reason. `409 lifecycle_conflict` (an open period still needs this Meter, or the
Room already has another active Meter of the utility when restarting) shows the server message.

### 7.4 Room detail section

A **Đồng hồ** section (needs `billing.read`): the Room's Meters with latest reading and status, links to
SF-36, and **Thêm đồng hồ** with the Room fixed (needs `billing.manage`).

## 8. Services and prices

### 8.1 Services list (SF-37)

Few rows, so a plain table without filters: service name and code, category (**Điện**, **Nước**,
**Khác**), timing of the default series (**Trả sau**, **Trả trước**), **Giá hiện tại** of the default series
("3.500 đ/kWh", "100.000 đ/phòng/tháng", "Đã bao gồm", "Không áp dụng", or "Chưa có giá" in the warning
colour), and the number of series. The current price is the `active` version with the latest start month not
after the current month, a display read of the list response. Primary action **Thêm dịch vụ**.

**Create dialog:** name, code, category (Điện and Nước disabled with a reason when the Property has one),
**Thời điểm thu** as two option cards with one line each ("Trả sau: tính theo kỳ, sau khi chốt" / "Trả trước:
thu cùng tiền phòng, chỉ dùng giá cố định"), series name prefilled "Giá chung". On `201` go to SF-38, where
the empty series says "Chưa có giá" with **Thêm giá**.

### 8.2 Service detail (SF-38)

Identity: name, code, category. Page actions: **Đổi tên**, **Thêm bảng giá**. Each series is one section:
name with chips (**Mặc định**, timing), its actions (**Đổi tên**, **Đặt làm mặc định**, **Thêm giá**) and a
versions table:

| Column     | Content                                                                      |
| ---------- | ---------------------------------------------------------------------------- |
| Từ tháng   | "11/2026"; the version in effect this month carries **Đang áp dụng**         |
| Cách tính  | Method label                                                                 |
| Giá        | Unit price or fixed amount with its unit, or "—"                             |
| Trạng thái | **Nháp** (neutral), **Đã duyệt** (success), **Đã hủy** (destructive surface) |
| Ghi chú    | Note                                                                         |

Row actions (need `billing.manage`): **Duyệt áp dụng** and **Sửa** for a draft, **Sửa** and **Hủy** for an
approved version. The service list does not say whether a finalized charge uses a version, so the actions stay
and the dialog shows the backend's `409 lifecycle_conflict` when the version is locked.

**Version dialog** (MG-04 9.2, fields follow the method):

| Field     | Shown for                                                                                                                                                                                                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Từ tháng  | always; month picker                                                                                                                                                                                                                                                                                                    |
| Cách tính | always; option cards limited by category and timing (DEC-091): Điện/Nước `metered_room`, `fixed_per_room`, `fixed_per_person`, `included`, `not_applicable`; Khác `fixed_per_room`, `fixed_per_person`, `quantity`, `included`, `not_applicable`; a prepaid series only the fixed ones, `included` and `not_applicable` |
| Đơn giá   | `metered_room` (đ/kWh or đ/m³), `quantity` (đ/lần)                                                                                                                                                                                                                                                                      |
| Số tiền   | `fixed_per_room` (đ/phòng/tháng), `fixed_per_person` (đ/người/tháng)                                                                                                                                                                                                                                                    |
| Ghi chú   | always, optional                                                                                                                                                                                                                                                                                                        |
| Lý do     | editing an approved version only, required                                                                                                                                                                                                                                                                              |

Footer: **Lưu nháp** and **Lưu và áp dụng** (O3). The second creates then publishes; if the publish fails the
draft stays and the row offers **Duyệt áp dụng**, and the notification says so. Publishing shows its effect:
"Từ 12/2026 mọi hợp đồng dùng bảng giá này tính 3.800 đ/kWh".

## 9. Contract detail additions

### 9.1 Dịch vụ tab (`dich-vu`)

Offered with `billing.read`. A month switcher (previous / next, default the current month) and one row per
service: service, series with **Mặc định** or **Riêng**, timing, price in effect, and **Không áp dụng** when
`applies` is false. Row action **Đổi** (needs `billing.manage`, Contract not ended or cancelled) opens a
dialog: **Từ tháng** (default the shown month), the choice as option cards (each series of the service
other than the default, **Không tính dịch vụ này**, and **Theo bảng giá mặc định (name)**, which follows
a later change of default where picking the default series would pin it), and the reason. Below the table, a collapsed **Lịch sử thay
đổi** lists the assignments. `409 lifecycle_conflict` (month already finalized) shows the server message.

### 9.2 Settlement card on an ended Contract

After closure the Contract's settlement needs its final utility charges. On the **Tổng quan** tab of an ended
Contract, a card **Điện nước khi trả phòng** finds the open period that contains the actual end date and
shows that Contract's charges from the period preview, with blockers and **Chốt phí trả phòng** (needs
`billing.manage`). Once finalized the same preview marks it **Đã chốt** with the stored amounts. When the
period is not open yet the card says so. The closure dialog closes onto this overview, so the card itself is
the next step; no extra message is added.

## 10. Permissions

| Capability                                                                                               | Owner | Manager | Cashier |
| -------------------------------------------------------------------------------------------------------- | ----- | ------- | ------- |
| `billing.read`: every list, detail, sheet, preview, finalized charges, Contract Dịch vụ tab, Room Meters | yes   | yes     | yes     |
| `billing.manage`: every write in this document                                                           | yes   | yes     | no      |

A Cashier sees the same screens with no input, no row action and no primary action. UI checks are for
experience only; each command re-checks authority before the write and the backend decides.

## 11. Errors and states

Branch on `ApiError` codes, never on text, as on Contracts:

| Code                           | Handling                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `validation_failed`            | Map `errors` keys to fields; unknown keys become a form-level message          |
| `forbidden`                    | Disable the action, explain, refresh the session capabilities                  |
| `resource_not_found`           | Not-found state for a detail; refresh the panel for a sub-resource             |
| `duplicate_resource`           | Meter code or service code taken: field error; usage already recorded: refresh |
| `lifecycle_conflict`           | Show the server message, refresh the affected detail                           |
| `concurrency_conflict`         | "Dữ liệu vừa thay đổi" with **Tải lại**, keeping the user's draft              |
| Network failure after a create | Unknown outcome: lock the dialog and replay with the same key                  |

Every list and tab has loading, empty, filtered-empty, error with retry, and forbidden states. No optimistic
update of money, readings or status.

## 12. Data layer

- **Feature** `features/billing/{api,components,hooks,lib}`; routes in `lib/api-routes.ts`; keys with
  `module: 'billing'`; a feature-local command hook on `useWriteCommand`, as in
  [new module](../architecture/new-module.md).
- The Contract service routes sit under `contracts`, so the OpenAPI drift check lists them with the
  contracts module, while Billing owns their adapter and schemas. Billing comes after Contracts, so the
  Contract page never imports it: `ContractDetail` takes a `related` slot that the app route fills with the
  Billing-owned `ContractServicesTab` and `ContractSettlement`. The Meter dialog reads Rooms through the
  properties `room-reads` surface.
- **Schemas:** strict Zod mirroring the backend contract; money is a whole number of VND formatted with
  `Intl.NumberFormat('vi-VN')`; dates are `YYYY-MM-DD` and months `YYYY-MM` strings, never shifted through
  `Date`; "today" comes from the app's business calendar.

| Command                             | Refresh                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| service, series, version writes     | services list, service detail, Contract Dịch vụ tabs                                    |
| Meter create, edit, status, replace | Meters list and detail, Room Meters, open reading sheets                                |
| open period                         | periods list                                                                            |
| readings, correction                | reading sheet, charges, Meter detail                                                    |
| usage                               | charges                                                                                 |
| finalize Contract or period         | periods list, reading sheet, charges, finalized charges, service detail (versions lock) |
| Contract assignment                 | Contract Dịch vụ tab, charges                                                           |

## 13. Backend gaps found while designing

| #   | Gap                                                               | Effect on the UI                                                 | Change made (2026-11-30)                                                                          |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| G1  | No route listed ServiceUsage, but correcting a usage needs its id | After a reload, a recorded quantity could not be corrected       | Each Contract of the charges response lists its official `usages` (`id`, `serviceId`, `quantity`) |
| G2  | A Contract in the charges response had no status or end date      | The UI could not tell which Contract may be finalized on its own | Each Contract of the charges response carries `actualEndDate` (null while it runs)                |

Both are additive response fields, recorded in the backend
[charge contract](../../../BHMS_Backend/docs/integration/billing/charge-contract.md) and the
`openapi-2026-11-30.json` snapshot.

## 14. Accessibility and responsive behaviour

- Every status is text first, colour second; utility icons carry a text label.
- Dialogs: labelled title, stable busy label, focus on the first invalid field, Escape blocked while saving.
- The reading grid is a table with one labelled input per row ("Chỉ số mới, P101, Điện"); errors are linked
  with `aria-describedby`; the saved count is announced politely.
- Below 640 px the grid and the charge table collapse to cards; tabs scroll; dialogs fill the width.
- Money and readings are right-aligned with tabular figures.

## 15. Text

All strings in `lib/i18n/locales/{vi,en}` under a `billing.*` namespace; Contract additions under
`contracts.*`. Statuses, contexts, methods, blocker and rejection codes are mapped from their API strings to
keys, never shown raw.

## 16. Evidence plan

- Component and MSW tests per surface for loading, empty, validation, forbidden, conflict and error.
- MSW scenarios: first-run setup; a reading batch with two rejected rows; a correction; a blocked period
  that clears after readings; finalizing an ended Contract and then the period without double charge; a
  Cashier read-only view.
- Drift tests: the billing schemas join the OpenAPI drift check.
- One live run against the real backend, recorded in `docs/evidence` apart from mock runs: create services
  and prices, install Meters, open a period, record readings, preview, close a Contract with handover
  readings and finalize it, then finalize the period.

## 17. Frontend slices

Each slice is one reviewable change with its own tests, in setup order:

| Slice | Scope                                                                                                                                             | Needs                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| F1    | Module available, path `/app/billing` (opens the services until F3 brings the periods); services list, create, detail, series and version dialogs | backend 5.2              |
| F2    | View tabs; Meters list, create with consecutive entry, detail, edit, replace, status; Room detail Meters section                                  | backend 5.1              |
| F3    | Periods list with current work card and first-run steps; open dialog; period frame; reading sheet with batch save and correction                  | backend 5.1              |
| F4    | Period tabs and task model; Phí và chốt kỳ tab: preview, blockers, usage dialogs, finalize Contract, finalize period                              | backend 5.3 with G1, G2  |
| F5    | Contract Dịch vụ tab; settlement card on ended Contracts; closure next-step message                                                               | backend 5.2, 5.3 with G2 |
| F6    | Live run and evidence                                                                                                                             | all above                |

## 18. Owner decisions

The owner approved this design on 2026-11-30 with these answers:

| #   | Question                                                                                     | Decision                                           |
| --- | -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| O1  | Rename the module path from `/app/meters` to `/app/billing`?                                 | Yes; the route was never available                 |
| O2  | One reading date per batch, or a date per row?                                               | One per batch; a different day is fixed with Sửa   |
| O3  | Offer **Lưu và áp dụng** in the version dialog (two writes)?                                 | Yes, with an honest partial outcome                |
| O4  | Show Meters that are not required in the sheet?                                              | Yes, muted as **Không bắt buộc**, still recordable |
| O5  | Put the settlement card on the ended Contract, or only the **Chốt riêng** row in the period? | Both; the card is where the user is after closure  |
| O6  | Fix the gaps G1 and G2 in the backend before F4?                                             | Yes; done, see section 13                          |
