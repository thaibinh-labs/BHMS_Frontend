# Shared operation feedback

Use the existing notification system for transient operation results. Do not
render local success/error banners or trigger notifications from presentation
components.

## Reporters

- `notify({ type, title, message?, actorId?, resource? })` handles explicit
  success, warning, and informational outcomes.
- `notifyApiError(error, context?)` uses normalized error kinds/codes and safe
  selected-language copy. Raw server `title`/`detail` are not displayed. Validation field
  messages remain available. A correlation ID is appended as "Reference: …" so
  support can trace the failure (ADR-005); it does not defeat semantic deduplication.
- `handleSubmitWithFeedback(form, onValid, context?)` reports invalid submits
  once, focuses the first invalid field, and retains normal React Hook Form
  validation. `reportInvalidForm` also handles application-level validation.
- `useOperationFeedback({ actorId, resource, refresh })` separates a failed write
  (`fail`) from a committed write (`afterSave`). A rejected post-save refresh
  produces one saved-with-warning outcome, never a failed-write result. Keep
  recovery controls available while `refreshFailed` is true; call `recover` for
  explicit refresh without resending the mutation.

Pass an actor ID and stable operation/resource identity for private feedback.
The queue survives same-user navigation and access-version updates, but old
actor-owned notifications are removed on logout or account replacement.

## Queries and reporting ownership

`createAppQueryClient` reports active query failures only after configured read
retries finish. Cancellation, obsolete actor/revision results, inactive fetches,
and `meta: { feedback: 'silent' }` fallback probes are excluded.

Wrap post-save refreshes or other aggregate reads in
`withQueryFeedbackOwner(client, predicate, run)` and report their aggregate
outcome at the operation boundary. The predicate must identify only the queries
owned by that operation. This avoids duplicate query-error and operation-result
toasts. Do not automatically retry writes.

Use `invalidateQueriesAndWait` when refreshing multiple queries: it waits for all
reads to settle and ignores expected cancellations. A cancelled child read must
not turn a committed save into a warning or end reporting ownership before a
later, genuinely failed read completes.

Editor conflict reloads use `refetchQueryData`: failed refetches can contain old
cached data, which must not replace the user's draft or clear recovery controls.

## Notification lifetime and recovery

The top-right viewport shows three notifications; additional items wait in
strict FIFO order. Each receives 3,000 visible, active milliseconds. Hover,
keyboard focus, and hidden tabs pause the remaining duration. The bottom border
tracks the same clock, including when reduced motion is preferred; hover/focus
pauses still freeze it at the correct remaining time. Duplicates in either list
do not restart a timer or add another item.

Expiry and progress use the same monotonic `performance.now()` clock. An
independent timeout handles expiry, while `requestAnimationFrame` paints the
border using `scaleX` without React renders or a Web Animations dependency.
Pauses preserve elapsed time; visibility is resynchronized after listener
registration, window focus, and page restoration. Close remains available while
paused, cancels pending work, and shares the once-only dismissal path with expiry.
Storybook examples remove dismissed notifications and offer a show-again button.

Toast expiry never removes field errors, retry controls, conflict reload/draft
guards, or blocking page states. RoleEditor retains its notification-only
validation presentation, but its reload control remains persistent. New toasts
do not steal focus, and error emphasis never changes FIFO order.

## Verification

Unit tests cover queue/session scope, active-time lifecycle, reduced motion,
StrictMode, focus, terminal query failures, reporting ownership, and committed
write outcomes. Access/auth integration and mock browser tests verify the actual
editor flow. These checks do not establish live backend authorization behavior.

Notification browser regressions cover progress before interaction, hover
pause/resume, expiry, reduced motion, and pointer/keyboard Close in both app and
Storybook. Embedded-preview acceptance must also be checked in the Codex browser;
Edge or jsdom results alone do not establish embedded-host behavior.

The 2026-10-08 Codex embedded-preview check reported
`prefers-reduced-motion: reduce` in both app and Storybook. The progress bar must
still track the countdown in this environment; reduced motion continues to
shorten other motion effects across the interface.
