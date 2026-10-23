# Audit date-time picker verification

Date: 2026-10-23.

## Analysis and implementation

Audit used native datetime-local fields. Shared InputField already provides
labels, errors and semantic styling, but the browser owns the calendar popup.
No existing shared calendar or calendar dependency was found.

Applied design-taste-frontend preservation guidance and ui-ux-pro-max date-format
and visible-focus guidance. Kept the operational density, ocean tokens, Inter,
existing radii and Lucide icons. Added no dependency or global provider.

Added shared controlled DateTimePicker with a Vietnamese Monday-first calendar,
month navigation, 24-hour time entry, keyboard day navigation and Radix dismissal /
focus restoration. Uses 44px controls and viewport-constrained scrolling.
Storybook includes controlled, error and disabled examples.

Audit supplies Asia/Ho_Chi_Minh for the empty calendar's initial date. Local values
remain YYYY-MM-DDTHH:mm strings; existing adapters own timezone conversion,
validation and the exclusive end boundary. Edits remain drafts until Apply.
Calendar date changes retain the entered time. Xong closes without submitting.
The editable datetime-local field is retained for direct entry, so its segmented
display still follows browser locale. Partial invalid popup time text is discarded
on blur, retaining the last valid value. Results/detail pages are unchanged.

## Verification

- Focused Vitest: 56 tests passed across picker, Audit filters and workflows.
  Covers leap-day and month transitions, time preservation/editing, disabled/error
  wiring, focus restoration and existing Audit conversion/request behavior.
- Changed-source ESLint passed; application and tooling type checks passed.
- Chromium/MSW: 19 journeys passed, including four new calendar cases at
  375/768/1024/1440px, containment, keyboard selection, focus restoration and
  draft-versus-applied URL behavior. Inspected mobile and desktop screenshots.
- Production TypeScript/Vite build passed (existing Browserslist advisory).
- Architecture boundaries: 38 checks passed. Production artifacts: 39 files passed.
- git diff --check passed.

An initial time-entry test exposed partial editing being overwritten by the native
time input. Popup time editing now has local text state and commits only valid
HH:mm values; the corrected focused run passed.

These are local/mock checks, not authenticated backend acceptance, full WCAG,
Firefox/Safari certification, hosted CI or deployment evidence. Existing staged
changes were preserved. No changes were staged or committed for this follow-up.


## Follow-up: complete calendar navigation and time selection (2026-10-23)

Supersedes the initial popup text-time field described above:

- Header month/year controls open 12-month and paged 12-year selection views.
  Browsing keeps the committed local date-time unchanged until day selection.
- Shared Radix Select controls offer all 24 hours and 60 minutes without rounding;
  main-field typing remains available. Selects are disabled until a date exists.
- Hôm nay preserves time; Bây giờ uses the current date and time. Both calculate
  the configured timezone at click time, including rollover across UTC midnight.
  Today has its own calendar marker and aria-current independent of selection.
- Added Shift+PageUp/PageDown for year jumps with leap-day clamping, using the
  [WAI-ARIA calendar interaction reference](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
  This is a non-modal Radix Popover; the APG modal example is guidance for grid
  interaction, not a claim of full modal or assistive-technology certification.
- Preserved explicit Apply, local-value/API adapters and existing design tokens.
  No new dependencies or API changes.

Focused checks: 58 tests across picker, Audit filters and workflows passed; the
corrected accessible-date-name assertion was rerun in the five-test picker suite.
Application/tooling type checks and changed-source ESLint passed.

Chromium/MSW: all 19 journeys passed on the expanded picker. The four viewport
cases now exercise direct year/month selection, leap-day selection, hour/minute
dropdowns, Today/Now shortcuts, containment, focus return and draft-only changes.
Reviewed mobile day/year screenshots. New screenshots include day/month/year
views at 375/768/1024/1440px under apps/test-results.

Final follow-up production build, production-artifact checks (39 files) and git diff --check passed. Existing Browserslist advisory remains.


## Follow-up: compact right-hand time panel (2026-10-23)

Reviewed production component documentation:
[Ant Design DatePicker](https://ant.design/components/date-picker/),
[Ant Design TimePicker](https://ant.design/components/time-picker/), and
[MUI X DateTimePicker](https://mui.com/x/react-date-pickers/date-time-picker/).
Adapted separate calendar/time views and bounded time selection to BHMS tokens;
no Ant Design/MUI dependency was installed.

- Desktop popup capped at 468px, calendar left, 8rem time panel right. Replaced the
  bottom time dropdown row with two independently scrollable hour/minute lists,
  capped at 264px, keeping labels above and one shared footer below.
- Below sm, Ngày/Giờ tabs show one panel at a time. This keeps the calendar's
  touch targets and avoids horizontal overflow. Tab changes retain values;
  selecting Today returns to date view. Popup remains constrained to available
  viewport height and width.
- Time lists expose single-select listbox/option semantics, keyboard selection,
  selected-value visibility and disabled state before a date is chosen. Arrow,
  Home/End and PageUp/PageDown clamp within hour/minute ranges without rollover.
- Preserved month/year views, Today/Now timezone semantics, focus restoration,
  direct typing, explicit Audit Apply and API values.

Focused Vitest: 59 tests passed across picker, filters and Audit workflows.
Changed-source ESLint passed. Expanded browser checks assert right-hand geometry
on desktop, Date/Time panel switching on mobile and bounded time-list height.
