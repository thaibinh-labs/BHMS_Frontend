# Page patterns

How a screen is put together. Visual rules are in [DESIGN](../DESIGN.md), list filters in the
[filter pattern](filter-pattern.md).

## Page structure

```mermaid
flowchart TD
    A[AppShell: navigation and main] --> P[PageShell]
    P --> B[Breadcrumbs and page actions]
    P --> H[One h1]
    P --> C[Sections, filters, results]
    P --> F[One footer per form]
```

- `PageShell` sets the title, breadcrumbs, width and actions. Features do not repeat them.
- Routes are declared in [page-catalog.ts](../../apps/src/app/page-catalog.ts) and
  [route-catalog.ts](../../apps/src/app/route-catalog.ts).
- Login and full-page failures use their own layouts (`AuthLayout`, `RecoveryLayout`).

| Pattern | Width | Holds |
| --- | --- | --- |
| `list` | fluid | Create action, filters, table, pagination; keeps its state on return |
| `detail` | wide | Status and read-only facts; dialogs or a separate page to edit |
| `form`, `wizard` | narrow | Visible labels, inline errors, one footer |
| `settings` | wide | Sections that save independently |
| `content` | prose | Text |
| `dashboard` | fluid | Charts through `components/charts` only |
| `state` | fluid | Loading, empty, no match, forbidden, error, with a next step |

A read view shows text, not disabled inputs. A wide table scrolls inside its own region; the page
never scrolls sideways. Do not filter only the loaded page and present it as search.

## Actions

| Scope | Place |
| --- | --- |
| Page | Breadcrumb row |
| Content | Beside the results it affects |
| Item | On the row or record |
| Form | Sticky footer, or the dialog footer |

At most one primary action per scope. Secondary actions overflow into a menu. The UI hides what
the user may not do, but the backend decides.

## Buttons

Use the one `Button` component; `className` is for layout only.

- `primary` is the main action, then `secondary`, `tertiary` and `link`. `tone="danger"` marks
  delete or end.
- Take verbs and icons from `actionDefinitions`, for example `<Button action="create" />`.
- Tạo makes a record, Thêm adds a child, Sửa edits, Lưu saves, Xóa deletes, Gỡ unlinks, Đổi
  changes a value. Đóng dismisses a dialog; Hủy always names what it cancels.
- A button that opens a form names the thing ("Tạo người thuê"); a button inside it does not.
- Icon-only buttons need an `aria-label`.

## Forms

- Unchanged edit forms disable Save and send nothing.
- A background refresh never overwrites a draft. On a stale version, keep the draft, block saving
  and let the user reload.
- Never resend a create whose outcome is unknown.
- While saving, block repeat clicks and dismissal.
- Focus the first invalid field. Confirm consequential actions with their effect.
- Passwords never go into URLs, logs or browser storage.

## Dialogs

`FormDialog` takes a size from its content; features never set widths.

| Size | Use for |
| --- | --- |
| `sm` | Confirm, optionally with a reason |
| `md` | 1 to 4 fields |
| `lg` | Inputs with their consequences beside them (`FormDialogColumns`, `DialogAside`) |
| `xl` | Picking from a table |

Move to a page when the work needs more than one screen, has steps to resume, or would open a
second form dialog. The Storybook stories under `UI/Dialog recipes` are the starting points.

| Message | Shown with | Where |
| --- | --- | --- |
| One field is wrong | `FieldError` | Under the field |
| Fields are wrong together | The total line | On the total |
| Precondition or consequence | `ImpactNote` or a compact `Alert` | By the inputs |
| Save or load failed | `WriteProblem` or `Alert` with a retry | End of the dialog or top of the page |

`dialog-layout.test.ts` and `button-usage.test.ts` enforce these rules.

## Accessibility

Use the shared Radix and React Hook Form parts: visible focus, focus return, 44px targets,
reduced motion, and Vietnamese copy. Check 375px width and 200% zoom.
