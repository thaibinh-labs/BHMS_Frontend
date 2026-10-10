# Remaining page surfaces: implementation and verification

Date: 2026-10-10. Scope: PS-400–PS-406, SF-12–SF-26.
Previous Access implementation committed as `6deb486`
(`feat(access): unify access page and editor patterns`).
This implementation remains in the working tree. All checks below passed.

## Delivered behavior

- Audit uses one fluid PageShell with module title, Home link and contextual
  scope. Administration authorization still runs before the unavailable content.
  Neither authorized nor denied branches request Audit history.
- All six operational module entries use PageShell and the existing unavailable
  state. Active staff can still discover the placeholders according to the route
  policy. No business data, dashboard aggregation or new feature is introduced.
- Users, Access and Audit guards share one PageShell for session/context loading,
  inactive accounts, empty discovery, discovery failure/retry and capability
  denial. Module identity remains stable across guard states. Privileged children
  mount only after authorization and then own the sole page shell themselves.
- Login retains AuthLayout, one labelled main/h1, existing branding and its 28rem
  form width within the narrow policy. The form owns the single mock warning.
  Session loading has an explicit status. Login validation, retained credentials
  on failed login, pending suppression and safe return URLs are unchanged.
- RecoveryLayout supplies a narrow standalone main, browser title and focused
  h1 for startup, protected-session loading, 404 and full render/provider/router
  failures. It requires no app, session, Property, Query or router provider.
  Startup retry and safe reference codes remain intact. The catch-all stays
  outside AppRoot and offers a keyboard-accessible link back through login.
- Security dialogs use DialogFooter, readable target/effect descriptions,
  responsive labels, stable busy action names, persistent blocked guidance and
  disabled close controls. Actual handler guards remain authoritative. Account
  lifecycle/reset descriptions include the target UUID; activation uses a normal
  primary action, while deactivation/reset remain destructive confirmations.
  Checking the confirmation itself now counts as a draft.
- Password attempts and accepted discard still clear credentials. Pending
  operations block Cancel, close, Escape and outside dismissal. Revision conflicts
  still require explicit recovery. Own-password and account dialogs return focus
  to their initiating control. Discard initially focuses Stay; closing an
  underlying dialog waits until the discard focus scope has released.
- Member removal and role deactivation keep their scoped target/effect and
  separate command semantics. Shared busy spinners are decorative; Button retains
  its exact action name and exposes progress through `aria-busy`.
- Mobile navigation has a named dialog and description. Sheet, account menu and
  Property popup retain existing scope/navigation policy and focus return. Root
  `/` and authenticated-login redirects remain no-content exceptions; overlays
  receive no PageShell or extra main/h1.
- No production page imports PageContainer. Its implementation/export and
  compatibility tests/stories remain until the planned completion cleanup.
  ESLint's old-page allowlist now contains only those compatibility files.

## Overlay dependency correction

Browser verification exposed separate focus stacks: direct Radix Dialog was
1.0.5 while AlertDialog already used Dialog 1.1.23. Dialog and AlertDialog are now
pinned to 1.1.23 so their modal focus scopes share one owner.

The account menu also used a separate `aria-hidden` 1.2.4 instance while the
dialogs used 1.2.6. Their independent counters could leave the header hidden from
assistive technology after menu → password → Stay → discard. A narrow Yarn
resolution selects one 1.2.6 instance for both compatible dependency ranges.
No manually removed `aria-hidden` attributes or disabled focus traps mask this
issue. Preserve these constraints when upgrading overlay dependencies together.

## Verification

Final results from the frozen-source run are recorded below. Commands execute in
`apps`, with serial MSW unit tests and separate application/Storybook hosts.

| Check               | Command / coverage                                                                                                              | Result                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Type checking       | `yarn check-types`                                                                                                              | Passed                                            |
| Lint                | `yarn lint`                                                                                                                     | Passed                                            |
| Unit/integration    | `yarn vitest run --maxWorkers=1 --minWorkers=1`                                                                                 | 405 tests / 42 files passed                       |
| Application browser | `remaining-surfaces`, `application-shell`, `administration-foundation`, `users-workflows`, `access-patterns`, `users-workspace` | 61 passed in Edge/Chromium                        |
| Application build   | `yarn build`                                                                                                                    | Passed                                            |
| Storybook build     | `yarn build-storybook`                                                                                                          | Passed                                            |
| Storybook browser   | `shared-components`, `page-system`, `administration-state`                                                                      | 8 passed, separate host on port 6007              |
| Documentation       | Local links, unique task IDs, counts, surface coverage and `git diff --check`                                                   | Passed; 43/60 tasks, all 26 current surfaces Done |

The Storybook run used a temporary configuration derived from the repository
configuration, changing only the preview port/base URL and absolute working/test
paths. Port 6006 was occupied by an existing process; it was left running.

Non-blocking warnings remain: existing React act/description warnings in tests,
Browserslist metadata, bundle size, and Storybook addon/CJS/font/eval warnings.
No production limits, backend configuration or unrelated dependencies changed.

The new guard test covers all three administration modules across loading,
inactive, contextual error/empty/loading/denied and authorized-child branches,
including one module h1/title and zero child-action flashes. Startup/render
tests assert recovery landmarks, heading focus, title, safe errors and retry.
Protected-session restoration proves the protected child stays absent.

New browser journeys cover every unavailable module at 320/768/1440px, root and
standalone 404 at those widths, global/Property/denied Audit, zero history requests,
Property popup focus, pending dismissal locks, secret clearing, stable busy names,
confirmation-only drafts and discard/trigger focus. Existing journeys cover
375/768/1024/1440px shell behavior, reduced viewport reflow, membership removal,
role lifecycle and independent Account/Access recovery. Storybook independently
checks Button/Dialog focus, the mobile sheet, state surfaces and page foundations.

## Corrections found during verification

- Old shell browser assertions used the legacy `Breadcrumb` label. They now use
  PageBreadcrumb's `Đường dẫn trang` accessible name.
- Old pending-button unit assertions expected an announced `Loading` image.
  They now require a stable button name, busy state and decorative spinner.
- A source edit during an active Vite/MSW journey caused a reload and session
  reset. Final browser verification freezes source files throughout the run.
- The synthetic pending-response gate registers its release listener before
  requests begin, avoiding a lost event during actor preflight.

## Evidence boundary and remaining work

All API journeys use synthetic MSW fixtures. They do not prove live Identity,
authorization, audit persistence, backend concurrency or deployment behavior.
Viewport checks are reflow evidence, not a claim of every browser zoom/AT mode.
No production Settings, Static Content, Dashboard data or bulk commands are added.
PS-5 future examples/enforcement and PS-6 final acceptance/cleanup remain pending.
Historical verification records retain their original tested scope.

The plan is now version 1.4: PS-400–PS-406 complete with EV-008. There are
43/60 completed tracked tasks; PS-5/PS-6 and FP-01–FP-04 remain pending.
