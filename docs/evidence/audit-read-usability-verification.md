# Audit read usability verification — 2026-10-24

## Scope

Adapt the existing four Audit read consumers to the backend's minimal actor-name
and English-label increment. The source authority inspected was the sibling backend
`docs/integration/audit/audit-read-api-contract.md`, its action/resource constants,
and the Property, Building, Floor, Room, User and Access Audit definitions.
Frontend baseline: clean `main` at `96ba56b`; changes remain uncommitted.

- `auditSummarySchema` accepts optional nullable `actorDisplayName` in list and
  detail. Usable names are preserved exactly; explicit null/blank names use ID
  fallback, while an absent field supports the legacy remembered-name fallback.
- List/detail disclose that the name is current when read, not an event-time
  snapshot. Historical actor access remains independent.
- `audit-messages.ts` owns Vietnamese action/resource/outcome/actor-kind labels.
  `auditLabel` prefers exact-code translations, then API English, then raw codes.
  Filter options, applied chips, results and detail share that resolver. Metadata
  still controls available options; translations do not create new filter choices.
- Detail translations require a documented action/resource/field combination.
  Status/boolean/minimized markers are translated contextually. Custom names,
  reasons, unknown values, capability/identifier strings and packed assignments
  remain literal. Redaction wins; null and empty strings remain distinct. Response
  evidence is not mutated and no storage delimiters are decoded.
- Main MSW fixtures now use `property.update`, English API labels and event actor
  names, including an inactive actor and a System null name. Historical/custom
  fixtures and adapter/presentation tests retain unknown/legacy cases.

No new endpoint, request parameter, API version, generic resolver, i18n dependency,
User-administration lookup, mutation, persistence or authorization rule was added.
Cursor continuation, access-scoped query keys and transient investigation state
are unchanged. Room Audit display labels do not implement the deferred Room APIs.

## Executed validation

Commands run from `apps` using the installed Windows Node/Yarn toolchain. Results
below describe executed checks, not backend or deployment acceptance.

| Check | Result |
| --- | --- |
| Focused Audit Vitest suites | 10 files / 159 tests passed on isolated rerun, 37.82 seconds |
| Application/tooling types | `yarn check-types` passed both checks |
| Application/tooling lint | `yarn lint` passed with 0 errors / 62 existing Playwright warnings |
| Architecture boundaries | 38 passed |
| Generator check | `yarn check-generator` passed: 9 files, destination variants, lint/types, overwrite protection and cleanup |
| Full serial Vitest | `yarn test:ci`: 76 files / 847 tests passed, 236.92 seconds |
| Production build/artifact check | `yarn build` passed; `yarn check-production` passed (40 files) |
| Audit mock Chromium acceptance, one worker | 24 passed on the complete-file rerun, 1.7 minutes |

Focused command: `yarn vitest run src/features/audit src/lib/audit-search.test.ts src/lib/audit-query-keys.test.ts src/testing/mocks/audit-handlers.test.ts src/app/__tests__/audit-workflows.test.tsx src/app/__tests__/audit-contextual-links.test.tsx src/config/audit-navigation.test.ts --maxWorkers=1 --minWorkers=1`.
The first focused run, concurrent with type/boundary checks, passed 158 tests and
timed out in the existing first workflow at its five-second limit. The unchanged
isolated rerun passed all 159; no timeout limit or application behavior was changed
to obtain that result. React `act(...)`, hydration and outdated Browserslist
advisories appeared and remain separate from assertion results.
The initial aggregate lint found three formatting errors in a newly edited test;
the targeted formatter fixed them and aggregate lint then passed. A source
comparison found no missing translations for the backend's current action constants.
The first full Vitest run passed 846 tests and failed one administration/Audit
assertion that targeted the old placeholder's `Phạm vi nhật ký` label. Its scope
request assertions passed. The test now checks the existing shared Property
switcher (`combobox`, `Phạm vi khu trọ:`); no production scope behavior was changed.
The full suite passed after this test correction. Targeted ESLint also passed for
the corrected administration test.

The initial Audit Chromium run passed 23 cases and failed the new actor-name
assertion: Playwright exact text included the explanatory child text in the actor
definition. The captured DOM showed the correct current name and translated
values. The assertion now targets the semantic definition containing the name;
targeted ESLint and tooling types passed afterward. The complete Audit file then
passed with one worker on unused port 4187:
`yarn playwright test e2e/audit-history.spec.ts --workers=1 --reporter=list`.
Screenshots at 375px and 1024px were visually inspected for name/helper wrapping
and consistent use of the existing layout. Mock browsers block the external font
provider, so these checks use fallback fonts rather than certifying live font loading.

## Evidence limits

MSW/unit/browser checks establish frontend behavior only. No authenticated backend
acceptance, PostgreSQL verification, hosted CI, deployment or capacity test was run
for this frontend increment. The existing A6 live acceptance remains separate and
requires the approved isolated dataset/environment described in
[live integration setup](../integration/live-integration-testing.md#audit-a6-read-acceptance).
Backend tests reported in the supplied implementation plan are backend evidence,
not frontend acceptance results.
