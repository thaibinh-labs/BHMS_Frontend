# User creation: three-stage redesign

Date: 2026-10-26. Scope: `/app/users/new`. Implements the approved UX audit and redesign plan.

## Experience

- Three stages: `Tài khoản`, `Quyền truy cập`, `Xác nhận`. Profile and credentials share the account stage. Keep the visible creation title removed, a screen-reader h1, the existing route, and the `Tài khoản mới` breadcrumb.
- Use the existing BHMS wide workspace, capped at 1280px, with centered horizontal progress above the form at every viewport size. Account, permission and review content share aligned actions. Preserve the Ocean Blue light theme, typography, tokens and existing primitives.
- Continue using the installed [Shadcn Studio stepper-10](https://shadcnstudio.com/r/components/radix-nova/stepper-10.json), adapted for Stepperize 8 and Tailwind 3. Completion is supplied by form validity rather than inferred solely from step position. Previously visited stages can be revisited; forward navigation validates prerequisites.
- One page-level Cancel uses the shared discard guard. Footer actions are Previous and Continue/Create. The shared action bar wraps leading content using its intrinsic size, avoiding overlap while keeping two wizard actions on one row when they fit.

## Validation and credentials

- Required values, email format, length, prohibited control characters and password confirmation have distinct messages. Validate on blur; revalidate touched/error fields on change. Ordinary error updates do not move focus. Failed progression focuses the invalid field or an available role-loading status target.
- A reusable PasswordField adds independent, labelled visibility buttons through an optional InputField action slot. Preserve paste and `new-password` autocomplete. Confirmation reports matching without claiming password-policy acceptance.
- Password strength remains server-owned because the API exposes no authoritative policy. The interface explicitly states that server policy is checked at creation; no guessed strength rules or runtime-policy checklist are introduced.
- Secrets remain in component state/transient execution. Read-only preflight failures retain them. Actual create attempts clear them whether accepted or rejected. Review contains no credential inputs, values or password-length representation.
- The reason remains a required single-line value, up to 500 characters. No textarea/newline contract change was made.

## Permissions and confirmation

- Access type is a mutually exclusive choice: property-specific access or system-wide Owner. Switching modes retains inactive assignments in memory. Owner payloads always contain an empty assignment list.
- Assignment drafts have stable IDs and preserve row identity through removal/reordering. Property selection disables properties already used elsewhere, while existing validation also rejects duplicates. Property replacement requires confirmation before clearing that row's role/extras. Removal offers Undo, disabled if restoring would duplicate a property.
- Eligible roles remain active, nonprotected, and global-operational or scoped to the selected property. Role loading, failure/retry, no suitable roles, missing read access and changed definitions have contextual states. Operational assignments require effective `property.read` before Review and during final preflight.
- Role grants are read-only business-labelled disclosures. Additional grants are a separate optional disclosure. Access and Review share one calculation and renderer for inherited, explicit and effective permissions. Effective counts deduplicate overlaps; explicit overlapping grants remain stored separately. Unknown labels fall back to exact capability codes.
- Store reviewed role definitions only in the draft. A role version/name/grant change invalidates readiness and requires explicit review/acceptance. Final preflight re-reads selected roles and compares them with reviewed definitions before sending the POST.
- Review groups identity, credential-presence status, resulting active state, access type, each property's role/grants, reason and final consequences. Contextual Edit actions return directly to Review if prerequisites remain valid.

## Submission and recovery

- Separate preflight, create, confirmed-save, known-rejection, cooldown, forbidden and uncertain-outcome states. Actor authority is revalidated before creation.
- A failed role/session precheck does not claim that a create request was sent. Role precheck failures preserve the draft and allow explicit retry. Client preflight validation does not produce duplicate validation toasts.
- Unexpected failures after the POST attempt block replay and show persistent outcome guidance plus an email-search link in a new tab. Searching does not automatically unlock submission.
- Known server field errors map to the creation form, including unqualified `displayName`. Role errors retain stable row targets where available. Cooldowns show remaining time without automatically resending.
- Preserve a single atomic backend create request and the existing committed-save feedback behavior: a failed refresh does not turn a successful write into a retryable failure.
- No API routes, JSON contracts, backend authorization rules, policy endpoints or role-version preconditions were added.

## Code ownership

- `user-create.tsx`: query composition, stage routing, submit orchestration and page composition.
- `features/users/hooks/use-user-create-draft.ts`: local draft, attempted-validation fields, errors, navigation and focus requests.
- `features/users/hooks/use-user-create-command.ts`: actor/role preflight, transient POST, cooldown and outcome classification.
- `user-create-model.ts`: schema-backed validation, role eligibility/signatures, assignment readiness, effective access and error-path mapping.
- Account, Access, Review and permission-display components own their respective views. The old monolithic `user-create-steps.tsx` was removed.
- Access collaboration remains through the approved onboarding surfaces. PropertyPicker gains only an optional excluded-ID list. No new package beyond the already installed Stepperize dependency is needed.

## Verification

| Check | Result |
| --- | --- |
| App and tooling TypeScript | Passed |
| ESLint on changed source and tests | Passed with two existing warnings for the browser file's conditional landscape check |
| Focused Vitest coverage | 55 tests across Users workflows/API, creation model, layouts, stepper and InputField; the final added role-loading case also passes |
| Architecture boundary checks | 40 passed |
| Production build | Passed |
| Users Chromium workflow file | 11 passed, including the final single-create staff flow and multi-property editing |
| Responsive verification | 375px, 768px, 1440px and 1920px; 720px landscape reflow; focused reason input verified above the sticky footer |
| Visual inspection | Desktop Account, Access and Review; mobile Review; synthetic screenshots only without mounted credential values |

Browser checks use MSW and synthetic accounts. Credential scenarios disable trace, video and automatic screenshots. Additional coverage includes field correction without focus theft, visibility controls without submitting, Owner draft retention and request serialization, direct return from review edits, role drift before POST, preflight failures preserving secrets, cooldown without replay, dirty cancellation, duplicate selection prevention, explicit grant overlap, removal/Undo and property-change confirmation.

## Limits

- No authenticated live-backend, deployment, physical-device, full WCAG or Lighthouse verification.
- Frontend role comparison detects changes observed before POST. It cannot guarantee that a role remains unchanged between preflight and the backend transaction; an atomic guarantee requires an explicitly versioned backend contract.
- Property/activity and authorization checks remain authoritative on the server. UI availability is not proof of a subsequent write succeeding.
- A live password-policy checklist needs an authoritative shared/read-only policy contract. This implementation deliberately reports server validation rather than claiming that a draft password is policy-approved.


## Focused UI refinement — 2026-10-26

- Kept the existing three-stage workflow, validation, authorization rules, and API behavior.
- Removed routine success narration, repeated role/module summaries, redundant field helpers, and the permanent password alert. Retained conditional warnings, inline errors, permission disclosures, and submission recovery.
- Reused Button and IconHoverUnderline for password visibility and assignment removal; added opt-in underline/pressed feedback to edit actions and disclosures. Shared ghost defaults are unchanged.
- Connected compact desktop steps and mobile indicators. Labels and accessible state descriptions remain; visible repetitive step statuses were removed.
- Added browser geometry assertions for both connector endpoints and center alignment at 375, 768, 1440, and 1920px. Wrapped mobile labels were checked and corrected.
- Verification: 55 focused unit/integration tests, all 11 Users browser tests, and a subsequent four-viewport geometry run passed. Type checking, production build, 40 architecture checks, and targeted lint passed (lint warnings only for viewport-dependent browser assertions).
- Reviewed generated desktop account/review and mobile account screenshots. Browser coverage uses local mocked APIs; authenticated live-backend verification was not performed.


## Horizontal stepper and container alignment — 2026-10-26

- Reused the existing controlled shadcn-compatible Stepper without new dependencies. Removed breakpoint orientation state and the desktop side rail.
- Centered the horizontal progress row within the existing 1280px workspace cap; removed narrower account field grids so sections, inputs, and footer share the available form width.
- Kept draft-owned current/visited stages and validation-derived completion. Stage error icons and aria-invalid reflect existing field errors; correcting one field does not clear the stage indicator while other errors remain.
- Preserved disabled navigation, keyboard controls, focus management, role preflight, retained drafts, and API payloads.
- Verification: 23 workflow/stepper tests and all 11 Users browser tests passed. Added stage-error assertions passed in a targeted rerun. Final four-viewport connector and field/footer geometry checks passed at 375, 768, 1440, and 1920px. One intermediate responsive run timed out at 1440px; the final run passed all four viewports without changes to application behavior.
- Type checking, production build, targeted ESLint (zero errors; two existing conditional-test warnings), and git diff whitespace checks passed. Reviewed desktop and mobile account screenshots. APIs are mocked in browser checks; no authenticated live-backend verification.


## Stepper error presentation removal — 2026-10-26

- Removed the error prop, alert icon, destructive styling, and error ARIA state from wizard steps. Incomplete visited stages retain a neutral description.
- Inline field errors, validation gates, focus management, and validation-derived completion remain unchanged.


## Submit-first field validation — 2026-10-26

- Removed account and reason blur validation. Continue/forward navigation validates preceding account inputs; Create validates the reason and complete draft.
- Track attempted fields independently of current error messages so correction clears errors immediately and subsequent invalid edits show them again. Changing the password also revalidates confirmation after validation has been attempted.
- Kept inline error accessibility, first-invalid focus, stepper presentation, permission safeguards, and server validation unchanged. No shared input behavior or API contracts changed.
- Verification: 30 workflow/model/stepper tests passed, including pristine blur, correction and regression, password dependency, and reason submission checks. Targeted ESLint and application/tooling type checks passed.
- Browser verification: 10 scenarios passed initially; the 768px scenario timed out on a closing dialog overlay before entering the wizard, then passed on an isolated rerun. Browser APIs are mocked; no authenticated live-backend verification.


## Architecture and regression review — 2026-10-26

Compared against project-structure.md, module-boundaries.md, project-standards.md, and existing UI folder/barrel, Access controller, and Properties controller patterns.

Corrections:

- Moved the Stepper primitive and colocated tests to `apps/src/components/ui/stepper/`, with `index.ts` preserving `@/components/ui/stepper` imports.
- Moved new onboarding draft/command hooks to `apps/src/features/users/hooks/`; UI views remain in components and schema-backed policy remains in lib. Updated local imports and documented the narrowly expanded Access label exports.
- Replaced the Stepper's noninteractive asChild span with the existing Radix Slot composition pattern. Preserved consumer event handlers, preventDefault behavior, disabled navigation, and orientation-specific arrow keys. DOM trigger registration uses a ref rather than state to avoid callback-ref render loops with Slot composition. Other primitive wrappers now forward their declared HTML attributes.
- Mapped indexed API assignment errors to stable draft-row IDs using the submitted assignment snapshot. Unknown indexed targets fall back to the assignment group. Added model and integration coverage proving the retained role field displays and focuses the server error.
- Removed unused wizard step descriptions and derived the announced total from the step definitions.

Retained intentionally:

- Existing shared Button, IconHoverUnderline, PasswordField/InputField, PageShell, FormActionBar, Select, Checkbox, Alert, and PropertyPicker composition; no new dependency added during review.
- Wizard-specific supplemental permission controls: the general Access PermissionPicker locks inherited grants, which would prevent removal of explicit overlapping supplemental grants here.
- Submit-first validation, controlled local credential drafts, role preflight, Owner behavior, unknown-outcome replay protection, API contracts, and design tokens.

Verification:

- 59 focused workflow/API/model/layout/input/stepper regression tests passed. The subsequently added indexed-assignment integration test and final Slot/keyboard checks passed in a targeted run.
- 40 architecture boundary checks passed; targeted ESLint and application/tooling type checks passed; production build and diff whitespace checks passed. Two existing Playwright conditional-assertion warnings remain.
- All four responsive wizard scenarios and the remaining Users browser scenarios passed. One initial lifecycle/password-reset browser scenario timed out waiting for its dialog input, then passed in isolation (11 scenarios total).
- No authenticated live-backend or physical-device verification; existing password-policy and role-preflight race limitations remain documented above.
