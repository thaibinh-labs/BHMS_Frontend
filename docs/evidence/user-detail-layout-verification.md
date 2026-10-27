# User Detail layout verification

Date: 2026-10-27. Scope: presentation refinement of the existing global User
workspace and its reused Access assignment editor.

Later presentation follow-up: [modal consistency](modal-consistency-verification.md)
removes the creation/update disclosure and redundant security descriptions recorded
in this initial layout implementation. Its shared layout and workflow ownership remain.

Later Access follow-up: [permission simplification](user-permissions-verification.md)
replaces named assignment headings and change-impact summaries with ordinal
headings and separate role/additional permission sections, and confirms once on Save.

## Implementation

- `app/users/user-workspace.tsx` retains cross-feature composition, URL tabs,
  mounted/inert panels, target revisions and sibling busy coordination. The
  existing `EntitySummary` renders the visible name/status row and actual Owner
  or assigned-Property summary; `PageShell` owns the single semantic h1.
- Users components show the login email once, put profile editing in the section
  action area, align Account and security sections from `lg`, and retain inline
  editing and existing security dialogs. Creation/update metadata stays collapsed
  under an explicit label.
- Access assignments show Property names, align Property/role selectors from
  `md`, and expose permission counts beside initially collapsed native details.
  The existing permission picker stays mounted and unchanged. Extra-capability
  errors open their disclosure; shared first-invalid focus opens enclosing details
  before focusing the field.
- `assignment-reference.tsx` observes existing actor-scoped Property/role cache
  keys with fetching disabled. Names are presentation only, with ID fallbacks;
  these observers neither authorize commands nor start additional label reads.
- An explicit unassigned-user message accompanies the existing Add Property
  action. Changes preserve API routes, payloads, grant calculations, confirmations,
  independent saves, authority checks, cache refreshes and draft/revision policy.
  No dependencies or global state were added.

## Local verification

| Check | Result |
| --- | --- |
| `yarn check-types` | Application and tooling passed. |
| `yarn lint` | Passed, zero errors; 62 nonblocking existing Playwright warnings. The subsequently updated workspace test also passed targeted ESLint. |
| `yarn --cwd apps check-boundaries` | 40 checks passed. |
| Focused Vitest coverage | Users workflows: 23 passed. Access integration: 37 passed. Form feedback: 7 passed, including revealing nested disclosures before focus. |
| `yarn --cwd apps playwright test e2e/users-workspace.spec.ts e2e/access-integration.spec.ts --workers=2 --reporter=line` | 28 scenarios passed initially. The remaining onboarding scenario passed its focused rerun after its stale selectors were updated to match the existing combined account/credential step and Owner radio. Total: 29 verified scenarios. |
| New workspace browser scenario | Permission details start collapsed; keyboard expansion works; grants and collapsed state survive tab changes; named change summaries render; an indexed server grant error reopens the disclosure without losing the draft. |
| `yarn build` and `yarn --cwd apps check-production` | Production build and artifact check passed. |
| `yarn --cwd apps build-storybook --quiet` | Passed with nonblocking dependency/font/chunk warnings. |
| `yarn --cwd apps playwright test --config playwright.storybook.config.ts users-reference.spec.ts --reporter=line` | Account reference passed at 375px: one semantic h1, read-only facts, no page overflow. |
| `git diff --check` | Passed. |

The Access integration test emitted a nonblocking React `act` warning in its
obsolete-Property-response scenario. No onboarding production component changed.

## Browser observations

Synthetic MSW data in Chromium, with external font requests blocked:

- Inspected Account and Access at 1440x1000 and 375x812. Both avoid page-level
  horizontal overflow. The two-assignment Access document was approximately
  1,243px tall on desktop and 1,635px on mobile with permission details closed.
  These are fixture observations, not performance or content-size guarantees.
- Checked reduced-motion rendering and landscape reflow at 812x375.
- At 720x450 CSS pixels with DPR 2, keyboard focus on a permission checkbox cleared
  the 64px shell header and sticky footer (field y=173, height=20; footer y=344).
  This is an automated zoom-equivalent reflow check, not native browser zoom proof.
- Owner/self-account retained profile editing and the self-security restriction.
  A user with no assignments showed the accurate zero count and explicit empty
  Access state at mobile width.

## Limits

The entire repository test suite, CI, deployment, authenticated live backend,
physical-device/Safari behavior and screen-reader certification were not run.
Mock/browser checks do not prove live identity, authorization or database behavior.
