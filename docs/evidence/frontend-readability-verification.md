# Frontend readability cleanup verification

Date: 2026-11-04. This record covers the approved formatting/readability cleanup,
not deployment or live backend acceptance.

## Baseline and preservation

The checkout contained staged i18n work before this cleanup. Current file contents,
status and index entries were recorded in the ignored local verification cache.
The cleanup does not stage, commit or replace that work.

Baseline checks executed before source cleanup:

- `yarn lint`: passed, with 98 existing Playwright warnings.
- `yarn check-types`: failed on the unsupported Vitest assertion
  `toHaveBeenCalledExactlyOnceWith` in `audit-resource-identity.test.tsx`.
- Focused calendar, Audit filters and Access integration tests: 61 passed across
  three files.

The unsupported matcher was replaced with separate one-call and matching-argument
assertions, retaining both assertions without changing application behavior.

## Changes and review

- Existing Prettier settings and line endings retained; maintained-code formatting
  scripts, editor formatter selection and a CI formatting check added.
- ESLint enforces separation after imports, around block statements and before
  returns. Logical spacing separates declarations, hooks, effects, handlers and
  rendering without moving statements or adding component wrappers.
- Access table columns moved to two private, typed factories in the same module.
  Translation and link callbacks are supplied at render time.
- Audit issue mapping moved to a private pure helper. Explicit branches retain
  custom/identifier/date/size/generic message precedence, field aliases, message
  order, duplicate handling and safe fallback.
- Calendar keyboard logic moved to a named local handler; state, refs, focus
  effects, DOM structure and keyboard semantics remain in the existing component.

The final syntax review traversed 533 existing TS/TSX/CJS files and compared node
kinds, identifiers, operators, literals and exact JSX text against the recorded
baseline. 525 trees are identical. The eight intentional differences are ESLint
configuration, the three extraction modules, three extended test modules and the
matcher compatibility correction. Formatting-only snapshots of all three
extraction modules also match their original syntax trees.

Separate subtree comparisons confirmed that both column definitions and the
calendar keyboard-handler body retain their syntax after extraction, allowing
only JSX indentation normalization. These checks supplement workflow tests; they
are local review evidence, not a new repository formatter or testing framework.

## Verification results

Initial extraction regression run: 61 existing tests passed across three files.
Focused extended run: 80 tests passed across four files. Added scenarios cover
translated Users/Roles column labels with unchanged scoped links, invalid UUID
field feedback/focus, safe unexpected-parser fallback, calendar arrows,
Home/End, PageUp/PageDown, Shift navigation and year bounds.

Final acceptance checks completed so far:

| Check | Result |
| --- | --- |
| `yarn format:check`, including root package and CI configuration | Passed |
| Root `yarn format:check` forwarding | Passed |
| `yarn lint` | Passed; same 98 existing Playwright warnings |
| `yarn check-types` | Passed for application and tooling |
| `yarn check-boundaries` | 53 passed |
| `yarn check-generator` | Passed; nine rendered files, lint/types and cleanup |
| Final `yarn test:ci` | 1,154 passed across 105 files; no failed or skipped tests |
| `yarn build` | Passed |
| `yarn check-production` | Passed; 42 output files |
| `yarn build-storybook` | Passed |
| Full Storybook Chromium suite | 23 passed |
| Full mock Chromium suite, two workers | 197 passed; 11 failed out of 208 |
| Isolated pre-cleanup comparison of those 11 scenarios | Same 10 failures; one passed |
| Current Users lifecycle/password scenario rerun, one worker | Passed |

The first full unit run passed 1,151 tests and failed three new calendar assertions
because partial date regular expressions matched multiple day buttons. The
selectors were made exact, without changing production code; the calendar file
then passed all 17 tests. The final full unit rerun passed all 1,154 tests.

### Browser baseline comparison

The full mock run is not green. The 11 failed scenarios were rerun against an
isolated temporary copy of the recorded pre-cleanup files, using the existing
installed dependencies and mock environment. Ten failures reproduced:

| Scenarios | Existing failure |
| --- | --- |
| Access long Property labels at 375px, light and legacy-dark preference; Properties consistency at 375px | Account control intercepts clicks on the Property picker |
| Member editor, Role editor, unavailable-module pages and own-password workflow at 320px; page-system detail at 375px | Horizontal overflow assertions fail |
| Remaining-surfaces Audit history | Expected Audit-scope label is absent |
| Remaining-surfaces account lifecycle | Dialog shows the target's name; the test expects its UUID |

The eleventh scenario, Users lifecycle/inactive-target password reset, passed in
the baseline comparison and on a one-worker rerun against the cleaned checkout.
Its original full-run failure was a missing reactivation-button expectation.
Treat this as a transient result, not proof that the entire browser suite passes.
No production fixes or weakened existing assertions were added for these issues.

Build output reports an outdated Browserslist dataset and chunks above 500 kB.
Neither dependencies nor chunking are changed by this cleanup. The production
entry chunk is approximately 587 kB (192 kB gzip).

New documentation links resolve. The pre-existing cross-repository Commit
Convention link in the project standards points to a target unavailable locally;
that unrelated link was retained.

Final `git diff --check` passed. The Git index, lockfile, dependency declarations
and all 16 translation catalogs remain unchanged from the recorded baseline.
Formatting commands were verified from both `apps` and the repository root.

## Boundaries

No backend, database, API contract, dependency upgrade, public export, validation
rule or business workflow change is included. No live backend, deployment, GitHub
CI execution, human screen-reader or production font acceptance is claimed.

Known functional concerns discovered outside this cleanup remain separate. In
particular, the existing `useTranslate` callback captures its language, so a
pending asynchronous operation can retain an earlier language for feedback.
That behavior is preserved here and requires a separate behavioral change.
