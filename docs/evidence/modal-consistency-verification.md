# Modal consistency verification

Date: 2026-10-27.

## Scope and decisions

The user confirmed that immediate dismissal applies to modals, while full-page
navigation/context-switch guards remain. Pending saves continue to block Cancel,
X, Escape and outside dismissal. Business-action confirmations remain separate
from draft-discard confirmations.

| Surface | Audit and implementation |
| --- | --- |
| Users: own password, administrative password reset, account lifecycle | Shared `FormDialog` frame/body/footer; immediate idle dismissal, explicit secret clearing and clean remount. Own password retains current-password validation and mandatory login after success. Administrative reset retains reason, confirmation, authority and revision checks. |
| Users: password form loading/failure | Same frame and dismissal/focus policy; canceled dynamic imports cannot open late. Loading-to-form handoff does not restore focus outside the new modal. Explicit page reload retains page draft protection. |
| Users: onboarding Property replacement | Shared dismissible frame with `alertdialog` semantics; cancellation keeps the original assignment. Existing business confirmation remains. |
| Access: Owner conversion, assignment/member removal and related confirmations | Shared frame with `alertdialog` semantics, Cancel before Confirm, focus return and busy blocking. No grant/ceiling/authority policy changed. |
| Properties: Property, Building and Floor create/edit/lifecycle | Existing feature wrapper composes the shared frame/body. Idle lifecycle dismissal now follows create/edit behavior without requesting draft confirmation. Modals unmount and re-open from fresh accepted data. Full-page forms retain their guards. |
| Audit: historical permission sheet; shell mobile navigation | Inspected read-only/native Sheet surfaces; already dismiss through their existing X/Escape/outside behavior and hold no editable modal form. Kept their purpose-specific layouts. |
| Shared reference-only ConfirmationDialog/FormDrawer/FormSheet | Inspected native dismissal and child unmount behavior. Standardized ConfirmationDialog Cancel/Confirm ordering; no speculative feature consumers added. |

## Reuse and presentation

- `components/ui/dialog/form-dialog.tsx` owns spacing, scroll bounds, dismissal,
  accessible titles/descriptions and focus restoration. Feature owners retain
  state, reset and mutation policy. Hierarchy width remains capped at 768px;
  password forms use the existing standard dialog width.
- `features/users/components/password-fields.tsx` shares the new-password and
  confirmation presentation between own-password and administrative reset.
- All production password inputs use the existing `PasswordField` visibility
  mechanism, including login and onboarding. Forwarded refs preserve RHF focus.
  Visibility buttons retain explicit names, pressed state and `type="button"`.
- Password fields omit empty reserved error rows. Actual errors retain associated
  IDs, invalid state and first-invalid focus. Other InputField consumers retain
  their existing reserved error spacing by default.
- User Detail omits creation/update metadata and redundant session-effect prose.
  Concise login consequences, self-protection, validation and actionable feedback
  remain visible. API response fields and all endpoint/payload contracts remain.
- No dependencies, global stores or business-policy abstractions were added.

## Verification

| Check | Result |
| --- | --- |
| `yarn check-types` | Application and tooling passed on final sources. |
| `yarn lint` | Passed, zero errors. Existing and scenario-matrix Playwright warnings remain nonblocking. Subsequent targeted ESLint also passed. |
| `yarn --cwd apps check-boundaries` | 40 checks passed. |
| `yarn test:ci` | Exercised all 895 tests in 83 files: 890 passed initially. The five initial failures passed in the focused rerun described below. |
| Focused unit rerun | Six selected checks passed, including all five initial failures. Three hierarchy focus assertions now await the restoration frame; an existing new-user heading expectation now matches `Thiết lập tài khoản`. The Audit timeout passed unchanged. The remaining selected case was already passing. |
| PasswordField unit tests | Both checks passed again with a provider-free test host: visibility does not submit or alter input, refs/errors remain connected, and disabled fields disable visibility. |
| Application browser checks | Initial Users/workspace/modal/hierarchy run: 33 of 35 passed. A stable rerun of the complete ten-case modal/hierarchy set passed all ten, covering both interrupted cases. The added Access confirmation test passed. Total: 36 distinct scenarios verified across runs. |
| `yarn build` | Passed. |
| `yarn --cwd apps check-production` | Passed, 42 production files checked. |
| `yarn --cwd apps build-storybook --quiet` | Passed with nonblocking dependency/font/chunk warnings. |
| Storybook account reference | `users-reference.spec.ts` passed against the final Storybook build at 375px. |
| `git diff --check` | Passed. |

Focused unit retry command:

```powershell
yarn --cwd apps vitest run src/app/__tests__/hierarchy-acceptance.test.tsx src/app/__tests__/administration-integration.test.tsx src/app/__tests__/audit-workflows.test.tsx --maxWorkers=1 --minWorkers=1 -t "creation opens a modal|global users/new|prepares filters locally" --reporter=dot
```

The initial complete unit invocation was not wholly green; its failed cases were
rechecked individually rather than claiming a second complete run. Browser retries
ran after workspace writes stopped to avoid development-server reload interference.
Existing React `act`, Router hydration and dependency warnings did not fail the
final focused checks. No test timeout threshold or production business rule changed.

Browser coverage includes all four dismissal controls, empty inputs and hidden
passwords on reopening, focus return, validation mismatch, indexed API errors,
secret clearing after failed submissions, successful reset/change commands,
pending-save dismissal blocking and retained page drafts/navigation protection.

Visual inspection used synthetic MSW data in Chromium. Empty password dialogs at
375x650 fit the viewport: administrative reset approximately 328x566px and own
password approximately 328x486px. At 720x450 the own-password dialog and footer
remained visible and invalid submission focused the current-password field.
Credentials were excluded from traces and recorded screenshots.

## Password-pair consolidation follow-up

Creation, own-password change and administrative reset now reuse `PasswordFields`
with `initial` and `new` presets. Labels, names and required flags are defined once
per preset; the pair and current-password input render the shared `PasswordField`
directly. `UserField` is an ordinary input adapter again. Form-owned values,
callbacks, validation, payloads and command policies are unchanged.

Both password submit buttons use primary blue. Account deactivation remains
destructive red and reactivation remains unchanged. Creation retains required
`credentials.initialPassword` and `confirmation` fields with new-password
autocomplete.

Follow-up checks: 27 focused Users/input/password tests and 19 Users/modal browser
scenarios passed; application/tooling type checks and full lint passed with the
existing 73 nonblocking Playwright warnings. Browser checks explicitly assert
primary password buttons and destructive deactivation, alongside close/reopen,
failed/successful submission, busy blocking and responsive behavior.

## Limits

No authenticated live backend, CI/deployment, physical-device/Safari verification,
or screen-reader certification was performed. Mock checks do not prove backend
identity, authorization, persistence or transaction behavior. Existing local
React/Router and dependency warnings are recorded separately from test failures.
