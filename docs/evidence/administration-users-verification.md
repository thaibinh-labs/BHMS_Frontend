# D2 — Users implementation and verification

Date: 2026-10-09. Scope: US-01–US-06 in the
[administration plan](../implementation/plans/administration-modules-plan.md). Frontend implementation is
complete; authenticated live acceptance remains blocked. D3 and deferred APIs
remain outside this slice.

## Implemented behavior

| Workflow | Implementation |
| --- | --- |
| US-01 | Global server-searched/paginated account list, without per-row detail requests; account detail exposes immutable login, status, Owner, assignment identifiers, nullable metadata, and a separate access-editor link. Validated list return locations retain search/page. |
| US-02 | Four steps: profile, credentials, initial access, review/reason. Property discovery remains paginated; role lookup is per selected Property. Protected/inactive/wrong-Property roles are excluded; every assignment must provide `property.read`. Submit rechecks roles and sends one create POST. Duplicate login returns to the field; unknown outcomes block replay and offer a separate email search. |
| US-03 | Display-name semantic comparison ignores reason-only changes and guards the actual submit path. Loaded revision is retained across background reads; explicit reload replaces the snapshot. Own-profile edits remain allowed. A committed save stays successful when follow-up refresh fails. |
| US-04 | Separate status commands with reason and action-specific confirmation. Self changes are absent. Account deactivation preserves assignments; reactivation never reconstructs removed access. Backend last-Owner/readability failures stay distinct from stale revisions and offer separate access repair. |
| US-05 | Reset another account with confirmation/reason; inactive targets remain inactive. Secrets clear after a completed attempt or dismissal. Session revocation is explained without claiming email delivery or temporary-password behavior. |
| US-06 | Account-menu dialog for every active actor, including actors without administration or Property options. Uses an explicitly loaded actor revision, handles password field errors and 429, and never substitutes a new revision on stale retry. Success consumes 204, cancels/clears queries and tokens locally, and routes to login with a password-changed message. |

Global writes revalidate actor authority immediately before the command. Client
checks explain policy; the server remains authoritative. Account workflows do
not derive authorization from role names or selected-Property capability unions.

Credential inputs exist only in component state and transient request execution.
They never enter mutation history, query data, notifications, review markup, or
persistent storage. Requests have no automatic command retry beyond the existing
single HTTP authentication recovery. MSW starts quietly; credential browser tests
disable traces, automatic screenshots, and video, and use synthetic inputs only.
Explicit responsive screenshots are taken only with no password fields populated.
Closing a dirty credential dialog uses the shared discard confirmation; staying
retains the draft, while confirmed discard clears credentials. Empty dialogs
close without prompting, and pending commands cannot be dismissed.

Shared changes are limited to an account-menu action/focus slot in AppShell,
local session ending with a password-changed reason, unique permission-picker
IDs for multiple onboarding rows, and returning the selected Property label from
the existing picker. A pending token refresh cannot restore credentials after
local session cleanup; focused deferred-response tests cover this race. Application
composition owns the password feature.
The shared discard guard has an opt-in `afterDialogClose` continuation for
credential dialogs, allowing the confirmation to release its modal pointer/focus
lock before the parent dialog unmounts. Existing guard callers keep their timing.

## Feedback correction (2026-10-09)

Users forms/dialogs now render local validation only below the related input or
assignment group. The first invalid field receives focus, with labelled error
associations; no validation summary or local-validation notification is added.
`UserErrors` and the separate `CommandError` panel have been removed.

API outcomes use the existing notification helpers at the request boundary:
`notifyApiError` / `normalizeFeedbackError` for failures, `useOperationFeedback`
for committed-save/refresh outcomes, and `notify` for the explicit unknown-create
warning and password-change success. Server field errors still appear beside
their inputs. Reload, access repair, and account lookup remain available after
notification dismissal. Password success feedback survives local session ending;
the login form no longer duplicates it in a status banner.

The existing `FieldError` renderer was moved into shared form UI and re-exported
for Access callers. Users reuses that renderer, shared labels/inputs, and the
focus fallback extracted from `form-feedback`; no new notification store or
competing API-feedback lifecycle was introduced. Credential commands remain
transient and retain their existing authority/revision/retry safeguards.

## Verification

Commands run from `apps`, with serial test workers:

| Check | Result |
| --- | --- |
| `yarn check-types` | Passed |
| `yarn lint` | Passed |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | 356 passed across 39 files after the feedback correction |
| `yarn build` | Passed |
| `yarn build-storybook` | Passed |
| Earlier D2 baseline full app Playwright suite, port 3013 | 50 passed / 1 failed out of 51; all nine D2 scenarios passed |
| Earlier D2 baseline Users + notification Playwright rerun | 13 passed / 1 failed out of 14; all nine D2 scenarios passed again after the credential reload guard change |
| Feedback correction Users + administration foundation + role-layout browser checks | 21 passed, including all nine Users journeys and inline-only validation at 375/768/1440px |
| Storybook `shared-components.spec.ts` + `administration-state.spec.ts` | 4 passed |
| `git diff --check` | Passed |

The outstanding browser failure is the existing login notification test
`notification-lifecycle.spec.ts:26`: after hover pause and pointer exit, the toast
remains present beyond the 3500ms expiry assertion. It repeated in the focused
rerun. Notification implementation/tests were not changed or weakened for D2;
this remains a separate regression follow-up, so the full browser gate is not
green. Access, administration foundation, shell, role layout, and Users scenarios
all passed in the full run.
That full run preceded the feedback correction. Notification lifetime code/tests
are unchanged; the notification expiry scenario was not rerun for this correction.

Existing non-fatal warnings remain: React test `act` warnings, outdated
Browserslist data, large bundles, missing optional Storybook interactions addon
and font asset, and Storybook/Vite dependency deprecations/eval warnings.

Focused component coverage includes semantic zero-write submissions, background
draft retention, revision conflict without replay, access repair, committed-save
refresh failure, duplicate login, unknown create outcome, Retry-After/secret
cleanup, password change without administration/Property options, and guarded
explicit credential reload with zero extra writes. Navigation
tests reject external or cross-module list return URLs.
Correction coverage additionally checks inline-only local validation, invalid-field
focus, zero local-validation writes/notifications, one API-result notification,
and credential-free feedback/cache state.

MSW browser journeys cover account discovery/profile, stale recovery, lifecycle,
inactive reset, self-profile restrictions, per-Property staff onboarding with one
POST and secret-free review, and wrong-password-to-204 login recovery. Responsive
checks cover 375/768/1440px, invalid-field focus and inline messages, dialog focus return,
guarded navigation, and a 720px CSS viewport as a 200% reflow approximation.
This is not native browser zoom evidence.

## Evidence limits

No `BHMS_E2E_*` credentials or dedicated dataset are configured in this shell.
Authenticated live account/status/password journeys were not attempted against
non-disposable accounts. Backend functional/integration suites were not run in
this frontend slice. Mock results establish UI behavior only; they do not prove
deployed Identity strength/token revocation, audit rollback, PostgreSQL concurrency,
or backend authorization. These remain D4/D5/live release gates.

No backend source, contract shape, schema, migration, production rate limit, or
protected Owner policy was changed. Audit remains unavailable. The provisional
protected Owner role preference belongs to D3 and was not reopened here.
