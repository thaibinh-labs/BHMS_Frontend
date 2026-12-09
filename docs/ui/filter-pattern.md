# Filter pattern

**Status:** Design agreed 2026-12-09. Not yet implemented; the current code is described under
[Current state](#current-state).

One contract for the filters of every list: which fields are always visible, how many columns they
use, where the buttons go, and when a filter applies. It adds to the
[page-pattern handbook](page-pattern-handbook.md); URL ownership stays in the
[operational UI contracts](operational-ui-contracts.md).

## Problem

Twelve screens build their own filter block. Four layouts, two apply modes, and different label
sizes, control heights (40 or 44 px), clear-button labels and button positions result.

- The invoice, payment, debt, contract and deposit lists put the search and clear buttons in one
  grid cell, a quarter of the form wide. When two buttons do not fit, the clear button wraps and the
  row grows. The tenant and meter lists did not show it because their buttons sit in a row of their
  own or in a wrapping flex row.
- Forms of six or seven fields always take three rows, although people use two or three of them.
- A date or amount range takes two cells for one condition.
- Only the audit log already has a collapsed section for rarely used fields, with a count badge.

## Current state

| Screen               | Fields                                                            | Applies       | Layout                                  |
| -------------------- | ----------------------------------------------------------------- | ------------- | --------------------------------------- |
| Invoices             | 7: code, room, recipient, month, status, due from, due to         | Search button | 4-column grid                           |
| Payments             | 6: code, paid from, paid to, method, status, allocation           | Search button | 4-column grid                           |
| Debt                 | 7: room, recipient, overdue, due from, due to, owed from, owed to | Search button | 4-column grid                           |
| Contracts            | 6: code, room, status, start from, start to, holder name          | Search button | 4-column grid                           |
| Deposits             | 6: code, room, status, method, collected from, collected to       | Search button | 4-column grid                           |
| Meters               | 4: code, room, utility, status                                    | Search button | 4-column grid, buttons on their own row |
| Tenants, tenant link | 2 or 3: name, phone, document number                              | Search button | Wrapping flex row                       |
| Users                | 2: search, property                                               | Instantly     | Flex group                              |
| Properties           | 2: search, status                                                 | Instantly     | Compact bar                             |
| Rooms                | 3 and removable chips                                             | Instantly     | 5-column grid                           |
| Audit log            | 3, and 5 under "Advanced filters"                                 | Instantly     | 4-column grid, collapsible section      |

`OperationalFilters` is exported and has a story and a test, but no screen uses it.

## Visibility

Primary fields are always visible on desktop. Secondary fields sit in a collapsed section.
Hiding every filter was rejected:

- Some lists open with a default filter (this month, paid since the first of the month). A hidden
  filter leaves a list that looks incomplete for no visible reason.
- Cashiers and managers look up by room, recipient or month all day; hiding costs one click per
  lookup.
- Most of the fields in the large forms (ranges, method, allocation) are rarely used, so folding
  them away removes the clutter without hiding the common path.

On screens narrower than 640 px only the first field and a "Filters (n)" button show; the button
opens the rest in the same collapsible section. No separate sheet or drawer.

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
| Deposits             | Code, room, status                             | Method, collected date range      |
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

The collapsible section reuses the audit log's behavior: a toggle with an `aria-expanded` count
badge, open when a hidden field has a value.

## Rules

- A list uses `FilterBar`; it does not write `role="search"` itself. A layout test enforces this
  for `features/**`.
- Instant-apply screens use `FilterField` for labels and height, and the same clear button.
- Remove `OperationalFilters` with its story and test.

## Rollout

1. Build the three components with tests.
2. Move the seven button-driven screens; their page tests stay as they are, except the tenant
   clear-button label.
3. Give the instant-apply screens `FilterField` and the common clear button.
4. Remove `OperationalFilters`; add the layout test; update the
   [contract and deposit UI design](contract-deposit-ui-design.md) filter paragraph.

Each step is one commit.
