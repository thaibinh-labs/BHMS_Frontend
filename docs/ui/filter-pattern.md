# Filter pattern

One layout for the filters of every list, part of the [page patterns](page-pattern-handbook.md).
Filters live in the URL, and changing one returns to page 1.

## Visibility

Primary fields are always visible, because some lists open with a default filter and staff search
by room, recipient or month all day. Rarely used fields sit in a collapsed section that opens when
one has a value. Below 640px only the first field and a "Filters (n)" button show.

## Layout

```
[ primary 1 ][ primary 2 ][ primary 3 ][ primary 4 ]    at most four, one row on desktop
[ secondary fields, collapsed by default ]               opens by itself when one has a value
Advanced filters (2) ▾                  [ Clear filters ] [ Search ]
```

- **Columns:** at most four. The count drops as the content area narrows, measured on the content
  area and not the window, because the sidebar changes its width. A cell is at least 13 rem wide.
  A field added later flows to the next cell with no CSS change.
- **Range fields** (date, amount) are one field that spans two columns and keeps its two URL
  parameters (`dueFrom` and `dueTo`, not a combined value).
- **Footer line:** the advanced toggle (with the count of secondary filters in use) on the left,
  the clear and search buttons on the right. The buttons never depend on a cell width, so they
  cannot wrap. Every screen uses this line, including those with two or three fields.
- **Sizes:** one label style, one control and button height of 44 px, one label for the clear
  button: "Clear filters".
- **Defaults** belong in the primary fields so they stay visible.

## When a filter applies

| Case                                                                                | Mode                                        | Screens                                                        |
| ----------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| Up to three fields, all cheap to change (a choice or a short text)                  | Instantly; text waits for a pause in typing | Users, Properties, Rooms                                       |
| Four or more fields, free text next to other fields, or a field kept out of the URL | Search button                               | Invoices, Payments, Debt, Contracts, Deposits, Meters, Tenants |
| Audit log                                                                           | Instantly, with its chips and count badge   | Audit log (the reference for the collapsible section)          |

Pressing Enter in any field of a button-driven form submits it. Clearing filters shows everything,
including a screen that has a default filter.

## Fields per screen

| Screen               | Primary (at most four)                         | Secondary (collapsed)             |
| -------------------- | ---------------------------------------------- | --------------------------------- |
| Invoices             | Room, recipient, month, status                 | Invoice code, due date range      |
| Payments             | Code, payment date range (two columns), status | Method, allocation                |
| Debt                 | Room, recipient, overdue                       | Due date range, amount owed range |
| Contracts            | Code, room, status, holder name                | Start date range                  |
| Deposits             | Room, status, method                           | Collected date range              |
| Meters               | Code, room, utility, status                    | None                              |
| Tenants, tenant link | Name, phone, document number                   | None                              |

The split follows expected use; revisit it when usage data exists.

## Components

All in `components/data-display`.

| Component     | Role                                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FilterBar`   | The search form: grid, collapsible section, footer line. Accepts any form props (the tenant form needs the Vietnamese IME composition handlers) and the error line under a field. |
| `FilterField` | A label above a 44 px control. Replaces `FilterSelect`, `MonthSelect`, `SearchField` and the hand-written label and input blocks.                                                 |
| `FilterRange` | A from and to pair as one field over two columns.                                                                                                                                 |

## Rules

- A list uses `FilterBar`; it does not write `role="search"` itself. A usage test enforces this
  for `features/**`.
- Instant-apply screens use the same label style and 44 px controls, and the same clear button
  label.
- The tenant search clears with "Clear filters" like the others; it searches by itself after a
  pause as well as on submit.
