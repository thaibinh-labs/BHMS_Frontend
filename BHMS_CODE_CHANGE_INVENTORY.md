# BHMS Code Change Inventory & Architecture Impact Report

**Inventory date:** 2026-10-31 (Asia/Saigon). **Mode:** source/Git inspection only. **Deliverable:** this file only. No application/source/configuration files were edited and no tests/build/lint were executed during this inventory.

## A. Executive Summary

Frontend repository: `D:/Work/Personal_Projects/BHMS/BHMS_Frontend`. Branch `main`, HEAD `18a49bab47bfa5a25908b90082a491f7959c17cb`. This is a two-layer review, not a claim that an entire branch belongs to one feature:
1. **Committed integration:** `59b031949b7529350a1d9cb1a22e7ef99f08abb5` → `18a49bab47bfa5a25908b90082a491f7959c17cb`: one directly relevant Room integration commit, 58 files (24 added, 34 modified).
2. **Uncommitted refinements:** HEAD → current working tree: 58 tracked modifications and 52 untracked implementation/support files; no staged changes.
3. **Combined, deduplicated scope:** 129 files: 76 added relative to baseline (including untracked files) and 53 modified; no deletions or renames were observed. The report itself is excluded from those counts.

Implemented source includes property-scoped Room contracts/routes, lossless rental transport, a unified Rooms/Structure/Information workspace, independent Rooms with paired parent selection, progressive Structure browsing, branch-local URL state, contextual creation and Quick View. These are source observations, not assertions of successful runtime or release acceptance.

**Most consequential impact:** shared HTTP opt-in response parsing, actor-scoped query factories/resource recognition, Property context/route handling, Audit return allowlists and six shared UI components. Feature-shared form/filter hooks also gained public options. A reviewer must inspect the committed layer as well as the uncommitted diff; HTTP/dependency/context changes would otherwise be missed.

**Contract dependency:** the current separate Backend working tree implements paired locations and `independentOnly`, while the committed frontend OpenAPI snapshot predates that filter. Backend HEAD alone is not proof of the current working contract, a migration having run, or a deployed runtime matching it.

**Verification rule:** every test in this document is **Not executed — Inventory only**. Earlier verification Markdown/logs are historical claims, not current pass evidence. Review priorities below are investigation priorities, not confirmed defects or refactor decisions.

## B. Git Change Inventory

| Metric | Observed value |
|---|---|
| Workspace | `D:/Work/Personal_Projects/BHMS/BHMS_Frontend` |
| Branch / HEAD | `main` / `18a49bab47bfa5a25908b90082a491f7959c17cb` |
| Comparison baseline | `59b031949b7529350a1d9cb1a22e7ef99f08abb5` (`59b0319`, immediate parent of the Room integration) |
| Related committed range | `59b0319..18a49ba`: exactly one commit |
| Commit | `18a49ba feat(rooms): integrate property-scoped room management`, 2026-10-29 +07:00 |
| Committed delta | 58 files: 24 Added, 34 Modified |
| Staged delta | 0 |
| Unstaged tracked delta | 58 Modified |
| Untracked implementation/support files | 52 Added (not part of `git diff`) |
| Deduplicated total / net Added / net Modified | 129 / 76 / 53 |
| Deleted / renamed | 0 / 0 (no Git rename entries) |
| Changed shared UI production files | 6 |
| Changed global hooks under `apps/src/hooks` | 0 |
| Feature-shared hooks | 3: `useHierarchyDraft`, `useHierarchyFilters`, `usePropertyCommand` |
| Cross-cutting production entry/config/lib files | 11 (explicit set below; overlaps layer categories) |
| Test source files | 35 (`*.test.*` / `*.spec.*`; fixtures are counted separately) |
| Documentation / contract snapshot files | 22 |

### Baseline rationale and limits

Git history and the commit body both identify `18a49ba` as the Room integration. Its immediate parent provides a reproducible before-Room baseline without bringing prior Audit/Access/User work into this report. The only other local branch observed is `feat/bhms-foundation` at `cc743ee`; its merge-base with main is `cc743ee9ebdfe712a44368ce83bcb70a795f26c3`. That older foundation is **not** the feature baseline: using it would include unrelated history. No upstream/PR comparison was established; no fetch/network inspection was performed.

Uncommitted changes have no individual Git commit identities or trustworthy per-iteration chronology. All are included rather than silently attributing only familiar files to this feature. A file can be Added in the committed layer and Modified again locally; section C shows both statuses and counts it once. Untracked additions are absent from ordinary Git diff output and must be explicitly included in any reviewer bundle. Ignored caches, build outputs, screenshots and local environment files are not the code inventory.

### Reproduction commands (read-only)

```powershell
git rev-parse --show-toplevel
git branch --show-current
git rev-parse HEAD
git log 59b0319..HEAD --format="%h %s"
git diff --name-status 59b0319 HEAD
git diff --cached --name-status
git diff --name-status HEAD
git ls-files --others --exclude-standard
git diff 59b0319 HEAD -- <file>
git diff HEAD -- <file>
git show 59b0319:<file>
git show HEAD:<file>
```

The complete Git membership/status matrix is the file inventory in section C. No reset, clean, checkout, rebase, cherry-pick, dependency install or application test execution was performed.

### Evidence identity

Current file hashes are embedded in the machine-readable manifest below to detect later drift. Source line references elsewhere refer to this snapshot; Git hunks identify committed and local differences separately. The report is excluded from its own manifest. A matching hash does not establish runtime behavior.

<!-- inventory-manifest: {"baseline":"59b031949b7529350a1d9cb1a22e7ef99f08abb5","head":"18a49bab47bfa5a25908b90082a491f7959c17cb","branch":"main","committed":{"apps/e2e/form-validation-layout.spec.ts":"M","apps/e2e/hierarchy-workflows.spec.ts":"M","apps/e2e/properties-ui-consistency.spec.ts":"M","apps/e2e/room-browsing.spec.ts":"A","apps/package.json":"M","apps/src/app/__tests__/hierarchy-acceptance.test.tsx":"M","apps/src/app/__tests__/property-workflows.test.tsx":"M","apps/src/app/__tests__/room-workflows.test.tsx":"A","apps/src/app/__tests__/router.test.tsx":"M","apps/src/app/page-catalog.ts":"M","apps/src/app/property-context-provider.tsx":"M","apps/src/app/property-scope-navigation.ts":"M","apps/src/app/routes/app/properties.tsx":"M","apps/src/components/ui/searchable-select/searchable-select.test.tsx":"M","apps/src/components/ui/searchable-select/searchable-select.tsx":"M","apps/src/config/audit-navigation.ts":"M","apps/src/features/properties/api/room-contracts.test.ts":"A","apps/src/features/properties/api/room-contracts.ts":"A","apps/src/features/properties/api/room-queries.test.ts":"A","apps/src/features/properties/api/room-queries.ts":"A","apps/src/features/properties/components/building-detail.tsx":"M","apps/src/features/properties/components/building-form.tsx":"M","apps/src/features/properties/components/floor-detail.tsx":"M","apps/src/features/properties/components/floor-form.tsx":"M","apps/src/features/properties/components/property-detail.tsx":"M","apps/src/features/properties/components/property-form.tsx":"M","apps/src/features/properties/components/room-controls.tsx":"A","apps/src/features/properties/components/room-filters.tsx":"A","apps/src/features/properties/components/room-form.tsx":"A","apps/src/features/properties/components/room-list-section.tsx":"A","apps/src/features/properties/components/room-pages.tsx":"A","apps/src/features/properties/components/room-presentation.tsx":"A","apps/src/features/properties/components/room-results.tsx":"A","apps/src/features/properties/hooks/use-property-command.ts":"M","apps/src/features/properties/hooks/use-room-filters.ts":"A","apps/src/features/properties/hooks/use-room-form.ts":"A","apps/src/features/properties/hooks/use-room-locations.ts":"A","apps/src/features/properties/lib/property-navigation.test.ts":"M","apps/src/features/properties/lib/property-navigation.ts":"M","apps/src/features/properties/lib/room-list-scope.test.ts":"A","apps/src/features/properties/lib/room-list-scope.ts":"A","apps/src/features/properties/lib/room-navigation.test.ts":"A","apps/src/features/properties/lib/room-validation.ts":"A","apps/src/lib/api-client.test.ts":"M","apps/src/lib/api-client.ts":"M","apps/src/lib/api-routes.ts":"M","apps/src/lib/query-keys.ts":"M","apps/src/testing/mocks/access-fixtures.ts":"M","apps/src/testing/mocks/handlers.ts":"M","apps/src/testing/mocks/property-handlers.ts":"M","apps/src/testing/mocks/room-handlers.ts":"A","apps/yarn.lock":"M","docs/README.md":"M","docs/evidence/room-browsing-refinement-verification.md":"A","docs/implementation/plans/room-api-integration-plan.md":"A","docs/integration/contracts/openapi-2026-10-29.json":"A","docs/integration/current-api-integration.md":"M","docs/ui/operational-ui-contracts.md":"M"},"working":{"apps/e2e/compact-property-modals.spec.ts":"M","apps/e2e/form-validation-layout.spec.ts":"M","apps/e2e/hierarchy-workflows.spec.ts":"M","apps/e2e/properties-ui-consistency.spec.ts":"M","apps/e2e/property-workflows.spec.ts":"M","apps/e2e/room-browsing.spec.ts":"M","apps/src/app/__tests__/hierarchy-acceptance.test.tsx":"M","apps/src/app/__tests__/property-workflows.test.tsx":"M","apps/src/app/__tests__/room-workflows.test.tsx":"M","apps/src/components/data-display/data-table.tsx":"M","apps/src/components/layouts/form-action-bar.tsx":"M","apps/src/components/layouts/page-shell.tsx":"M","apps/src/components/ui/dialog/form-dialog.tsx":"M","apps/src/components/ui/searchable-select/searchable-select.tsx":"M","apps/src/components/ui/sheet/sheet.tsx":"M","apps/src/config/audit-entry.ts":"M","apps/src/config/audit-navigation.test.ts":"M","apps/src/config/audit-navigation.ts":"M","apps/src/features/properties/api/room-contracts.test.ts":"M","apps/src/features/properties/api/room-contracts.ts":"M","apps/src/features/properties/api/room-queries.test.ts":"M","apps/src/features/properties/api/room-queries.ts":"M","apps/src/features/properties/components/building-detail.tsx":"M","apps/src/features/properties/components/building-form.tsx":"M","apps/src/features/properties/components/floor-detail.tsx":"M","apps/src/features/properties/components/floor-form.tsx":"M","apps/src/features/properties/components/floor-list.tsx":"M","apps/src/features/properties/components/hierarchy-filters.test.tsx":"M","apps/src/features/properties/components/hierarchy-filters.tsx":"M","apps/src/features/properties/components/hierarchy-form-dialog.tsx":"M","apps/src/features/properties/components/property-detail.tsx":"M","apps/src/features/properties/components/room-controls.tsx":"M","apps/src/features/properties/components/room-filters.tsx":"M","apps/src/features/properties/components/room-form.tsx":"M","apps/src/features/properties/components/room-list-section.tsx":"M","apps/src/features/properties/components/room-pages.tsx":"M","apps/src/features/properties/components/room-presentation.tsx":"M","apps/src/features/properties/components/room-results.tsx":"M","apps/src/features/properties/hooks/use-building-form.ts":"M","apps/src/features/properties/hooks/use-floor-form.ts":"M","apps/src/features/properties/hooks/use-hierarchy-draft.ts":"M","apps/src/features/properties/hooks/use-hierarchy-filters.ts":"M","apps/src/features/properties/hooks/use-room-filters.ts":"M","apps/src/features/properties/hooks/use-room-form.ts":"M","apps/src/features/properties/hooks/use-room-locations.ts":"M","apps/src/features/properties/lib/property-navigation.test.ts":"M","apps/src/features/properties/lib/property-navigation.ts":"M","apps/src/features/properties/lib/room-list-scope.ts":"M","apps/src/features/properties/lib/room-validation.ts":"M","apps/src/lib/query-keys.test.ts":"M","apps/src/lib/query-keys.ts":"M","apps/src/testing/mocks/room-handlers.ts":"M","docs/README.md":"M","docs/evidence/room-browsing-refinement-verification.md":"M","docs/implementation/plans/room-api-integration-plan.md":"M","docs/integration/current-api-integration.md":"M","docs/ui/operational-ui-contracts.md":"M","docs/ui/page-surface-inventory.md":"M"},"untracked":["apps/e2e/live/room-location.live.spec.ts","apps/e2e/quiet-hierarchy-create.spec.ts","apps/e2e/room-phase3-fixtures.ts","apps/e2e/room-quick-operations.spec.ts","apps/e2e/room-scope-navigation.spec.ts","apps/e2e/room-workspace.spec.ts","apps/e2e/structure-explorer.spec.ts","apps/e2e/structure-test-helpers.ts","apps/src/app/__tests__/room-quick-operations.test.tsx","apps/src/app/__tests__/room-workspace.test.tsx","apps/src/features/properties/components/compact-room-grid.test.tsx","apps/src/features/properties/components/compact-room-grid.tsx","apps/src/features/properties/components/property-structure-workspace.tsx","apps/src/features/properties/components/room-detail-content.tsx","apps/src/features/properties/components/room-preview-drawer.tsx","apps/src/features/properties/components/room-scope-navigation.tsx","apps/src/features/properties/components/scope-workspace-links.tsx","apps/src/features/properties/components/structure-floor-selector.tsx","apps/src/features/properties/components/structure-load-more.tsx","apps/src/features/properties/components/structure-room-section.tsx","apps/src/features/properties/hooks/use-hierarchy-location-pages.ts","apps/src/features/properties/hooks/use-room-editor-entry.ts","apps/src/features/properties/hooks/use-room-filters.test.tsx","apps/src/features/properties/hooks/use-room-position.test.ts","apps/src/features/properties/hooks/use-room-position.ts","apps/src/features/properties/hooks/use-room-preview.ts","apps/src/features/properties/hooks/use-structure-pages.ts","apps/src/features/properties/hooks/use-structure-position.ts","apps/src/features/properties/hooks/use-structure-search.ts","apps/src/features/properties/lib/room-validation.test.ts","apps/src/features/properties/lib/room-workspace-transitions.test.ts","apps/src/features/properties/lib/room-workspace-transitions.ts","apps/src/features/properties/lib/structure-search.test.ts","apps/src/features/properties/lib/structure-search.ts","apps/src/lib/property-workspace-search.ts","apps/src/lib/room-query-filters.ts","apps/src/testing/mocks/room-handlers.test.ts","docs/evidence/always-visible-room-filters-verification.md","docs/evidence/flexible-room-location-p0-p1-verification.md","docs/evidence/flexible-room-location-p2-p6-verification.md","docs/evidence/minimal-structure-refinement-verification.md","docs/evidence/quiet-creation-feedback-verification.md","docs/evidence/room-create-modal-refinement-verification.md","docs/evidence/room-eye-action-verification.md","docs/evidence/room-workspace-phase-3-verification.md","docs/evidence/room-workspace-verification.md","docs/evidence/rooms-fullwidth-workspace-verification.md","docs/evidence/structure-explorer-final-polish-verification.md","docs/evidence/structure-multiple-building-verification.md","docs/implementation/plans/flexible-room-location-structure-explorer-plan.md","docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md","docs/implementation/plans/room-workspace-phase-3-plan.md"],"staged":{},"files":["apps/e2e/compact-property-modals.spec.ts","apps/e2e/form-validation-layout.spec.ts","apps/e2e/hierarchy-workflows.spec.ts","apps/e2e/live/room-location.live.spec.ts","apps/e2e/properties-ui-consistency.spec.ts","apps/e2e/property-workflows.spec.ts","apps/e2e/quiet-hierarchy-create.spec.ts","apps/e2e/room-browsing.spec.ts","apps/e2e/room-phase3-fixtures.ts","apps/e2e/room-quick-operations.spec.ts","apps/e2e/room-scope-navigation.spec.ts","apps/e2e/room-workspace.spec.ts","apps/e2e/structure-explorer.spec.ts","apps/e2e/structure-test-helpers.ts","apps/package.json","apps/src/app/__tests__/hierarchy-acceptance.test.tsx","apps/src/app/__tests__/property-workflows.test.tsx","apps/src/app/__tests__/room-quick-operations.test.tsx","apps/src/app/__tests__/room-workflows.test.tsx","apps/src/app/__tests__/room-workspace.test.tsx","apps/src/app/__tests__/router.test.tsx","apps/src/app/page-catalog.ts","apps/src/app/property-context-provider.tsx","apps/src/app/property-scope-navigation.ts","apps/src/app/routes/app/properties.tsx","apps/src/components/data-display/data-table.tsx","apps/src/components/layouts/form-action-bar.tsx","apps/src/components/layouts/page-shell.tsx","apps/src/components/ui/dialog/form-dialog.tsx","apps/src/components/ui/searchable-select/searchable-select.test.tsx","apps/src/components/ui/searchable-select/searchable-select.tsx","apps/src/components/ui/sheet/sheet.tsx","apps/src/config/audit-entry.ts","apps/src/config/audit-navigation.test.ts","apps/src/config/audit-navigation.ts","apps/src/features/properties/api/room-contracts.test.ts","apps/src/features/properties/api/room-contracts.ts","apps/src/features/properties/api/room-queries.test.ts","apps/src/features/properties/api/room-queries.ts","apps/src/features/properties/components/building-detail.tsx","apps/src/features/properties/components/building-form.tsx","apps/src/features/properties/components/compact-room-grid.test.tsx","apps/src/features/properties/components/compact-room-grid.tsx","apps/src/features/properties/components/floor-detail.tsx","apps/src/features/properties/components/floor-form.tsx","apps/src/features/properties/components/floor-list.tsx","apps/src/features/properties/components/hierarchy-filters.test.tsx","apps/src/features/properties/components/hierarchy-filters.tsx","apps/src/features/properties/components/hierarchy-form-dialog.tsx","apps/src/features/properties/components/property-detail.tsx","apps/src/features/properties/components/property-form.tsx","apps/src/features/properties/components/property-structure-workspace.tsx","apps/src/features/properties/components/room-controls.tsx","apps/src/features/properties/components/room-detail-content.tsx","apps/src/features/properties/components/room-filters.tsx","apps/src/features/properties/components/room-form.tsx","apps/src/features/properties/components/room-list-section.tsx","apps/src/features/properties/components/room-pages.tsx","apps/src/features/properties/components/room-presentation.tsx","apps/src/features/properties/components/room-preview-drawer.tsx","apps/src/features/properties/components/room-results.tsx","apps/src/features/properties/components/room-scope-navigation.tsx","apps/src/features/properties/components/scope-workspace-links.tsx","apps/src/features/properties/components/structure-floor-selector.tsx","apps/src/features/properties/components/structure-load-more.tsx","apps/src/features/properties/components/structure-room-section.tsx","apps/src/features/properties/hooks/use-building-form.ts","apps/src/features/properties/hooks/use-floor-form.ts","apps/src/features/properties/hooks/use-hierarchy-draft.ts","apps/src/features/properties/hooks/use-hierarchy-filters.ts","apps/src/features/properties/hooks/use-hierarchy-location-pages.ts","apps/src/features/properties/hooks/use-property-command.ts","apps/src/features/properties/hooks/use-room-editor-entry.ts","apps/src/features/properties/hooks/use-room-filters.test.tsx","apps/src/features/properties/hooks/use-room-filters.ts","apps/src/features/properties/hooks/use-room-form.ts","apps/src/features/properties/hooks/use-room-locations.ts","apps/src/features/properties/hooks/use-room-position.test.ts","apps/src/features/properties/hooks/use-room-position.ts","apps/src/features/properties/hooks/use-room-preview.ts","apps/src/features/properties/hooks/use-structure-pages.ts","apps/src/features/properties/hooks/use-structure-position.ts","apps/src/features/properties/hooks/use-structure-search.ts","apps/src/features/properties/lib/property-navigation.test.ts","apps/src/features/properties/lib/property-navigation.ts","apps/src/features/properties/lib/room-list-scope.test.ts","apps/src/features/properties/lib/room-list-scope.ts","apps/src/features/properties/lib/room-navigation.test.ts","apps/src/features/properties/lib/room-validation.test.ts","apps/src/features/properties/lib/room-validation.ts","apps/src/features/properties/lib/room-workspace-transitions.test.ts","apps/src/features/properties/lib/room-workspace-transitions.ts","apps/src/features/properties/lib/structure-search.test.ts","apps/src/features/properties/lib/structure-search.ts","apps/src/lib/api-client.test.ts","apps/src/lib/api-client.ts","apps/src/lib/api-routes.ts","apps/src/lib/property-workspace-search.ts","apps/src/lib/query-keys.test.ts","apps/src/lib/query-keys.ts","apps/src/lib/room-query-filters.ts","apps/src/testing/mocks/access-fixtures.ts","apps/src/testing/mocks/handlers.ts","apps/src/testing/mocks/property-handlers.ts","apps/src/testing/mocks/room-handlers.test.ts","apps/src/testing/mocks/room-handlers.ts","apps/yarn.lock","docs/README.md","docs/evidence/always-visible-room-filters-verification.md","docs/evidence/flexible-room-location-p0-p1-verification.md","docs/evidence/flexible-room-location-p2-p6-verification.md","docs/evidence/minimal-structure-refinement-verification.md","docs/evidence/quiet-creation-feedback-verification.md","docs/evidence/room-browsing-refinement-verification.md","docs/evidence/room-create-modal-refinement-verification.md","docs/evidence/room-eye-action-verification.md","docs/evidence/room-workspace-phase-3-verification.md","docs/evidence/room-workspace-verification.md","docs/evidence/rooms-fullwidth-workspace-verification.md","docs/evidence/structure-explorer-final-polish-verification.md","docs/evidence/structure-multiple-building-verification.md","docs/implementation/plans/flexible-room-location-structure-explorer-plan.md","docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md","docs/implementation/plans/room-api-integration-plan.md","docs/implementation/plans/room-workspace-phase-3-plan.md","docs/integration/contracts/openapi-2026-10-29.json","docs/integration/current-api-integration.md","docs/ui/operational-ui-contracts.md","docs/ui/page-surface-inventory.md"],"sha256":{"apps/e2e/compact-property-modals.spec.ts":"a926f860792081d639e2353ced576e46d77696927528ebb5c161c4722443c45c","apps/e2e/form-validation-layout.spec.ts":"78c50e8defee594a29acba1fe1bc336330d71da387cd94f6931ec686587998ae","apps/e2e/hierarchy-workflows.spec.ts":"24f79645d419001ce67ea2de03723c4b0905f20a126fbdee80fa00a8d1232730","apps/e2e/live/room-location.live.spec.ts":"d430b1eda15fcd0fb805a0399f30ee09520a4c4a182b221272516e2777d99fcb","apps/e2e/properties-ui-consistency.spec.ts":"69e1fd47cc3d3e29d3f5b3cf97d3ba9fa3f5a9008c181e14a01f3ca427f9775e","apps/e2e/property-workflows.spec.ts":"34b30fa766024c80c269df9935f69c461a93a29b1cad3ae8a02345558b5aec31","apps/e2e/quiet-hierarchy-create.spec.ts":"3875515861191e903f6292122ff1451b8a81ed5425b350c675e0f0e42a482453","apps/e2e/room-browsing.spec.ts":"c9d296754e3b08d05f9bf2ac664deca1ebe9da346846fb3eb6799e385176351f","apps/e2e/room-phase3-fixtures.ts":"3cb3633c7cab28b9828976c26b3185564025e9645b3fac798a1c4347a8f4e0aa","apps/e2e/room-quick-operations.spec.ts":"c5c66885c3470d5d9b803c98618cd02cf77daf0ffa01835431bcd21945695a1a","apps/e2e/room-scope-navigation.spec.ts":"540814af274d2b7b8dfbdee9265595d5435fa0966c89fe679003870baf0fd2ef","apps/e2e/room-workspace.spec.ts":"2175ebd99cc962094471052f4c856f1cbe5bd884d784825500c9f8910260f224","apps/e2e/structure-explorer.spec.ts":"e754d1674ede48d4a62bf7988e6b88093595dad0ba5914d464afa9b6e3ee2382","apps/e2e/structure-test-helpers.ts":"49b5156d71f49dfd740109dc6b9b30fb68f937fea84650873bf3f2acecd6d9e1","apps/package.json":"13831703087b907fc5025cb21db19ffe906ccb4cb43b9cf31ac013bc6591a9d9","apps/src/app/__tests__/hierarchy-acceptance.test.tsx":"8da5a46ff76a2d6c12ef0a7cd572e9708725bee91f4bf19d976683d456801880","apps/src/app/__tests__/property-workflows.test.tsx":"8d37a6d4ca49c0846604a22eced72c8049185d89a03593a3fda6b150ee80aff8","apps/src/app/__tests__/room-quick-operations.test.tsx":"33c4733802f692948e6f4fe0995fb933efc8a8e3eb40549a889934a69d9b70c9","apps/src/app/__tests__/room-workflows.test.tsx":"7ecba3be5a1eed354604aeb4e023a0ad4705cc144820f52a54f3f8d17a284c08","apps/src/app/__tests__/room-workspace.test.tsx":"cd2b8ae2627dad8416af9820e9cbc621c57a8e69655321f84c452435adf8f5cb","apps/src/app/__tests__/router.test.tsx":"93dab8de40c4172e069da6010c4f02d0430ec4229d0e2c430fc840aff5c6ab2d","apps/src/app/page-catalog.ts":"4e5373f3681e227f8e79b38ba2b1a83cca8df62795241c406d201e68eaf7fb91","apps/src/app/property-context-provider.tsx":"4595dd5246f21124dd7d9d900d9a60c47175dbe10bc49a054ca2d0677917847e","apps/src/app/property-scope-navigation.ts":"4c783d9e042c295b767ed341b3a2366f3f777159bde27d1ceaea9a20a63a42e0","apps/src/app/routes/app/properties.tsx":"947cc1b17b51e3475f474d41d4d8679e7e63771307f9080e40cc433b0798cabb","apps/src/components/data-display/data-table.tsx":"3c4027ad1309d49c7ab948a87f5086d0823174b876f2378b47e7739ffcba90df","apps/src/components/layouts/form-action-bar.tsx":"0421679e1a121e1d307c0f6a4ba216dac227a6b7e1f438d66e42f7f3f16d8bb8","apps/src/components/layouts/page-shell.tsx":"91c805b0a72ed4277ad3a67ec34873ad9bc8484478cca68e77d92a083844baa5","apps/src/components/ui/dialog/form-dialog.tsx":"0f0705d3c5c1437665b4d2b5999aae55a93fc16ed59f7785a3be0adc4b6e8c89","apps/src/components/ui/searchable-select/searchable-select.test.tsx":"7db671cdf6553fcb951183bed11029a6e854667d0e54820d319463bd3ba1cb55","apps/src/components/ui/searchable-select/searchable-select.tsx":"602ddf781d19a49b6d7d36398a6f016218895fcd7280c172136327b0c380bd6f","apps/src/components/ui/sheet/sheet.tsx":"6d0662ac83ab4ce8a6d2e2b81457b5cd9b0217dcf29a1c740302f8c30adbe96a","apps/src/config/audit-entry.ts":"fc36d2b9906739b7b6cf61fd4cce458d3ded53486e099103593db937930be44a","apps/src/config/audit-navigation.test.ts":"68bc6320d9cfd18b47eb518136acbf0433bc73c6f4c861102c27d23e1d02c383","apps/src/config/audit-navigation.ts":"53bb7693195a160f1a773f4cdb5fa325714110791dbe5d32e958184547564dd6","apps/src/features/properties/api/room-contracts.test.ts":"ccb82d54b257f4424905422074011a20a29d5c8af04ba833425a775c5f763b50","apps/src/features/properties/api/room-contracts.ts":"1bcb346a27a0f1d0bcefb120a07df159f6728705b9f8f8d2edf75fbeb416a586","apps/src/features/properties/api/room-queries.test.ts":"b5c8f5d4723cea0f477ce6ef02f7b65ebd3e62ffa5bdecc6cbdf7aa40f5e2297","apps/src/features/properties/api/room-queries.ts":"4508d1244185ac27fa5ac36381d7f37dbf20bd044b272f5181d2e2124a4290da","apps/src/features/properties/components/building-detail.tsx":"2bd6726e2deb4ba9504c72da73fb803e88adec1ffefbe6f8cb0eb7ed1eb6ca2c","apps/src/features/properties/components/building-form.tsx":"3765ef1f26ac9a35a2d6449c93114d841e5748fb33820d96b6df8c4ca12746ca","apps/src/features/properties/components/compact-room-grid.test.tsx":"f8eea5b4b8be612fe4de72332cc53d38e8d862b6c1597438c2a1cd3a028bb503","apps/src/features/properties/components/compact-room-grid.tsx":"d5a7eb9b8f4c12ad86c69cacde3e0f56dfe9db2a3af31d223e1336e092677acf","apps/src/features/properties/components/floor-detail.tsx":"0bfd299c8a923f3b59c881e8a969329eb32ab22510aa77af15d07fc6c3e7b31e","apps/src/features/properties/components/floor-form.tsx":"9e5aa6fe40d133325448b35169011b90c045178891fde2b7a27b9096da9f9448","apps/src/features/properties/components/floor-list.tsx":"b6c8697df554b6d9ccb4c5e57a6521919168c4f0563c0fed89bc8012f7b2af9c","apps/src/features/properties/components/hierarchy-filters.test.tsx":"ab7cf8df23df05775271992ba782dd186e64037de749d696b5f759c0688a2228","apps/src/features/properties/components/hierarchy-filters.tsx":"408aae666fadacae5b1c0bf686bb11cf6b5cdfc5da30bb1371cab1d679ecd428","apps/src/features/properties/components/hierarchy-form-dialog.tsx":"e80573a3e4923aa3ff92b02b7d42ae1e5b86062ba2becb6d936d55e8bd73c659","apps/src/features/properties/components/property-detail.tsx":"4fe6286e5f3800694f1f70ae2dc6c861d0c99fe24c6fc53bd63e0f10cf7be2c6","apps/src/features/properties/components/property-form.tsx":"fe2b11371bf25a038e3d8bcf83b3a8eb29833834b324cdf64d312afd1e8ce9da","apps/src/features/properties/components/property-structure-workspace.tsx":"b90fb7855187e65d95163f28e503b180d7e159b735f991104de687e1350d1cd3","apps/src/features/properties/components/room-controls.tsx":"4b71ccd36740880c1e82b73f47b6aee4fc80343c5faa2a231cb84d1ab1ac4900","apps/src/features/properties/components/room-detail-content.tsx":"be913b6999a507fdde9bab36610da13a6db9c3eb8428139ebbf4524586c28648","apps/src/features/properties/components/room-filters.tsx":"eedad80661aa74ce841b9e23e0111c7b926b03e16e73131f76b2b5e4b5cec876","apps/src/features/properties/components/room-form.tsx":"fb8a4e200a209e4011f8bdebbb49e5fc51f1b07ef1f651b3060bbd74d6a791fa","apps/src/features/properties/components/room-list-section.tsx":"940c161e75c13d1fec2d211bd642472275f18173676ca9c563de08eeed9cf8fe","apps/src/features/properties/components/room-pages.tsx":"9bc61ae6039071248c4218804052df82a1acec75c1368919b6dd4f3e52a28d3a","apps/src/features/properties/components/room-presentation.tsx":"82f40842680a57bf219885942a7bfea136c4fec4c56cafba5da3a26e3fb63618","apps/src/features/properties/components/room-preview-drawer.tsx":"f963dec1973981d9e31087fcdacb50516d1ca2e6236627a1b18f9643c6ebb968","apps/src/features/properties/components/room-results.tsx":"8a1b1dc2ca94fb918eb5d334fd4e800b14a046a0206d5a674e1965adb981c99e","apps/src/features/properties/components/room-scope-navigation.tsx":"a387ce943bd243fe91ed5e1f27174124295d05c06d86b8805b4612cc165ad2ca","apps/src/features/properties/components/scope-workspace-links.tsx":"8c0920c9d3065561636b943f3f9da61fa4b48ab2f8237316157551ffc6603995","apps/src/features/properties/components/structure-floor-selector.tsx":"192a146ec9d37d65520c9060170848ea772845e63e1a81d1d1d3cac6905d16db","apps/src/features/properties/components/structure-load-more.tsx":"4582379bf262b03d84123e83a49a988a30b8cac2441070c9712034bd3e9ea6a2","apps/src/features/properties/components/structure-room-section.tsx":"aa254955267464084760d60379f70b8c443d03886390af7f9dd732c49cec8329","apps/src/features/properties/hooks/use-building-form.ts":"e292edff9207c99cedea441fb3f24162ed66e80dc10f95194bf0289a6969a54e","apps/src/features/properties/hooks/use-floor-form.ts":"07b1ff11a5d4f17025ad4fc8d2e0aadba945750f6b0724304792c2b12c5d79cb","apps/src/features/properties/hooks/use-hierarchy-draft.ts":"efddb25cea768967990caa500a5b10f7c14214272b61f7664a467b3d7beee7c7","apps/src/features/properties/hooks/use-hierarchy-filters.ts":"657ff52b9685ceefa4ea54cd62b9fac5ade2a6b21c7dc8aee18938fbcb50b128","apps/src/features/properties/hooks/use-hierarchy-location-pages.ts":"2284768dad9f9c89ed3aae8933542ca4f7e2531ff0b0783945f3ca50860555b6","apps/src/features/properties/hooks/use-property-command.ts":"aa10beeef1e6f8bd309fb1cc83bd51215bdbfe589f0290cf25357e0d630e7272","apps/src/features/properties/hooks/use-room-editor-entry.ts":"ad2dd731e9798bddcda6521f78ed143c620d152375a7447045ac69918ae97463","apps/src/features/properties/hooks/use-room-filters.test.tsx":"a10cc7756fa5e286eb985e8b25a40405c866002d3191efbb37cfb9e8b63df1e8","apps/src/features/properties/hooks/use-room-filters.ts":"7e85cd1e9d14adfc3ae53dd41daf8fb490a5c82da101c338e7a3fbb121bb269c","apps/src/features/properties/hooks/use-room-form.ts":"f18965fc0ed8c1e4ec202636cd73089e866a0caf226081eeb5c52a67cd0d184a","apps/src/features/properties/hooks/use-room-locations.ts":"d2853c6cc3fff748b8ad2a53b5f1b7d241d8ced64fffd854387da0572e690bf4","apps/src/features/properties/hooks/use-room-position.test.ts":"51a7fd8640b8e3c25b8e044315fbc2038e780d91872be45d477c736f694a653c","apps/src/features/properties/hooks/use-room-position.ts":"ec1f65927d91cf992b45032ccab69104a9ae2312679d0ab965acfe531b03c4f0","apps/src/features/properties/hooks/use-room-preview.ts":"7a25ccf52a8d63272eaa68168420713a8715db67927cc3c9291569c9fd0ce312","apps/src/features/properties/hooks/use-structure-pages.ts":"c4ad143eb29ee70aa624f200c42fbf133d4063643e277129a9461b2c64d0378c","apps/src/features/properties/hooks/use-structure-position.ts":"295706de752bcf2ec7e4ed9ae6093c9a795f4fa0655127935ef199eaff1286d7","apps/src/features/properties/hooks/use-structure-search.ts":"89f541447cc55dcc50bd5e6742caf5b783bae37c4fef659614ab75cc41f7068c","apps/src/features/properties/lib/property-navigation.test.ts":"cce02f499687fc014e8f12a8e870da0df09a8f927845347a9b78bc3342b0309b","apps/src/features/properties/lib/property-navigation.ts":"78f8cc6cc3d69514f237ef3f3e414b655449e4c9a79e1a32f7317af36d2b39e5","apps/src/features/properties/lib/room-list-scope.test.ts":"97b7a7f66e849c8d59c290eeb15bab638973e80e4c3483fc9aa02436d0218504","apps/src/features/properties/lib/room-list-scope.ts":"d7af51dada87a87363654afe52f545f888a0732a1f13d3f34fe0a9a36440b5f0","apps/src/features/properties/lib/room-navigation.test.ts":"f2d80ebf22b85df8a5001cb7a8d500ff949d78761be209d7561ac594049a082f","apps/src/features/properties/lib/room-validation.test.ts":"d67f06ff94f8874d237e3cc9928635830e6bab55733b368f44152f530497980b","apps/src/features/properties/lib/room-validation.ts":"a4f617d52ef1ce29a2f03f478999bb2fe8bcd53087a6f44e1688d83a04ca0003","apps/src/features/properties/lib/room-workspace-transitions.test.ts":"90c826da89b29c85c91fd6bbe61255b19547705de2a45945bda66b5c5754af33","apps/src/features/properties/lib/room-workspace-transitions.ts":"7a0e06d50457db786b6d80373c0dc6080eef6f309d8d30332023fdd927ce6a02","apps/src/features/properties/lib/structure-search.test.ts":"e713b7f655bfe70029b033f6ebdffad292e13fdc293e2240edde67354ef10448","apps/src/features/properties/lib/structure-search.ts":"5b2dbb5344217d4564cd50bf96939bbdf59d4523fc3dc2fd8903dfc15558167d","apps/src/lib/api-client.test.ts":"7bbea8d30d6d8c59378905f99c21c0afc250523f260aa85703a2037e4e426d08","apps/src/lib/api-client.ts":"ce51677a5c039888bdf7dde153efa9a98e83ee59a3daa1bea231d67eb3bb584c","apps/src/lib/api-routes.ts":"5a5fa0d926383dde076914e3c15dd7fb327d45389fc1109e5555d54d1b26b684","apps/src/lib/property-workspace-search.ts":"d7a65411a0adca0eda84cc5d330ebdfcc03b6401df93fb1a2afcaf433cd4518c","apps/src/lib/query-keys.test.ts":"7e50a545b1d874f385035c4ddcbe1b9209a48493baa9512306e27b2fac70a413","apps/src/lib/query-keys.ts":"13de1cb2edc68ace0337986776576e66959bd7be2fcf99d1903d0d689db8c2ff","apps/src/lib/room-query-filters.ts":"73c645fa2e3666f461496d1662b90c59dd7fd253f75dbdeb4532dc82ab8efbd2","apps/src/testing/mocks/access-fixtures.ts":"357194924739e34aad5c615df32c95f3eb7d27ac84ead84ab2d150c538e9e536","apps/src/testing/mocks/handlers.ts":"a3d1dd5da3dec8e5ef70beb859368b162acdac1f353cb5741b303f849ae45be9","apps/src/testing/mocks/property-handlers.ts":"29dc2d4af55c0bfa0efaa042ef4092de2fa6f726364149921639754b2dce2247","apps/src/testing/mocks/room-handlers.test.ts":"572c5026993e5e1df3ad248996099fded2a6c1722fc88a37832d5453a0fa8a0b","apps/src/testing/mocks/room-handlers.ts":"fea349e38ae61d3fc672ef2775cedb087e6608448e76cfa51d79091e23aeabc4","apps/yarn.lock":"7e0fefc52e63cf3dfcaa95608be02b65acd170dc55c0be9b57125d79691f2327","docs/README.md":"811aaada2dab0a9e35c1297075747729636795a382ca904c41eb0ffa8029bea2","docs/evidence/always-visible-room-filters-verification.md":"e75b508d86ce330c08ce5801eb61ec04dd8a936acaa6368212b7151853417a05","docs/evidence/flexible-room-location-p0-p1-verification.md":"f9198397d2dd4bb146ca0e277feeb94c0ec6774d3fb52fadc8738423b043545e","docs/evidence/flexible-room-location-p2-p6-verification.md":"2577476a6d5918f04914e02e0255a5ad995b8a55ce9a2c0a7ed74384b772441c","docs/evidence/minimal-structure-refinement-verification.md":"0bcdae5874f4759cf04140490f700a886f16732956ee13eea0f6b672fdc5a60b","docs/evidence/quiet-creation-feedback-verification.md":"df1e26b8087a764c238dde0b44c17a6b73bc937f4e071c1abd1bdcc19b804e02","docs/evidence/room-browsing-refinement-verification.md":"aaa7e6889c3c123c38895a4497e9137f5ea34afbd013b1acdd11b35a75e2768c","docs/evidence/room-create-modal-refinement-verification.md":"07b2d1ff6abb8019085ebca62baa03ac18c37e54a7b4226b9da8cef151280b24","docs/evidence/room-eye-action-verification.md":"538c15c2c9d13cc4f602cc95871b7480510c147ffa936a6a6de6129f4b4a4d86","docs/evidence/room-workspace-phase-3-verification.md":"48eb9851af631d7ff256fed46c2fdc231d449030b78cd3579492da59cfce58f2","docs/evidence/room-workspace-verification.md":"08312114d818506e0291103f921eb05e377945fd655902068581ce84f9bbca99","docs/evidence/rooms-fullwidth-workspace-verification.md":"c445ef8330fde16ea281aeeb9b0781ae25457132b736211be36ade0678921423","docs/evidence/structure-explorer-final-polish-verification.md":"24c02c2d556d02aad9300020643cf58e4d3387cf02ac2cbe7857e428f75477ea","docs/evidence/structure-multiple-building-verification.md":"441bcbc67983a6649564b72d43a9c100ae8338a312e3cff54b35ffdbeb1a838a","docs/implementation/plans/flexible-room-location-structure-explorer-plan.md":"987467c749a1360ce2f6af4c89696adb8c89263ff87a5a3dca6954c61e63d580","docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md":"9397baaff7370a13a9bf05cd24f7cba0fe6a5faec9f31d029d8c2e98daf39ede","docs/implementation/plans/room-api-integration-plan.md":"8c8ea898848d85fb5abeb83dfd4db911152ff504ff5c02afd9e369044e9fe369","docs/implementation/plans/room-workspace-phase-3-plan.md":"a069165aa689f6947de61c25f428593e063734a386766bc98379f4c0ebe6be0a","docs/integration/contracts/openapi-2026-10-29.json":"428c29052188fd026577cd1be9ed8e19ba9b4bbfc986438e6777c2e8d2a04a88","docs/integration/current-api-integration.md":"dfb22f176e99c974c55c95a9a4df7cc5405a2038887c36d42fe043d5ad6b04aa","docs/ui/operational-ui-contracts.md":"95ceace071ecfb3f5d4d57260bd8f1661cf01beed2bb86ab89bdbef2ebd377f5","docs/ui/page-surface-inventory.md":"8f17bd563cd448b5ea8380999a6a56f7000a4d4a6fbfded99cfa13a087dc3f5b"}} -->

## C. File-Level Change Inventory and Details

Static consumer lists below include both production and test importers; they describe source references, not a runtime dependency graph.

The following matrix contains **all 129 distinct implementation/support paths**. `C` is baseline→HEAD; `W` is HEAD→workspace; `U` denotes an untracked addition. Net status is relative to the pre-integration baseline. Impact/priority are review classifications, not defect findings.

| File | Net change | C / W | Layer | Actual purpose/change | Impact | Priority |
|---|---|---|---|---|---|---|
| [apps/e2e/compact-property-modals.spec.ts](apps/e2e/compact-property-modals.spec.ts) | Modified | — / M | F — Supporting | Test evidence for `compact create dialogs preserve lists, focus and dismissal at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/form-validation-layout.spec.ts](apps/e2e/form-validation-layout.spec.ts) | Modified | M / M | F — Supporting | Test evidence for `Building validation keeps inputs and dialog actions in place at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/hierarchy-workflows.spec.ts](apps/e2e/hierarchy-workflows.spec.ts) | Modified | M / M | F — Supporting | Test evidence for `nested Building/Floor create, edit, lifecycle and list return at ${width}px`; read-only hierarchy has facts and navigation without commands; current execution not performed. | Supporting | Low |
| [apps/e2e/live/room-location.live.spec.ts](apps/e2e/live/room-location.live.spec.ts) | Added | — / U | F — Supporting | Test evidence for Room live prerequisites and runtime contract are explicit; Authenticated isolated Room location acceptance; current execution not performed. | Supporting | Low |
| [apps/e2e/properties-ui-consistency.spec.ts](apps/e2e/properties-ui-consistency.spec.ts) | Modified | M / M | F — Supporting | Test evidence for `Properties controls, breadcrumbs and nonmodal actions at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/property-workflows.spec.ts](apps/e2e/property-workflows.spec.ts) | Modified | — / M | F — Supporting | Test evidence for `Property creation, edit and lifecycle at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/quiet-hierarchy-create.spec.ts](apps/e2e/quiet-hierarchy-create.spec.ts) | Added | — / U | F — Supporting | Test evidence for `Structure creation stays quiet and preserves open branches at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/room-browsing.spec.ts](apps/e2e/room-browsing.spec.ts) | Added | A / M | F — Supporting | Test evidence for `Property tabs and scoped Building/Floor rooms at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/room-phase3-fixtures.ts](apps/e2e/room-phase3-fixtures.ts) | Added | — / U | F — Supporting | Reusable synthetic Room/Building/Floor browser fixtures and viewport/overflow assertions. | Supporting | Low |
| [apps/e2e/room-quick-operations.spec.ts](apps/e2e/room-quick-operations.spec.ts) | Added | — / U | F — Supporting | Test evidence for `dirty drawer dismissal and browser history guard at ${width}px`; `preview, embedded edit, lifecycle and focus return at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/room-scope-navigation.spec.ts](apps/e2e/room-scope-navigation.spec.ts) | Added | — / U | F — Supporting | Test evidence for `full-width dropdown filters, chips and history at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/room-workspace.spec.ts](apps/e2e/room-workspace.spec.ts) | Added | — / U | F — Supporting | Test evidence for `room detail return restores list position and filters at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/structure-explorer.spec.ts](apps/e2e/structure-explorer.spec.ts) | Added | — / U | F — Supporting | Test evidence for `multiple Buildings retain independent Floors, pagination and detail return at ${width}px`; `Structure lazy browsing, independent pagination, detail return and contextual create at ${width}px`; current execution not performed. | Supporting | Low |
| [apps/e2e/structure-test-helpers.ts](apps/e2e/structure-test-helpers.ts) | Added | — / U | F — Supporting | Shared browser Floor-selection helper for both Tabs and searchable selectors; source evidence below. | Supporting | Low |
| [apps/package.json](apps/package.json) | Modified | M / — | F — Supporting | Committed lossless-json addition and exact Radix Popover version pin; no working-tree dependency delta. | Supporting | Low |
| [apps/src/app/__tests__/hierarchy-acceptance.test.tsx](apps/src/app/__tests__/hierarchy-acceptance.test.tsx) | Modified | M / M | F — Supporting | Test evidence for %s filters hide failed cached reads and detail links retain list context; pending Building write blocks duplicate submit and dismissal until authoritative completion; current execution not performed. | Supporting | Low |
| [apps/src/app/__tests__/property-workflows.test.tsx](apps/src/app/__tests__/property-workflows.test.tsx) | Modified | M / M | F — Supporting | Test evidence for invalid creation focuses the first field without a write; valid creation navigates to committed Property; read-only actors see facts and Building rows without administration commands; current execution not performed. | Supporting | Low |
| [apps/src/app/__tests__/room-quick-operations.test.tsx](apps/src/app/__tests__/room-quick-operations.test.tsx) | Added | — / U | F — Supporting | Test evidence for preview is addressable and closes through history without changing the list query; invalid preview %s is local and recoverable; current execution not performed. | Supporting | Low |
| [apps/src/app/__tests__/room-workflows.test.tsx](apps/src/app/__tests__/room-workflows.test.tsx) | Added | A / M | F — Supporting | Test evidence for read-only users browse embedded rooms without creation commands; Room directory displays exact rent and links to a scoped detail; current execution not performed. | Supporting | Low |
| [apps/src/app/__tests__/room-workspace.test.tsx](apps/src/app/__tests__/room-workspace.test.tsx) | Added | — / U | F — Supporting | Test evidence for open Buildings auto-select independently, retain Floors on collapse and restore through history; a valid deep-linked Floor is preserved while a missing Floor recovers to the first displayed Floor; current execution not performed. | Supporting | Low |
| [apps/src/app/__tests__/router.test.tsx](apps/src/app/__tests__/router.test.tsx) | Modified | M / — | F — Supporting | Test evidence for registers all P1 module entries from the route catalogue; derives sidebar, mobile navigation, and breadcrumbs from one catalogue; current execution not performed. | Supporting | Low |
| [apps/src/app/page-catalog.ts](apps/src/app/page-catalog.ts) | Modified | M / — | A — Routes/URL | Registers Room list/create/detail contracts and page identities for the route catalog; no unrelated catalog rewrite is inferred. | Shared / cross-module | High |
| [apps/src/app/property-context-provider.tsx](apps/src/app/property-context-provider.tsx) | Modified | M / — | A — Routes/URL | Preserves Building/Floor list query aliases on legacy Room list routes while canonicalizing authoritative path Property scope; other management targets still remove those aliases. | Shared / cross-module | High |
| [apps/src/app/property-scope-navigation.ts](apps/src/app/property-scope-navigation.ts) | Modified | M / — | A — Routes/URL | Switching Property from Room list/create/detail returns to the selected Property Rooms workspace rather than carrying a foreign Room identity. | Shared / cross-module | High |
| [apps/src/app/routes/app/properties.tsx](apps/src/app/routes/app/properties.tsx) | Modified | M / — | A — Routes/URL | Dispatches validated canonical Room list/create/detail identities; keys view instances by actor/Property/Room identity alongside existing Property/Building/Floor surfaces. | Shared / cross-module | High |
| [apps/src/components/data-display/data-table.tsx](apps/src/components/data-display/data-table.tsx) | Modified | — / M | B — UI | Adds optional tableClassName forwarding to TableElement; existing callers keep the previous default. RoomResults uses it to constrain the action column. | Shared / cross-module | High |
| [apps/src/components/layouts/form-action-bar.tsx](apps/src/components/layouts/form-action-bar.tsx) | Modified | — / M | B — UI | Adds optional secondarySubmit label/name/value and an additional guarded submit button. Room consecutive creation identifies intent from the native submitter. | Shared / cross-module | High |
| [apps/src/components/layouts/page-shell.tsx](apps/src/components/layouts/page-shell.tsx) | Modified | — / M | B — UI | Adds headingAccessory for compact headers and wrapping constraints on visible titles; Property/Building/Floor place status beside the semantic h1. | Shared / cross-module | High |
| [apps/src/components/ui/dialog/form-dialog.tsx](apps/src/components/ui/dialog/form-dialog.tsx) | Modified | — / M | B — UI | Adds optional native onEscapeKeyDown callback, invoked before the existing busy dismissal veto. RoomForm opts in to protect parent dismissal while a searchable input is expanded. | Shared / cross-module | High |
| [apps/src/components/ui/searchable-select/searchable-select.test.tsx](apps/src/components/ui/searchable-select/searchable-select.test.tsx) | Modified | M / — | F — Supporting | Test evidence for Escape closes a nested picker before its containing form dialog; searches labels and keywords, selects by keyboard, and restores trigger focus; current execution not performed. | Shared / cross-module | High |
| [apps/src/components/ui/searchable-select/searchable-select.tsx](apps/src/components/ui/searchable-select/searchable-select.tsx) | Modified | M / M | B — UI | Adds opt-in remote search/load-more/IME lifecycle with keyboard active-index handling and optional reserveErrorSpace; local option filtering and reserved validation space remain defaults. Committed layer also upgrades integration behavior; inspect both diffs. | Shared / cross-module | High |
| [apps/src/components/ui/sheet/sheet.tsx](apps/src/components/ui/sheet/sheet.tsx) | Modified | — / M | B — UI | Adds optional closeDisabled, default false, disabling the close control while a Room preview command is busy. Consumer still owns Escape/outside dismissal policy. | Shared / cross-module | High |
| [apps/src/config/audit-entry.ts](apps/src/config/audit-entry.ts) | Modified | — / M | E — Infrastructure | Copies allowlisted workspace search state when constructing Property-root Audit origins; unrelated surfaces retain the narrower origin set. | Shared / cross-module | High |
| [apps/src/config/audit-navigation.test.ts](apps/src/config/audit-navigation.test.ts) | Modified | — / M | F — Supporting | Test evidence for workspace Audit returns retain validated state and reject unsafe or malformed intent; recent exact-resource intent supplies paired dates instead of requesting all history; current execution not performed. | Shared / cross-module | High |
| [apps/src/config/audit-navigation.ts](apps/src/config/audit-navigation.ts) | Modified | M / M | E — Infrastructure | Recognizes Room detail origins in the committed layer and validates/copies the expanded Property-root workspace allowlist locally. Origin/scope/duplicate-key checks remain relevant to cross-module returns. | Shared / cross-module | High |
| [apps/src/features/properties/api/room-contracts.test.ts](apps/src/features/properties/api/room-contracts.test.ts) | Added | A / M | F — Supporting | Test evidence for preserves exact Int64 and rejects unsafe or out-of-range values; enforces exact area precision and hierarchy; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/api/room-contracts.ts](apps/src/features/properties/api/room-contracts.ts) | Added | A / M | D — Data/cache | Introduces Zod Room DTO/write/list schemas and lossless rent/area adaptation. Local delta rejects nil UUIDs, requires null/null or valid Building/Floor pairs, defaults omitted write locations to null and adds mutually exclusive independentOnly with false/omitted normalization. | Property-local | High |
| [apps/src/features/properties/api/room-queries.test.ts](apps/src/features/properties/api/room-queries.test.ts) | Added | A / M | F — Supporting | Test evidence for all Room adapters use scoped routes, exact amounts and expected payloads; Room query keys participate in property cancellation and remain actor-scoped; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/api/room-queries.ts](apps/src/features/properties/api/room-queries.ts) | Added | A / M | D — Data/cache | Adds property-scoped list/detail/create/update/deactivate/reactivate adapters, lossless reads/writes and response identity checks. Local delta validates endpoint UUIDs before HTTP requests. | Property-local | High |
| [apps/src/features/properties/components/building-detail.tsx](apps/src/features/properties/components/building-detail.tsx) | Modified | M / M | B — UI | Moves from embedded descendant Room browsing to configuration plus scoped Rooms/Structure links; current information renders directly in two columns, with link actions inside the basic-information card. | Property-local | Low |
| [apps/src/features/properties/components/building-form.tsx](apps/src/features/properties/components/building-form.tsx) | Modified | M / M | B — UI | Accepts optional onCreated and forwards it to useBuildingForm, retaining existing modal/direct-route completion behavior. | Property-local | Medium |
| [apps/src/features/properties/components/compact-room-grid.test.tsx](apps/src/features/properties/components/compact-room-grid.test.tsx) | Added | — / U | F — Supporting | Test evidence for Structure tiles expose code, type and textual status without changing Detail navigation; missing or whitespace type uses the existing neutral no-data convention; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/components/compact-room-grid.tsx](apps/src/features/properties/components/compact-room-grid.tsx) | Added | — / U | B — UI | New shared Structure grid for independent and Floor Rooms: code/type/status, fixed Room/Add geometry, contextual creation affordance, accessible full text and Room Detail links; no normal Room hover tooltip. | Property-local | Low |
| [apps/src/features/properties/components/floor-detail.tsx](apps/src/features/properties/components/floor-detail.tsx) | Modified | M / M | B — UI | Removes embedded Room fetching in favor of scoped workspace navigation; information/structure cards render directly and navigation actions sit under basic fields. | Property-local | Low |
| [apps/src/features/properties/components/floor-form.tsx](apps/src/features/properties/components/floor-form.tsx) | Modified | M / M | B — UI | Adds onCreated, embedded composition and busy reporting; can render within the Room edit Sheet. Committed-create recovery reloads reads rather than replaying the Floor write. | Property-local | Medium |
| [apps/src/features/properties/components/floor-list.tsx](apps/src/features/properties/components/floor-list.tsx) | Modified | — / M | B — UI | Keeps server-filtered Floor configuration lists and contextual modal creation; redundant post-create Floor success/link rendering is absent in current source. | Property-local | Low |
| [apps/src/features/properties/components/hierarchy-filters.test.tsx](apps/src/features/properties/components/hierarchy-filters.test.tsx) | Modified | — / M | F — Supporting | Test evidence for search drafts apply after 350ms of idle time and reset pagination; IME composition never applies unfinished text; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/components/hierarchy-filters.tsx](apps/src/features/properties/components/hierarchy-filters.tsx) | Modified | — / M | B — UI | Adds opt-in compact search/direct-status layout and contextual action children, retaining the default hierarchy filter layout for other callers. | Property-local | Low |
| [apps/src/features/properties/components/hierarchy-form-dialog.tsx](apps/src/features/properties/components/hierarchy-form-dialog.tsx) | Modified | — / M | B — UI | Adds opt-in className and Escape callback forwarding while preserving default modal width and existing body/footer/focus helper composition. | Property-local | Medium |
| [apps/src/features/properties/components/property-detail.tsx](apps/src/features/properties/components/property-detail.tsx) | Modified | M / M | B — UI | Replaces the original Building-oriented detail body and later embedded Room lists with URL-owned Rooms/Structure/Information tabs, compact Property status heading, direct information cards and delegated workspace ownership. | Property-local | Low |
| [apps/src/features/properties/components/property-form.tsx](apps/src/features/properties/components/property-form.tsx) | Modified | M / — | B — UI | Committed integration adjusts Property lifecycle messaging for descendant Rooms; normal-success extra Detail links are not introduced by this file. | Property-local | Medium |
| [apps/src/features/properties/components/property-structure-workspace.tsx](apps/src/features/properties/components/property-structure-workspace.tsx) | Added | — / U | B — UI | New orchestration for independent Rooms, server-paged Buildings, multiple bordered disclosures, per-Building detail/Floor/Room reads, auto-first-Floor selection, contextual dialogs and aggregate restoration readiness. Success-only saved-link state is absent. | Property-local | Low |
| [apps/src/features/properties/components/room-controls.tsx](apps/src/features/properties/components/room-controls.tsx) | Added | A / M | B — UI | Introduces shared Room status/location controls. Local delta supplies remote paged choices, selected identity fallback, editable active-only rules and opt-in validation-space control; defaults remain for forms. | Property-local | Low |
| [apps/src/features/properties/components/room-detail-content.tsx](apps/src/features/properties/components/room-detail-content.tsx) | Added | — / U | B — UI | New reusable read facts and configuration links shared by Room Detail and Quick View, separating presentation from editor entry and commands. | Property-local | Low |
| [apps/src/features/properties/components/room-filters.tsx](apps/src/features/properties/components/room-filters.tsx) | Added | A / M | B — UI | Moves Room criteria to a directly visible five-field desktop row with responsive wrapping and visible Independent Only. Existing available-only URLs still get a removable chip. Chip clearing, pending text, IME and URL writes remain delegated to useRoomFilters. | Property-local | Low |
| [apps/src/features/properties/components/room-form.tsx](apps/src/features/properties/components/room-form.tsx) | Added | A / M | B — UI | Introduces Room create/edit/lifecycle UI. Current composition includes explicit location modes, wider two-column creation, consecutive-create submit intent, read-recovery controls and embedded Edit-mode Floor creation; Create mode has no Add Floor action or new-item Detail link. | Property-local | Medium |
| [apps/src/features/properties/components/room-list-section.tsx](apps/src/features/properties/components/room-list-section.tsx) | Added | A / M | B — UI | Evolves the initial scoped Room list into the full-width RoomWorkspace with filters/chips/single result count/table or cards, pagination, contextual Create and URL Quick View. The obsolete location sidebar/Sheet and post-create link banner are not rendered. | Property-local | Low |
| [apps/src/features/properties/components/room-pages.tsx](apps/src/features/properties/components/room-pages.tsx) | Added | A / M | B — UI | Committed layer adds Room routes. Current RoomList is a validated legacy redirect to Property Rooms; RoomDetail reuses shared facts/editor-entry and versioned forms; direct RoomCreate remains supported. | Property-local | Low |
| [apps/src/features/properties/components/room-presentation.tsx](apps/src/features/properties/components/room-presentation.tsx) | Added | A / M | B — UI | Introduces canonical status text, lossless money formatting and location fallback; local compact status labels serve tiles, with compact status native titles removed. | Property-local | Low |
| [apps/src/features/properties/components/room-preview-drawer.tsx](apps/src/features/properties/components/room-preview-drawer.tsx) | Added | — / U | B — UI | New URL-driven Sheet: guarded read query, shared Room facts, fresh-authority editor entry, embedded forms, busy close prevention and deliberate focus/history restoration. | Property-local | Low |
| [apps/src/features/properties/components/room-results.tsx](apps/src/features/properties/components/room-results.tsx) | Added | A / M | B — UI | Introduces responsive table/cards. Current row action is one shared-primitive eye Quick View button; Room-code links retain Detail navigation. Action-column CSS is local and fallback Detail behavior remains when no preview callback is supplied. | Property-local | Low |
| [apps/src/features/properties/components/room-scope-navigation.tsx](apps/src/features/properties/components/room-scope-navigation.tsx) | Added | — / U | B — UI | New standalone disclosure-based location navigator with paged Building/Floor choices. Current RoomWorkspace no longer imports or mounts it; static consumer absence is a review candidate, not a deletion instruction. | Property-local | Low |
| [apps/src/features/properties/components/scope-workspace-links.tsx](apps/src/features/properties/components/scope-workspace-links.tsx) | Added | — / U | B — UI | New shared feature links connect Building/Floor configuration to scoped Rooms or Structure using validated navigation helpers and existing link-button presentation. | Property-local | Low |
| [apps/src/features/properties/components/structure-floor-selector.tsx](apps/src/features/properties/components/structure-floor-selector.tsx) | Added | — / U | B — UI | New controlled selected-Floor UI: Tabs for loaded choices, remote discovery for larger/filtered collections, empty versus filtered-empty/loading/error handling and contextual actions. Width and selector-open state affect composition. | Property-local | Low |
| [apps/src/features/properties/components/structure-load-more.tsx](apps/src/features/properties/components/structure-load-more.tsx) | Added | — / U | B — UI | New guarded append/prepend controls with explicit retry, announcements, keyboard focus and visible-anchor scroll compensation; no automatic eager traversal is implied. | Property-local | Low |
| [apps/src/features/properties/components/structure-room-section.tsx](apps/src/features/properties/components/structure-room-section.tsx) | Added | — / U | B — UI | New reusable independent/Floor Room section owning the Structure Room query, permission/lifecycle gating, progress, empty/error rendering and contextual Add tile. | Property-local | Low |
| [apps/src/features/properties/hooks/use-building-form.ts](apps/src/features/properties/hooks/use-building-form.ts) | Modified | — / M | C — Hooks | Adds optional create-result callback after the existing command finish path; direct create routing and mutation/cache/authorization ownership remain in the existing form hook. | Property-local | Medium |
| [apps/src/features/properties/hooks/use-floor-form.ts](apps/src/features/properties/hooks/use-floor-form.ts) | Modified | — / M | C — Hooks | Adds create-result callback and recoverCreated read/invalidation completion. Existing versioned create/edit/lifecycle command and ancestor checks remain. | Property-local | Medium |
| [apps/src/features/properties/hooks/use-hierarchy-draft.ts](apps/src/features/properties/hooks/use-hierarchy-draft.ts) | Modified | — / M | C — Hooks | Adds resetDraft for consecutive Room creation: clear snapshot/created guard, adopt retained form defaults and reset lifecycle reason/confirmation. Existing consumers use unchanged defaults. | Feature-shared | Medium |
| [apps/src/features/properties/hooks/use-hierarchy-filters.ts](apps/src/features/properties/hooks/use-hierarchy-filters.ts) | Modified | — / M | C — Hooks | Adds namespaced key maps, branch reset identity and optional projected URL source. Debounce/IME, owned signature, validation and history writes replace global-query-string coupling; reset/status actions now push history by default while idle search replaces. | Feature-shared | Medium |
| [apps/src/features/properties/hooks/use-hierarchy-location-pages.ts](apps/src/features/properties/hooks/use-hierarchy-location-pages.ts) | Added | — / U | C — Hooks | New 50-record server-paged selector query over Building or Floor endpoints, actor/Property/branch/search/status keyed, with stable-ID deduplication and total-count-based next-page calculation. | Feature-shared | Medium |
| [apps/src/features/properties/hooks/use-property-command.ts](apps/src/features/properties/hooks/use-property-command.ts) | Modified | M / — | C — Hooks | Committed integration adds the optional Room error-localization flag to the feature-shared command hook; validation/field-error mapping can use Room names. Authority refresh, running guard and feedback-owned cache refresh remain core responsibilities. | Feature-shared | High |
| [apps/src/features/properties/hooks/use-room-editor-entry.ts](apps/src/features/properties/hooks/use-room-editor-entry.ts) | Added | — / U | C — Hooks | New fresh editor-entry boundary: revalidate current authority, fetch the newest scoped Room snapshot, gate lifecycle eligibility, ignore obsolete generations and isolate actor/revision/entity identity. | Property-local | Medium |
| [apps/src/features/properties/hooks/use-room-filters.test.tsx](apps/src/features/properties/hooks/use-room-filters.test.tsx) | Added | — / U | F — Supporting | Test evidence for a late composition end cannot overwrite %s; pending valid text commits atomically and does not later close preview; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/hooks/use-room-filters.ts](apps/src/features/properties/hooks/use-room-filters.ts) | Added | A / M | C — Hooks | Introduces Room URL criteria and text drafts; local delta adds atomic text/explicit actions, preview handoff, independent/location exclusion, resetAll, history synchronization and stale-IME cancellation. Pagination and unrelated namespaces are preserved selectively. | Property-local | Medium |
| [apps/src/features/properties/hooks/use-room-form.ts](apps/src/features/properties/hooks/use-room-form.ts) | Added | A / M | C — Hooks | Introduces versioned Room command workflow and ancestor reads. Local delta adds explicit independent/paired modes, completion intent, committed-read synchronization, duplicate/in-flight guards, stale snapshot detection, consecutive reset and callback/busy APIs. | Property-local | High |
| [apps/src/features/properties/hooks/use-room-locations.ts](apps/src/features/properties/hooks/use-room-locations.ts) | Added | A / M | C — Hooks | Replaces the initial broad location lookup with per-open debounced server search, paged options, selected-detail hydration and optional active-only filtering, delegating reads to useHierarchyLocationPages. | Property-local | Medium |
| [apps/src/features/properties/hooks/use-room-position.test.ts](apps/src/features/properties/hooks/use-room-position.test.ts) | Added | — / U | F — Supporting | Test evidence for clears saved positions when the old session cache is removed outside the workspace; isolates query clients and ignores delayed removal of an earlier revision; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/hooks/use-room-position.ts](apps/src/features/properties/hooks/use-room-position.ts) | Added | — / U | C — Hooks | New per-QueryClient/actor-revision bounded position cache with table scroll and Room/Quick View focus restoration; local filter actions retain focus while POP and explicit restore still use saved positions. | Property-local | High |
| [apps/src/features/properties/hooks/use-room-preview.ts](apps/src/features/properties/hooks/use-room-preview.ts) | Added | — / U | C — Hooks | New roomPreviewId parser/navigation wrapper with identity/provenance history markers. Close uses Back only for a known matching origin, otherwise removes preview via replace. | Property-local | High |
| [apps/src/features/properties/hooks/use-structure-pages.ts](apps/src/features/properties/hooks/use-structure-pages.ts) | Added | — / U | C — Hooks | New independent infinite-query families with fixed 20-record anchors, explicit earlier/later pages, stable-ID merge, later-page error direction and 401/403/404 suppression of previously cached items. | Property-local | High |
| [apps/src/features/properties/hooks/use-structure-position.ts](apps/src/features/properties/hooks/use-structure-position.ts) | Added | — / U | C — Hooks | New per-client/revision Structure scroll/focus cache, sorted workspace URL keys, bounded 20 entries and readiness-gated animation-frame restoration; selected entity data keys identify targets. | Property-local | High |
| [apps/src/features/properties/hooks/use-structure-search.ts](apps/src/features/properties/hooks/use-structure-search.ts) | Added | — / U | C — Hooks | New canonical Structure URL owner and branch projections; merges sibling asynchronous writes, persists open/selected state per Building and uses replace for automatic Floor defaults. | Property-local | High |
| [apps/src/features/properties/lib/property-navigation.test.ts](apps/src/features/properties/lib/property-navigation.test.ts) | Modified | M / M | F — Supporting | Test evidence for directory and creation are independent of remembered scope; canonicalize missing scope but reject explicit mismatches before requests; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/property-navigation.ts](apps/src/features/properties/lib/property-navigation.ts) | Modified | M / M | A — Routes/URL | Adds scoped Room endpoints/legacy redirects and validated return helpers; local delta supports workspace namespaces, fixed-location handoffs, Structure links and return to an open secondary Building branch. URL intent is not authority. | Property-local | High |
| [apps/src/features/properties/lib/room-list-scope.test.ts](apps/src/features/properties/lib/room-list-scope.test.ts) | Added | A / — | F — Supporting | Test evidence for Room filtering is independent from hierarchy filtering; route scope cannot be broadened by optional filters; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/room-list-scope.ts](apps/src/features/properties/lib/room-list-scope.ts) | Added | A / M | A — Routes/URL | Introduces fixed Property/Building/Floor Room scopes and namespaced parsing; adds independent scope/filter and rejects independent/location contradictions through the shared schema. | Property-local | Medium |
| [apps/src/features/properties/lib/room-navigation.test.ts](apps/src/features/properties/lib/room-navigation.test.ts) | Added | A / — | F — Supporting | Test evidence for Room routes preserve Property scope and filters while rejecting conflicting scope; Audit returns only to the scoped Room detail; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/room-validation.test.ts](apps/src/features/properties/lib/room-validation.test.ts) | Added | — / U | F — Supporting | Test evidence for backend pair validation maps to an actionable Floor error; backend independent filter conflict keeps its filter identity; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/room-validation.ts](apps/src/features/properties/lib/room-validation.ts) | Added | A / M | E — Infrastructure | Introduces localized server/client Room field errors; local delta maps BuildingId/FloorId and paired-location errors to form fields. | Property-local | Low |
| [apps/src/features/properties/lib/room-workspace-transitions.test.ts](apps/src/features/properties/lib/room-workspace-transitions.test.ts) | Added | — / U | F — Supporting | Test evidence for retains a validated preview on an Audit round trip without allowing return chains; preserves pagination for unchanged drafts and excludes preview from list identity; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/room-workspace-transitions.ts](apps/src/features/properties/lib/room-workspace-transitions.ts) | Added | — / U | A — Routes/URL | New pure pending-text-to-URL commit and preview-free sorted background-search helpers shared by filters, preview and restoration. | Property-local | Medium |
| [apps/src/features/properties/lib/structure-search.test.ts](apps/src/features/properties/lib/structure-search.test.ts) | Added | — / U | F — Supporting | Test evidence for multiple branches retain independent selections, filters and legacy return URLs; branch URL validation rejects malformed state: %s; current execution not performed. | Property-local | Low |
| [apps/src/features/properties/lib/structure-search.ts](apps/src/features/properties/lib/structure-search.ts) | Added | — / U | A — Routes/URL | New pure Structure branch read/project/update helpers; legacy active keys override that branch, while structureBranches retains siblings. Dependent selection changes clear only owned pagination/preview state. | Property-local | High |
| [apps/src/lib/api-client.test.ts](apps/src/lib/api-client.test.ts) | Modified | M / — | F — Supporting | Test evidence for lossless responses preserve numeric tokens and normalize error responses; lossless requests retain exact rent and retry with the same parser after authentication recovery; current execution not performed. | Shared / cross-module | High |
| [apps/src/lib/api-client.ts](apps/src/lib/api-client.ts) | Modified | M / — | E — Infrastructure | Adds opt-in lossless RequestOptions and response transform preserving all JSON number tokens as strings; default requests retain Axios behavior. Room adapters opt in, while ordinary API consumers retain the same exported methods. | Shared / cross-module | High |
| [apps/src/lib/api-routes.ts](apps/src/lib/api-routes.ts) | Modified | M / — | E — Infrastructure | Adds property-scoped Room collection/detail/lifecycle endpoint builders to the shared route catalog. | Shared / cross-module | High |
| [apps/src/lib/property-workspace-search.ts](apps/src/lib/property-workspace-search.ts) | Added | — / U | A — Routes/URL | New shared URL vocabulary, alias canonicalization, strict preview/workspace validation and branch JSON schema with a 64,000-character bound; consumed by Property navigation and Audit origins. | Shared / cross-module | High |
| [apps/src/lib/query-keys.test.ts](apps/src/lib/query-keys.test.ts) | Modified | — / M | F — Supporting | Test evidence for Room false/omitted independent filters share a key without mutating input; independent Room pages remain decoded, scoped, and refreshable across actor revisions; current execution not performed. | Shared / cross-module | High |
| [apps/src/lib/query-keys.ts](apps/src/lib/query-keys.ts) | Modified | M / M | D — Data/cache | Adds Room resources in the committed layer; local delta normalizes independent false/omitted keys, adds separate Structure families and paged location shapes, recognizes them in key validation and maps them into existing resource refresh policies. | Shared / cross-module | High |
| [apps/src/lib/room-query-filters.ts](apps/src/lib/room-query-filters.ts) | Added | — / U | D — Data/cache | New low-level Room query type and false/omitted independent-only normalization shared by schemas and key factories to align wire/cache identity. | Shared / cross-module | High |
| [apps/src/testing/mocks/access-fixtures.ts](apps/src/testing/mocks/access-fixtures.ts) | Modified | M / — | F — Supporting | Adds Room fixture storage/reset to shared mock datasets; does not modify production authorization. | Supporting | Low |
| [apps/src/testing/mocks/handlers.ts](apps/src/testing/mocks/handlers.ts) | Modified | M / — | F — Supporting | Registers Room MSW handlers in the common mock composition. | Supporting | Low |
| [apps/src/testing/mocks/property-handlers.ts](apps/src/testing/mocks/property-handlers.ts) | Modified | M / — | F — Supporting | Adds mock parent lifecycle blockers when non-inactive descendant Rooms exist, preserving mock scope/version checks. | Supporting | Low |
| [apps/src/testing/mocks/room-handlers.test.ts](apps/src/testing/mocks/room-handlers.test.ts) | Added | — / U | F — Supporting | Test evidence for independent filtering precedes totalCount and pagination within the Property; false and omission return all scoped Rooms, including located Rooms; current execution not performed. | Supporting | Low |
| [apps/src/testing/mocks/room-handlers.ts](apps/src/testing/mocks/room-handlers.ts) | Added | A / M | F — Supporting | Adds scoped Room MSW CRUD/lifecycle/read projection and version/access checks; local delta mirrors independent-only and paired-location contracts. Mock fidelity is not backend proof. | Supporting | Low |
| [apps/yarn.lock](apps/yarn.lock) | Modified | M / — | F — Supporting | Lockfile entries corresponding to committed lossless-json and Popover changes. | Supporting | Low |
| [docs/README.md](docs/README.md) | Modified | M / M | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/always-visible-room-filters-verification.md](docs/evidence/always-visible-room-filters-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/flexible-room-location-p0-p1-verification.md](docs/evidence/flexible-room-location-p0-p1-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/flexible-room-location-p2-p6-verification.md](docs/evidence/flexible-room-location-p2-p6-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/minimal-structure-refinement-verification.md](docs/evidence/minimal-structure-refinement-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/quiet-creation-feedback-verification.md](docs/evidence/quiet-creation-feedback-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/room-browsing-refinement-verification.md](docs/evidence/room-browsing-refinement-verification.md) | Added | A / M | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/room-create-modal-refinement-verification.md](docs/evidence/room-create-modal-refinement-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/room-eye-action-verification.md](docs/evidence/room-eye-action-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/room-workspace-phase-3-verification.md](docs/evidence/room-workspace-phase-3-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/room-workspace-verification.md](docs/evidence/room-workspace-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/rooms-fullwidth-workspace-verification.md](docs/evidence/rooms-fullwidth-workspace-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/structure-explorer-final-polish-verification.md](docs/evidence/structure-explorer-final-polish-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/evidence/structure-multiple-building-verification.md](docs/evidence/structure-multiple-building-verification.md) | Added | — / U | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/implementation/plans/flexible-room-location-structure-explorer-plan.md](docs/implementation/plans/flexible-room-location-structure-explorer-plan.md) | Added | — / U | F — Supporting | Planning/support guidance; not proof of implementation. | Supporting | Low |
| [docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md](docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md) | Added | — / U | F — Supporting | Planning/support guidance; not proof of implementation. | Supporting | Low |
| [docs/implementation/plans/room-api-integration-plan.md](docs/implementation/plans/room-api-integration-plan.md) | Added | A / M | F — Supporting | Planning/support guidance; not proof of implementation. | Supporting | Low |
| [docs/implementation/plans/room-workspace-phase-3-plan.md](docs/implementation/plans/room-workspace-phase-3-plan.md) | Added | — / U | F — Supporting | Planning/support guidance; not proof of implementation. | Supporting | Low |
| [docs/integration/contracts/openapi-2026-10-29.json](docs/integration/contracts/openapi-2026-10-29.json) | Added | A / — | F — Supporting | Committed OpenAPI contract snapshot; Room endpoint/DTO reference predating independentOnly. Not proof of a deployed server. | Supporting | Low |
| [docs/integration/current-api-integration.md](docs/integration/current-api-integration.md) | Modified | M / M | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/ui/operational-ui-contracts.md](docs/ui/operational-ui-contracts.md) | Modified | M / M | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |
| [docs/ui/page-surface-inventory.md](docs/ui/page-surface-inventory.md) | Modified | — / M | F — Supporting | Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. | Supporting | Low |

### Per-file evidence dossiers

Every dossier records its before/after surface, dependencies/consumers and reproducible diff evidence. New files have no fabricated prior responsibility. For tests, exact title deltas and current behavioral assertions are further indexed in section H. Consumer paths are static imports/reexports; dynamic runtime imports, prop forwarding and component instantiation are not equivalent to a proven runtime call graph.

#### C001. `apps/e2e/compact-property-modals.spec.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 205 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 205 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for `compact create dialogs preserve lists, focus and dismissal at ${width}px`; current execution not performed. Current size: 219 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Uncommitted diff evidence:** `@@ -30,8 +30,12 @@ for (const width of [375, 768, 1440]) {`; `@@ -122,7 +126,10 @@ for (const width of [375, 768, 1440]) {`; `@@ -137,12 +144,19 @@ for (const width of [375, 768, 1440]) {`.
- **Found test declarations:** L18: `compact create dialogs preserve lists, focus and dismissal at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/compact-property-modals.spec.ts:1–219`; SHA-256 `a926f860792081d639e2353ced576e46d77696927528ebb5c161c4722443c45c`. Review full sides with `git show 59b0319:apps/e2e/compact-property-modals.spec.ts`, `git show HEAD:apps/e2e/compact-property-modals.spec.ts`, and `git diff HEAD -- apps/e2e/compact-property-modals.spec.ts` as applicable.

#### C002. `apps/e2e/form-validation-layout.spec.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 46 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 47 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for `Building validation keeps inputs and dialog actions in place at ${width}px`; current execution not performed. Current size: 47 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -9,6 +9,7 @@ for (const width of [375, 768, 1440]) {`.
- **Uncommitted diff evidence:** `@@ -11,7 +11,7 @@ for (const width of [375, 768, 1440]) {`.
- **Found test declarations:** L4: `Building validation keeps inputs and dialog actions in place at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/form-validation-layout.spec.ts:1–47`; SHA-256 `78c50e8defee594a29acba1fe1bc336330d71da387cd94f6931ec686587998ae`. Review full sides with `git show 59b0319:apps/e2e/form-validation-layout.spec.ts`, `git show HEAD:apps/e2e/form-validation-layout.spec.ts`, and `git diff HEAD -- apps/e2e/form-validation-layout.spec.ts` as applicable.

#### C003. `apps/e2e/hierarchy-workflows.spec.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 315 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 322 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for `nested Building/Floor create, edit, lifecycle and list return at ${width}px`; read-only hierarchy has facts and navigation without commands; current execution not performed. Current size: 321 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -10,6 +10,8 @@ const signIn = async (page: Page, path: string, actor = 'owner') => {`; `@@ -207,7 +209,11 @@ for (const width of [375, 768, 1440]) {`; `@@ -244,6 +250,7 @@ test.describe('200 percent zoom-equivalent reflow', () => {`.
- **Uncommitted diff evidence:** `@@ -43,7 +43,7 @@ for (const width of [375, 768, 1440]) {`; `@@ -51,20 +51,17 @@ for (const width of [375, 768, 1440]) {`; `@@ -79,8 +76,9 @@ for (const width of [375, 768, 1440]) {`; `@@ -253,7 +251,7 @@ test.describe('200 percent zoom-equivalent reflow', () => {`; `@@ -262,10 +260,11 @@ test.describe('200 percent zoom-equivalent reflow', () => {`.
- **Found test declarations:** L31: `nested Building/Floor create, edit, lifecycle and list return at ${width}px`; L221: read-only hierarchy has facts and navigation without commands; L233: 200 percent zoom-equivalent reflow; L235: hierarchy keyboard editing and discard remain accessible. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/hierarchy-workflows.spec.ts:1–321`; SHA-256 `24f79645d419001ce67ea2de03723c4b0905f20a126fbdee80fa00a8d1232730`. Review full sides with `git show 59b0319:apps/e2e/hierarchy-workflows.spec.ts`, `git show HEAD:apps/e2e/hierarchy-workflows.spec.ts`, and `git diff HEAD -- apps/e2e/hierarchy-workflows.spec.ts` as applicable.

#### C004. `apps/e2e/live/room-location.live.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for Room live prerequisites and runtime contract are explicit; Authenticated isolated Room location acceptance; current execution not performed. Current size: 286 lines.
- **Dependencies:** `@playwright/test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L286; no Git preimage exists.
- **Found test declarations:** L36: Room live prerequisites and runtime contract are explicit; L59: Authenticated isolated Room location acceptance; L65: server independent filtering, pagination, paired validation and explorer reads; L179: independent creation, versioned editing and lifecycle use the real backend. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/live/room-location.live.spec.ts:1–286`; SHA-256 `d430b1eda15fcd0fb805a0399f30ee09520a4c4a182b221272516e2777d99fcb`. Review full sides with `git show 59b0319:apps/e2e/live/room-location.live.spec.ts`, `git show HEAD:apps/e2e/live/room-location.live.spec.ts`, and `git diff HEAD -- apps/e2e/live/room-location.live.spec.ts` as applicable.

#### C005. `apps/e2e/properties-ui-consistency.spec.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 249 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 250 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for `Properties controls, breadcrumbs and nonmodal actions at ${width}px`; current execution not performed. Current size: 216 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -11,6 +11,7 @@ for (const width of [375, 768, 1440]) {`.
- **Uncommitted diff evidence:** `@@ -19,62 +19,24 @@ for (const width of [375, 768, 1440]) {`; `@@ -85,12 +47,13 @@ for (const width of [375, 768, 1440]) {`; `@@ -104,17 +67,20 @@ for (const width of [375, 768, 1440]) {`; `@@ -149,7 +115,7 @@ for (const width of [375, 768, 1440]) {`.
- **Found test declarations:** L6: `Properties controls, breadcrumbs and nonmodal actions at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/properties-ui-consistency.spec.ts:1–216`; SHA-256 `69e1fd47cc3d3e29d3f5b3cf97d3ba9fa3f5a9008c181e14a01f3ca427f9775e`. Review full sides with `git show 59b0319:apps/e2e/properties-ui-consistency.spec.ts`, `git show HEAD:apps/e2e/properties-ui-consistency.spec.ts`, and `git diff HEAD -- apps/e2e/properties-ui-consistency.spec.ts` as applicable.

#### C006. `apps/e2e/property-workflows.spec.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 130 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 130 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for `Property creation, edit and lifecycle at ${width}px`; current execution not performed. Current size: 127 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Uncommitted diff evidence:** `@@ -47,8 +47,9 @@ for (const width of [375, 768, 1440]) {`; `@@ -59,9 +60,7 @@ for (const width of [375, 768, 1440]) {`; `@@ -77,9 +76,7 @@ for (const width of [375, 768, 1440]) {`.
- **Found test declarations:** L19: `Property creation, edit and lifecycle at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/property-workflows.spec.ts:1–127`; SHA-256 `34b30fa766024c80c269df9935f69c461a93a29b1cad3ae8a02345558b5aec31`. Review full sides with `git show 59b0319:apps/e2e/property-workflows.spec.ts`, `git show HEAD:apps/e2e/property-workflows.spec.ts`, and `git diff HEAD -- apps/e2e/property-workflows.spec.ts` as applicable.

#### C007. `apps/e2e/quiet-hierarchy-create.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for `Structure creation stays quiet and preserves open branches at ${width}px`; current execution not performed. Current size: 94 lines.
- **Dependencies:** `./mock-test` (L1, import); `./room-phase3-fixtures` (L2, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L94; no Git preimage exists.
- **Found test declarations:** L5: `Structure creation stays quiet and preserves open branches at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/quiet-hierarchy-create.spec.ts:1–94`; SHA-256 `3875515861191e903f6292122ff1451b8a81ed5425b350c675e0f0e42a482453`. Review full sides with `git show 59b0319:apps/e2e/quiet-hierarchy-create.spec.ts`, `git show HEAD:apps/e2e/quiet-hierarchy-create.spec.ts`, and `git diff HEAD -- apps/e2e/quiet-hierarchy-create.spec.ts` as applicable.

#### C008. `apps/e2e/room-browsing.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 220 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for `Property tabs and scoped Building/Floor rooms at ${width}px`; current execution not performed. Current size: 251 lines.
- **Dependencies:** `./mock-test` (L1, import); `./structure-test-helpers` (L2, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,220 @@`.
- **Uncommitted diff evidence:** `@@ -1,4 +1,5 @@`; `@@ -37,10 +38,21 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -83,6 +95,7 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -92,13 +105,38 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -112,31 +150,21 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -147,7 +175,10 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -176,8 +207,11 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -187,6 +221,7 @@ for (const width of [375, 768, 1024, 1440]) {`; `@@ -194,26 +229,22 @@ for (const width of [375, 768, 1024, 1440]) {`.
- **Found test declarations:** L15: `Property tabs and scoped Building/Floor rooms at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/room-browsing.spec.ts:1–251`; SHA-256 `c9d296754e3b08d05f9bf2ac664deca1ebe9da346846fb3eb6799e385176351f`. Review full sides with `git show 59b0319:apps/e2e/room-browsing.spec.ts`, `git show HEAD:apps/e2e/room-browsing.spec.ts`, and `git diff HEAD -- apps/e2e/room-browsing.spec.ts` as applicable.

#### C009. `apps/e2e/room-phase3-fixtures.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Reusable synthetic Room/Building/Floor browser fixtures and viewport/overflow assertions. Current size: 87 lines.
- **Current public surface:** `roomPropertyId` (L3), `roomBuildingId` (L4), `roomFloorId` (L5), `previewRoomId` (L6), `prepareRoomWorkspace` (L8), `expectNoRoomOverflow` (L81).
- **Callable parameter/interface evidence:**

```typescript
prepareRoomWorkspace(page: Page, width: number, manyLocations = false) // apps/e2e/room-phase3-fixtures.ts:8
```

```typescript
expectNoRoomOverflow(page: Page) // apps/e2e/room-phase3-fixtures.ts:81
```
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** `apps/e2e/quiet-hierarchy-create.spec.ts:2`; `apps/e2e/room-quick-operations.spec.ts:2`; `apps/e2e/room-scope-navigation.spec.ts:2`; `apps/e2e/structure-explorer.spec.ts:2`.
- **Addition evidence:** untracked file, full current source L1–L87; no Git preimage exists.
- **Snapshot evidence:** `apps/e2e/room-phase3-fixtures.ts:1–87`; SHA-256 `3cb3633c7cab28b9828976c26b3185564025e9645b3fac798a1c4347a8f4e0aa`. Review full sides with `git show 59b0319:apps/e2e/room-phase3-fixtures.ts`, `git show HEAD:apps/e2e/room-phase3-fixtures.ts`, and `git diff HEAD -- apps/e2e/room-phase3-fixtures.ts` as applicable.

#### C010. `apps/e2e/room-quick-operations.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for `dirty drawer dismissal and browser history guard at ${width}px`; `preview, embedded edit, lifecycle and focus return at ${width}px`; current execution not performed. Current size: 184 lines.
- **Dependencies:** `./mock-test` (L1, import); `./room-phase3-fixtures` (L2, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L184; no Git preimage exists.
- **Found test declarations:** L9: `dirty drawer dismissal and browser history guard at ${width}px`; L42: `preview, embedded edit, lifecycle and focus return at ${width}px`; L149: `consecutive creation keeps one dialog and exact defaults at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/room-quick-operations.spec.ts:1–184`; SHA-256 `c5c66885c3470d5d9b803c98618cd02cf77daf0ffa01835431bcd21945695a1a`. Review full sides with `git show 59b0319:apps/e2e/room-quick-operations.spec.ts`, `git show HEAD:apps/e2e/room-quick-operations.spec.ts`, and `git diff HEAD -- apps/e2e/room-quick-operations.spec.ts` as applicable.

#### C011. `apps/e2e/room-scope-navigation.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for `full-width dropdown filters, chips and history at ${width}px`; current execution not performed. Current size: 144 lines.
- **Dependencies:** `./mock-test` (L1, import); `./room-phase3-fixtures` (L2, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L144; no Git preimage exists.
- **Found test declarations:** L10: `full-width dropdown filters, chips and history at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/room-scope-navigation.spec.ts:1–144`; SHA-256 `540814af274d2b7b8dfbdee9265595d5435fa0966c89fe679003870baf0fd2ef`. Review full sides with `git show 59b0319:apps/e2e/room-scope-navigation.spec.ts`, `git show HEAD:apps/e2e/room-scope-navigation.spec.ts`, and `git diff HEAD -- apps/e2e/room-scope-navigation.spec.ts` as applicable.

#### C012. `apps/e2e/room-workspace.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for `room detail return restores list position and filters at ${width}px`; current execution not performed. Current size: 136 lines.
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L136; no Git preimage exists.
- **Found test declarations:** L5: `room detail return restores list position and filters at ${width}px`. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/room-workspace.spec.ts:1–136`; SHA-256 `2175ebd99cc962094471052f4c856f1cbe5bd884d784825500c9f8910260f224`. Review full sides with `git show 59b0319:apps/e2e/room-workspace.spec.ts`, `git show HEAD:apps/e2e/room-workspace.spec.ts`, and `git diff HEAD -- apps/e2e/room-workspace.spec.ts` as applicable.

#### C013. `apps/e2e/structure-explorer.spec.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for `multiple Buildings retain independent Floors, pagination and detail return at ${width}px`; `Structure lazy browsing, independent pagination, detail return and contextual create at ${width}px`; current execution not performed. Current size: 809 lines.
- **Dependencies:** `./mock-test` (L1, import); `./room-phase3-fixtures` (L2, import); `./structure-test-helpers` (L8, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L809; no Git preimage exists.
- **Found test declarations:** L14: `multiple Buildings retain independent Floors, pagination and detail return at ${width}px`; L191: `Structure lazy browsing, independent pagination, detail return and contextual create at ${width}px`; L377: `Room creation layout, validation and scrolling at ${width}px`; L423: embedded Floor creation retains one Sheet and restores Room draft focus; L452: progressive controls keep keyboard focus and bound large hierarchy reads at 1920px; L544: legacy anchor loads one page and prepends without replacing or shifting its visible tiles; L616: final polish keeps three-field Room and Add tiles equal and Floor tabs keyboard-accessible; L736: empty Buildings and filtered Floor misses present distinct actionable states. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/e2e/structure-explorer.spec.ts:1–809`; SHA-256 `e754d1674ede48d4a62bf7988e6b88093595dad0ba5914d464afa9b6e3ee2382`. Review full sides with `git show 59b0319:apps/e2e/structure-explorer.spec.ts`, `git show HEAD:apps/e2e/structure-explorer.spec.ts`, and `git diff HEAD -- apps/e2e/structure-explorer.spec.ts` as applicable.

#### C014. `apps/e2e/structure-test-helpers.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Shared browser Floor-selection helper for both Tabs and searchable selectors; source evidence below. Current size: 22 lines.
- **Current public surface:** `chooseStructureFloor` (L3).
- **Callable parameter/interface evidence:**

```typescript
chooseStructureFloor(page: Page, name: string) // apps/e2e/structure-test-helpers.ts:3
```
- **Dependencies:** `./mock-test` (L1, import).
- **Static import consumers:** `apps/e2e/room-browsing.spec.ts:2`; `apps/e2e/structure-explorer.spec.ts:8`.
- **Addition evidence:** untracked file, full current source L1–L22; no Git preimage exists.
- **Snapshot evidence:** `apps/e2e/structure-test-helpers.ts:1–22`; SHA-256 `49b5156d71f49dfd740109dc6b9b30fb68f937fea84650873bf3f2acecd6d9e1`. Review full sides with `git show 59b0319:apps/e2e/structure-test-helpers.ts`, `git show HEAD:apps/e2e/structure-test-helpers.ts`, and `git diff HEAD -- apps/e2e/structure-test-helpers.ts` as applicable.

#### C015. `apps/package.json`

- **Responsibility before baseline:** Existing F — Supporting surface; 126 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 127 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Committed lossless-json addition and exact Radix Popover version pin; no working-tree dependency delta. Current size: 127 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -36,7 +36,7 @@`; `@@ -51,6 +51,7 @@`.
- **Snapshot evidence:** `apps/package.json:1–127`; SHA-256 `13831703087b907fc5025cb21db19ffe906ccb4cb43b9cf31ac013bc6591a9d9`. Review full sides with `git show 59b0319:apps/package.json`, `git show HEAD:apps/package.json`, and `git diff HEAD -- apps/package.json` as applicable.

#### C016. `apps/src/app/__tests__/hierarchy-acceptance.test.tsx`

- **Responsibility before baseline:** Existing F — Supporting surface; 737 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 737 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for %s filters hide failed cached reads and detail links retain list context; pending Building write blocks duplicate submit and dismissal until authoritative completion; current execution not performed. Current size: 768 lines.
- **Dependencies:** `@tanstack/react-query` (L1, import); `@testing-library/react` (L2, import); `msw` (L3, import); `react-router` (L4, import); `@/app/routes/app/properties` (L6, import); `@/app/routes/app/root` (L7, import); `@/components/ui/notifications` (L8, import); `@/features/properties/hooks/use-property-command` (L9, import); `@/lib/api-routes` (L10, import); `@/lib/property-context` (L11, import); `@/lib/query-keys` (L15, import); `@/lib/session/http-session-port` (L16, import); `@/lib/session/token-store` (L17, import); `@/testing/mocks/access-fixtures` (L18, import); `@/testing/mocks/handlers` (L27, import); `@/testing/mocks/server` (L28, import); `@/testing/test-utils` (L29, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `useNotifications.setState` L44, `useNotifications.getInitialState` L44, `usePropertyContext` L59, `usePropertyCommand` L60, `useQueryClient` L61, `useNotifications.getState` L274, `useNotifications.getState` L301, `useNotifications.getState` L338, `useNotifications.getState` L341, `useNotifications.getState` L372, `useNotifications.getState` L373, `useNotifications.getState` L376.
- **Committed diff evidence:** `@@ -108,7 +108,7 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -367,7 +367,7 @@ const createCases = [`.
- **Uncommitted diff evidence:** `@@ -115,13 +115,17 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -132,30 +136,37 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -163,7 +174,7 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -175,12 +186,18 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -189,7 +206,7 @@ test.each(['buildings', 'floors'] as const)(`; `@@ -390,7 +407,15 @@ test.each(createCases)(`; `@@ -444,7 +469,9 @@ test.each(createCases)(`; `@@ -478,7 +505,9 @@ test.each(createCases)(`; `@@ -540,7 +569,9 @@ test.each(createCases)(`.
- **Found test declarations:** L105: %s filters hide failed cached reads and detail links retain list context; L213: pending Building write blocks duplicate submit and dismissal until authoritative completion; L248: permission loss during Floor editing preserves the draft with one API notification and no write; L278: background %s refresh never overwrites draft or accepted revision; L305: committed Floor save with failed refetch shows one warning and never repeats the write; L343: server Floor order validation maps its wire field once and focuses the field; L397: $noun creation opens a modal and retains the filtered list after success; L449: $noun committed creation stays blocked without recovery controls or repeated writes; L502: $noun create command is absent for read-only actors; L515: Floor invalid integer/range inputs produce Vietnamese errors without writes; L544: $noun saving blocks modal dismissal and duplicate creation; L597: Floor creation remains committed without recovery controls when the parent detail refresh fails; L644: stable scoped authorization reads the actor once and invalid/no-op submits read neither authority nor write; L668: pending authority rejects a Property switch without adopting the old scope error; L705: mismatched fresh access revision rejects authority and cannot enable a command; L724: %s deep link canonicalizes scope and renders the path target. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:1–768`; SHA-256 `8da5a46ff76a2d6c12ef0a7cd572e9708725bee91f4bf19d976683d456801880`. Review full sides with `git show 59b0319:apps/src/app/__tests__/hierarchy-acceptance.test.tsx`, `git show HEAD:apps/src/app/__tests__/hierarchy-acceptance.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/hierarchy-acceptance.test.tsx` as applicable.

#### C017. `apps/src/app/__tests__/property-workflows.test.tsx`

- **Responsibility before baseline:** Existing F — Supporting surface; 316 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 319 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for invalid creation focuses the first field without a write; valid creation navigates to committed Property; read-only actors see facts and Building rows without administration commands; current execution not performed. Current size: 338 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `msw` (L2, import); `react-router` (L3, import); `@/app/routes/app/properties` (L5, import); `@/app/routes/app/root` (L6, import); `@/components/ui/notifications` (L7, import); `@/lib/api-routes` (L8, import); `@/lib/session/http-session-port` (L9, import); `@/lib/session/token-store` (L10, import); `@/testing/mocks/access-fixtures` (L11, import); `@/testing/mocks/handlers` (L17, import); `@/testing/mocks/server` (L18, import); `@/testing/test-utils` (L19, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `useNotifications.setState` L34, `useNotifications.getInitialState` L34, `useNotifications.getState` L102, `useNotifications.getState` L148, `useNotifications.getState` L244, `useNotifications.setState` L245.
- **Committed diff evidence:** `@@ -117,6 +117,9 @@ test('invalid creation focuses the first field without a write; valid creation n`; `@@ -274,7 +277,7 @@ test('committed edit with failed refresh stays recoverable without a second writ`.
- **Uncommitted diff evidence:** `@@ -38,9 +38,14 @@ beforeEach(() => {`; `@@ -64,7 +69,7 @@ const mount = async (path: string, role = 'owner') => {`; `@@ -76,9 +81,7 @@ const lifecycleAction = async (name = 'Ngưng hoạt động khu trọ') => {`; `@@ -120,7 +123,7 @@ test('read-only actors see facts and Building rows without administration comman`; `@@ -237,8 +240,24 @@ test('malformed create response blocks duplicate submission without recovery act`.
- **Found test declarations:** L88: invalid creation focuses the first field without a write; valid creation navigates to committed Property; L121: read-only actors see facts and Building rows without administration commands; L136: edit preserves immutable code and sends no semantic no-op write; L163: stale update keeps draft visible and disables resubmission; L191: lifecycle requires reason and confirmation; active descendants preserve the attempted reason; L206: successful lifecycle merges partial response without discarding Property facts; L229: malformed create response blocks duplicate submission without recovery actions; L265: committed edit with failed refresh stays recoverable without a second write; L312: closing and reopening a conflicted editor loads the latest revision. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/property-workflows.test.tsx:1–338`; SHA-256 `8d37a6d4ca49c0846604a22eced72c8049185d89a03593a3fda6b150ee80aff8`. Review full sides with `git show 59b0319:apps/src/app/__tests__/property-workflows.test.tsx`, `git show HEAD:apps/src/app/__tests__/property-workflows.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/property-workflows.test.tsx` as applicable.

#### C018. `apps/src/app/__tests__/room-quick-operations.test.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for preview is addressable and closes through history without changing the list query; invalid preview %s is local and recoverable; current execution not performed. Current size: 594 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `msw` (L2, import); `react-router` (L3, import); `@/app/routes/app/properties` (L5, import); `@/app/routes/app/root` (L6, import); `@/lib/api-routes` (L7, import); `@/lib/session/http-session-port` (L8, import); `@/lib/session/token-store` (L9, import); `@/testing/mocks/access-fixtures` (L10, import); `@/testing/mocks/handlers` (L17, import); `@/testing/mocks/server` (L18, import); `@/testing/test-utils` (L19, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L594; no Git preimage exists.
- **Found test declarations:** L96: preview is addressable and closes through history without changing the list query; L124: invalid preview %s is local and recoverable; L155: pending room text commits atomically with preview and remains after direct close; L172: drawer editing and lifecycle reuse the versioned form and stay on the same URL; L212: dropdown scope selection commits the pending draft without a location sidebar; L257: successive creates retain defaults and reset identity without remounting the dialog; L290: continued create read recovery starts the next draft once and never repeats POST; L326: drawer dismissal discards a draft, while browser navigation keeps the existing guard; L352: a read-only preview has no mutation actions; L367: occupied previews do not offer a generic lifecycle status change; L381: continuation retains an explicitly cleared location instead of restoring the original scope; L401: a late detail response cannot replace another preview identity; L439: a stale embedded edit preserves its draft and blocks another write; L468: an uncertain create response never enables continuation or repeats its write; L490: history opening a preview dismisses an untouched creation overlay instead of stacking forms; L512: a direct preview closes with replace and retains its committed criteria; L529: double clicking continuation cannot create the submitted Room twice; L563: embedded Floor creation uses the same Sheet and preserves the Room edit draft. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/room-quick-operations.test.tsx:1–594`; SHA-256 `33c4733802f692948e6f4fe0995fb933efc8a8e3eb40549a889934a69d9b70c9`. Review full sides with `git show 59b0319:apps/src/app/__tests__/room-quick-operations.test.tsx`, `git show HEAD:apps/src/app/__tests__/room-quick-operations.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/room-quick-operations.test.tsx` as applicable.

#### C019. `apps/src/app/__tests__/room-workflows.test.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 273 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for read-only users browse embedded rooms without creation commands; Room directory displays exact rent and links to a scoped detail; current execution not performed. Current size: 278 lines.
- **Dependencies:** `msw` (L1, import); `react-router` (L2, import); `@/app/routes/app/properties` (L4, import); `@/app/routes/app/root` (L5, import); `@/lib/api-routes` (L6, import); `@/lib/session/http-session-port` (L7, import); `@/lib/session/token-store` (L8, import); `@/testing/mocks/access-fixtures` (L9, import); `@/testing/mocks/handlers` (L14, import); `@/testing/mocks/server` (L15, import); `@/testing/test-utils` (L16, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,273 @@`.
- **Uncommitted diff evidence:** `@@ -218,7 +218,10 @@ test('creates a Room with exact rent and refreshes the directory', async () => {`; `@@ -237,8 +240,8 @@ test('creates a Room with exact rent and refreshes the directory', async () => {`; `@@ -261,7 +264,9 @@ test('stale Room edits keep the draft and block another write', async () => {`.
- **Found test declarations:** L76: read-only users browse embedded rooms without creation commands; L89: Room directory displays exact rent and links to a scoped detail; L112: contradictory Property scope blocks Room requests; L133: Room create rejects invalid inputs before any write; L157: Room lifecycle sends the fresh version and reason once; L190: creates a Room with exact rent and refreshes the directory; L247: stale Room edits keep the draft and block another write. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/room-workflows.test.tsx:1–278`; SHA-256 `7ecba3be5a1eed354604aeb4e023a0ad4705cc144820f52a54f3f8d17a284c08`. Review full sides with `git show 59b0319:apps/src/app/__tests__/room-workflows.test.tsx`, `git show HEAD:apps/src/app/__tests__/room-workflows.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/room-workflows.test.tsx` as applicable.

#### C020. `apps/src/app/__tests__/room-workspace.test.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for open Buildings auto-select independently, retain Floors on collapse and restore through history; a valid deep-linked Floor is preserved while a missing Floor recovers to the first displayed Floor; current execution not performed. Current size: 1117 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `msw` (L2, import); `react-router` (L3, import); `@/app/routes/app/properties` (L5, import); `@/app/routes/app/root` (L6, import); `@/lib/api-routes` (L7, import); `@/lib/session/http-session-port` (L8, import); `@/lib/session/token-store` (L9, import); `@/testing/mocks/access-fixtures` (L10, import); `@/testing/mocks/handlers` (L17, import); `@/testing/mocks/server` (L18, import); `@/testing/test-utils` (L19, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L1117; no Git preimage exists.
- **Found test declarations:** L96: open Buildings auto-select independently, retain Floors on collapse and restore through history; L201: a valid deep-linked Floor is preserved while a missing Floor recovers to the first displayed Floor; L230: simultaneously restored branches merge automatic selections and isolate server Floor filters; L305: Building-context creation rejects a missing Floor without losing the draft or sending POST; L345: Structure selections and searches use isolated URL state and browser history; L405: workspace creation uses applied location and retains URL after a filtered-out create; L446: Structure opens Floor Detail for versioned edit/lifecycle and preserves its return context; L494: committed create recovery retries reads without replaying its POST; L533: configuration pages open the scoped workspace instead of mounting room queries; L562: Structure keeps malformed legacy state local without changing Rooms criteria; L577: location choices load bounded pages on demand and retain options after a later-page failure; L660: explicit location modes preserve unrelated fields and require both selections; L717: a Building without Floors preserves the Room draft and offers no nested creation; L737: Structure hydrates a selected Building outside its filtered page and selects its first Floor; L761: Independent and Floor Rooms append independently without changing URL or replacing old tiles; L806: eligible Floor lookup filters on the server before paging past inactive Floors; L835: a late Floor Room response cannot appear under a newer selected Floor; L906: Structure incremental errors retain tiles, retry the same page and deduplicate overlapping pages; L963: legacy Structure pages map to one bounded anchor and explicitly load earlier records; L1007: Structure hides previously loaded tiles when a later page loses authorization; L1042: an actually empty Building hides Floor controls and Room grids for %s; L1070: a filtered Floor miss keeps reset available and is distinct from no Floors; L1086: pending and failed Floor reads never report an empty Building and recover in place. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/room-workspace.test.tsx:1–1117`; SHA-256 `cd2b8ae2627dad8416af9820e9cbc621c57a8e69655321f84c452435adf8f5cb`. Review full sides with `git show 59b0319:apps/src/app/__tests__/room-workspace.test.tsx`, `git show HEAD:apps/src/app/__tests__/room-workspace.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/room-workspace.test.tsx` as applicable.

#### C021. `apps/src/app/__tests__/router.test.tsx`

- **Responsibility before baseline:** Existing F — Supporting surface; 222 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 225 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for registers all P1 module entries from the route catalogue; derives sidebar, mobile navigation, and breadcrumbs from one catalogue; current execution not performed. Current size: 225 lines.
- **Dependencies:** `@tanstack/react-query` (L1, import); `react-router` (L2, import); `../page-catalog` (L4, import); `../route-catalog` (L5, import); `../router` (L10, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -42,6 +42,9 @@ test('registers all P1 module entries from the route catalogue', () => {`.
- **Found test declarations:** L12: registers all P1 module entries from the route catalogue; L58: derives sidebar, mobile navigation, and breadcrumbs from one catalogue; L71: keeps Audit terminals under one lazy layout with their catalog metadata; L94: covers each navigation entry with one base page and keeps deferred entries unavailable; L115: declares the target page contract for %s without changing routing; L150: declares dedicated auth/recovery shells and the redirect exemption; L170: derives base titles and child URL prefixes from a renamed module; L202: lazy-loads the registered module for %s. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/app/__tests__/router.test.tsx:1–225`; SHA-256 `93dab8de40c4172e069da6010c4f02d0430ec4229d0e2c430fc840aff5c6ab2d`. Review full sides with `git show 59b0319:apps/src/app/__tests__/router.test.tsx`, `git show HEAD:apps/src/app/__tests__/router.test.tsx`, and `git diff HEAD -- apps/src/app/__tests__/router.test.tsx` as applicable.

#### C022. `apps/src/app/page-catalog.ts`

- **Responsibility before baseline:** Registered existing page contracts and metadata; Room pages were not registered.
- **Committed HEAD checkpoint:** 156 lines; already tracked at the integration checkpoint. Public symbols: `PageContract`, `AppPageRegistration`, `appPageCatalog`, `dedicatedPageContracts`.
- **Implementation / responsibility now:** Registers Room list/create/detail contracts and page identities for the route catalog; no unrelated catalog rewrite is inferred. Current size: 156 lines.
- **Current public surface:** `PagePattern` (L5), `PageWidth` (L5), `PageContract` (L8), `AppPageRegistration` (L20), `appPageCatalog` (L54), `dedicatedPageContracts` (L142).
- **Dependencies:** `@/components/layouts/page-types` (L1, import); `./route-catalog` (L3, import); `@/components/layouts/page-types` (L5, reexport).
- **Static import consumers:** `apps/src/app/__tests__/router.test.tsx:4`; `apps/src/app/router.tsx:11`; `apps/src/app/routes/not-found.tsx:1`.
- **Committed diff evidence:** `@@ -64,6 +64,21 @@ export const appPageCatalog = [`.
- **Snapshot evidence:** `apps/src/app/page-catalog.ts:1–156`; SHA-256 `4e5373f3681e227f8e79b38ba2b1a83cca8df62795241c406d201e68eaf7fb91`. Review full sides with `git show 59b0319:apps/src/app/page-catalog.ts`, `git show HEAD:apps/src/app/page-catalog.ts`, and `git diff HEAD -- apps/src/app/page-catalog.ts` as applicable.

#### C023. `apps/src/app/property-context-provider.tsx`

- **Responsibility before baseline:** Property access/context loading and scope canonicalization; Building/Floor query markers were removed during canonicalization without a Room-list exception.
- **Committed HEAD checkpoint:** 383 lines; already tracked at the integration checkpoint. Public symbols: `PropertyContextProvider`.
- **Implementation / responsibility now:** Preserves Building/Floor list query aliases on legacy Room list routes while canonicalizing authoritative path Property scope; other management targets still remove those aliases. Current size: 383 lines.
- **Current public surface:** `PropertyContextProvider` (L27).
- **Callable parameter/interface evidence:**

```typescript
PropertyContextProvider({
  children,
}: {
  children: React.ReactNode;
}) // apps/src/app/property-context-provider.tsx:27
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/ui/notifications` (L5, import); `@/features/access/authority-reads` (L6, import); `@/features/properties/api/properties` (L7, import); `@/features/properties/lib/property-navigation` (L11, import); `@/lib/api-contracts` (L12, import); `@/lib/api-error` (L13, import); `@/lib/property-context` (L14, import); `@/lib/query-keys` (L20, import); `@/lib/session/session-provider` (L21, import); `@/lib/unsaved-changes` (L22, import); `./property-scope-navigation` (L24, import); `./route-catalog` (L25, import).
- **Static import consumers:** `apps/src/app/routes/app/root.tsx:4`.
- **Hook calls / ownership evidence:** `useSession` L32, `useSearchParams` L33, `useLocation` L34, `useNavigate` L35, `useQueryClient` L36, `useOptionalUnsavedChanges` L37, `React.useState` L38, `React.useState` L39, `React.useRef` L43, `React.useMemo` L45, `useQuery` L75, `useQuery` L80, `useQuery` L85, `React.useEffect` L92, `React.useEffect` L121, `React.useEffect` L134, `React.useEffect` L209, `React.useRef` L217, `React.useEffect` L218, `React.useEffect` L226, `React.useRef` L297, `React.useRef` L299.
- **Local state/ref declarations:** `[validating, setValidating]` via `React.useState` L38, `[revalidationError, setRevalidationError]` via `React.useState` L39, `attemptedRevisionRefresh` via `React.useRef` L43, `previous` via `React.useRef` L217, `liveScope` via `React.useRef` L297, `authorityRequests` via `React.useRef` L299.
- **Committed diff evidence:** `@@ -103,8 +103,12 @@ export const PropertyContextProvider = ({`.
- **Snapshot evidence:** `apps/src/app/property-context-provider.tsx:1–383`; SHA-256 `4595dd5246f21124dd7d9d900d9a60c47175dbe10bc49a054ca2d0677917847e`. Review full sides with `git show 59b0319:apps/src/app/property-context-provider.tsx`, `git show HEAD:apps/src/app/property-context-provider.tsx`, and `git diff HEAD -- apps/src/app/property-context-provider.tsx` as applicable.

#### C024. `apps/src/app/property-scope-navigation.ts`

- **Responsibility before baseline:** Global Property switching chose Property management destinations without distinguishing Room list/create/detail targets.
- **Committed HEAD checkpoint:** 54 lines; already tracked at the integration checkpoint. Public symbols: `propertyScopeSwitchHref`.
- **Implementation / responsibility now:** Switching Property from Room list/create/detail returns to the selected Property Rooms workspace rather than carrying a foreign Room identity. Current size: 54 lines.
- **Current public surface:** `propertyScopeSwitchHref` (L18).
- **Callable parameter/interface evidence:**

```typescript
propertyScopeSwitchHref(location: { pathname: string; search: string }, propertyId: string | null) // apps/src/app/property-scope-navigation.ts:18
```
- **Dependencies:** `@/features/properties/lib/property-navigation` (L1, import); `./route-catalog` (L7, import).
- **Static import consumers:** `apps/src/app/__tests__/property-scope-navigation.test.ts:3`; `apps/src/app/property-context-provider.tsx:24`; `apps/src/features/properties/lib/room-navigation.test.ts:3`.
- **Committed diff evidence:** `@@ -1,6 +1,7 @@`; `@@ -18,7 +19,13 @@ export const propertyScopeSwitchHref = (`.
- **Snapshot evidence:** `apps/src/app/property-scope-navigation.ts:1–54`; SHA-256 `4c783d9e042c295b767ed341b3a2366f3f777159bde27d1ceaea9a20a63a42e0`. Review full sides with `git show 59b0319:apps/src/app/property-scope-navigation.ts`, `git show HEAD:apps/src/app/property-scope-navigation.ts`, and `git diff HEAD -- apps/src/app/property-scope-navigation.ts` as applicable.

#### C025. `apps/src/app/routes/app/properties.tsx`

- **Responsibility before baseline:** Dispatched canonical Property/Building/Floor routes; Room targets were not handled.
- **Committed HEAD checkpoint:** 103 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Dispatches validated canonical Room list/create/detail identities; keys view instances by actor/Property/Room identity alongside existing Property/Building/Floor surfaces. Current size: 103 lines.
- **Current public surface:** `default` (L103).
- **Dependencies:** `react-router` (L1, import); `@/components/layouts` (L3, import); `@/components/states` (L4, import); `@/features/properties/components/building-detail` (L9, import); `@/features/properties/components/building-form` (L10, import); `@/features/properties/components/floor-detail` (L11, import); `@/features/properties/components/floor-form` (L12, import); `@/features/properties/components/property-detail` (L13, import); `@/features/properties/components/property-form` (L14, import); `@/features/properties/components/property-list` (L15, import); `@/features/properties/components/room-pages` (L16, import); `@/features/properties/lib/property-navigation` (L21, import); `@/lib/property-context` (L22, import); `@/lib/session/session-provider` (L23, import).
- **Static import consumers:** `apps/src/app/__tests__/building-workflows.test.tsx:5`; `apps/src/app/__tests__/floor-workflows.test.tsx:5`; `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:6`; `apps/src/app/__tests__/property-context.test.tsx:4`; `apps/src/app/__tests__/property-workflows.test.tsx:5`; `apps/src/app/__tests__/room-quick-operations.test.tsx:5`; `apps/src/app/__tests__/room-workflows.test.tsx:4`; `apps/src/app/__tests__/room-workspace.test.tsx:5`.
- **Hook calls / ownership evidence:** `useLocation` L26, `usePropertyContext` L28, `useSession` L29.
- **Committed diff evidence:** `@@ -13,6 +13,11 @@ import { FloorCreate } from '@/features/properties/components/floor-form';`; `@@ -30,6 +35,18 @@ const PropertiesRoute = () => {`.
- **Snapshot evidence:** `apps/src/app/routes/app/properties.tsx:1–103`; SHA-256 `947cc1b17b51e3475f474d41d4d8679e7e63771307f9080e40cc433b0798cabb`. Review full sides with `git show 59b0319:apps/src/app/routes/app/properties.tsx`, `git show HEAD:apps/src/app/routes/app/properties.tsx`, and `git diff HEAD -- apps/src/app/routes/app/properties.tsx` as applicable.

#### C026. `apps/src/components/data-display/data-table.tsx`

- **Responsibility before baseline:** Generic table, state, pagination and row-action rendering without a consumer-supplied table element class prop.
- **Committed HEAD checkpoint:** 141 lines; already tracked at the integration checkpoint. Public symbols: `DataTableColumn`, `PaginationMetadata`, `DataTableState`, `DataTableProps`, `DataTable`.
- **Implementation / responsibility now:** Adds optional tableClassName forwarding to TableElement; existing callers keep the previous default. RoomResults uses it to constrain the action column. Current size: 143 lines.
- **Current public surface:** `DataTableColumn` (L20), `PaginationMetadata` (L26), `DataTableState` (L32), `DataTableProps` (L38), `DataTable` (L51).
- **Callable parameter/interface evidence:**

```typescript
DataTable({
  data,
  columns,
  getRowId,
  state = 'ready',
  pagination,
  onPageChange,
  rowActions,
  onRowClick,
  label,
  tableClassName,
}: DataTableProps<Row>) // apps/src/components/data-display/data-table.tsx:51
```
- **Dependencies:** `react` (L1, import); `@/components/states` (L3, import); `@/components/ui/table` (L9, import); `./data-table-pagination` (L18, import).
- **Static import consumers:** `apps/src/components/data-display/data-display.stories.tsx:4`; `apps/src/components/data-display/data-table.test.tsx:5`; `apps/src/features/access/components/access-list.tsx:6`; `apps/src/features/audit/components/audit-event-detail.tsx:6`; `apps/src/features/audit/components/audit-results.tsx:1`; `apps/src/features/properties/components/floor-list.tsx:5`; `apps/src/features/properties/components/property-list.tsx:5`; `apps/src/features/properties/components/room-results.tsx:4`; `apps/src/features/users/components/user-list.tsx:4`.
- **Uncommitted diff evidence:** `@@ -46,6 +46,7 @@ export type DataTableProps<Row> = {`; `@@ -57,6 +58,7 @@ export const DataTable = <Row,>({`; `@@ -70,7 +72,7 @@ export const DataTable = <Row,>({`.
- **Snapshot evidence:** `apps/src/components/data-display/data-table.tsx:1–143`; SHA-256 `3c4027ad1309d49c7ab948a87f5086d0823174b876f2378b47e7739ffcba90df`. Review full sides with `git show 59b0319:apps/src/components/data-display/data-table.tsx`, `git show HEAD:apps/src/components/data-display/data-table.tsx`, and `git diff HEAD -- apps/src/components/data-display/data-table.tsx` as applicable.

#### C027. `apps/src/components/layouts/form-action-bar.tsx`

- **Responsibility before baseline:** Shared submit/cancel actions, pending/disabled reasons and optional sticky placement; no secondary submit intent.
- **Committed HEAD checkpoint:** 101 lines; already tracked at the integration checkpoint. Public symbols: `FormActionBarProps`, `FormActionBar`.
- **Implementation / responsibility now:** Adds optional secondarySubmit label/name/value and an additional guarded submit button. Room consecutive creation identifies intent from the native submitter. Current size: 117 lines.
- **Current public surface:** `FormActionBarProps` (L18), `FormActionBar` (L32).
- **Callable parameter/interface evidence:**

```typescript
FormActionBar({
  form,
  submitLabel = 'Lưu thay đổi',
  submitIcon = <Save aria-hidden="true" className="size-4" />,
  cancelLabel = 'Hủy',
  onCancel,
  pending = false,
  unchanged = false,
  disabledReason,
  placement = 'inline',
  leading,
  secondarySubmit,
}: FormActionBarProps) // apps/src/components/layouts/form-action-bar.tsx:32
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/components/ui/button` (L4, import); `@/utils/cn` (L5, import); `./action-reason` (L7, import); `./use-element-size` (L8, import).
- **Static import consumers:** `apps/src/components/layouts/page-system.test.tsx:7`; `apps/src/features/access/components/member-editor.tsx:9`; `apps/src/features/access/components/role-editor.tsx:5`; `apps/src/features/access/components/user-editor.tsx:6`; `apps/src/features/properties/components/building-form.tsx:3`; `apps/src/features/properties/components/floor-form.tsx:4`; `apps/src/features/properties/components/property-form.tsx:5`; `apps/src/features/properties/components/room-form.tsx:5`; `apps/src/features/users/components/account-panel.tsx:5`; `apps/src/features/users/components/user-create.tsx:6`; `apps/src/testing/page-system-example.tsx:3`.
- **Hook calls / ownership evidence:** `useId` L45, `useElementSize` L46, `useLayoutEffect` L49.
- **Uncommitted diff evidence:** `@@ -26,6 +26,7 @@ export type FormActionBarProps = {`; `@@ -39,6 +40,7 @@ export const FormActionBar = ({`; `@@ -90,6 +92,20 @@ export const FormActionBar = ({`.
- **Snapshot evidence:** `apps/src/components/layouts/form-action-bar.tsx:1–117`; SHA-256 `0421679e1a121e1d307c0f6a4ba216dac227a6b7e1f438d66e42f7f3f16d8bb8`. Review full sides with `git show 59b0319:apps/src/components/layouts/form-action-bar.tsx`, `git show HEAD:apps/src/components/layouts/form-action-bar.tsx`, and `git diff HEAD -- apps/src/components/layouts/form-action-bar.tsx` as applicable.

#### C028. `apps/src/components/layouts/page-shell.tsx`

- **Responsibility before baseline:** Shared breadcrumbs, action bar, content-width and semantic title presentation; no heading accessory prop.
- **Committed HEAD checkpoint:** 77 lines; already tracked at the integration checkpoint. Public symbols: `PageShellProps`, `PageShell`.
- **Implementation / responsibility now:** Adds headingAccessory for compact headers and wrapping constraints on visible titles; Property/Building/Floor place status beside the semantic h1. Current size: 89 lines.
- **Current public surface:** `PageShellProps` (L11), `PageShell` (L21).
- **Callable parameter/interface evidence:**

```typescript
PageShell({
  title,
  breadcrumbs = [],
  actions = [],
  breadcrumbCollapse = 'none',
  contentWidth = 'fluid',
  headingPresentation = 'hidden',
  headingAccessory,
  children,
  ...props
}: PageShellProps) // apps/src/components/layouts/page-shell.tsx:21
```
- **Dependencies:** `react` (L1, import); `@/components/seo/head` (L3, import); `@/utils/cn` (L4, import); `./page-action-bar` (L6, import); `./page-breadcrumb` (L7, import); `./page-frame` (L8, import); `./page-types` (L9, import).
- **Static import consumers:** `apps/src/app/routes/app/administration-route.tsx:9`; `apps/src/app/routes/app/module-entry.tsx:9`; `apps/src/app/routes/app/properties.tsx:3`; `apps/src/app/routes/app/users.tsx:4`; `apps/src/app/shell/shell.stories.tsx:3`; `apps/src/app/users/user-workspace.tsx:7`; `apps/src/components/layouts/layouts.stories.tsx:3`; `apps/src/components/layouts/layouts.test.tsx:5`; `apps/src/components/layouts/page-system.stories.tsx:5`; `apps/src/components/layouts/page-system.test.tsx:10`; `apps/src/features/access/components/access-page.tsx:4`; `apps/src/features/audit/components/audit-event-detail.tsx:7`; `apps/src/features/audit/components/audit-investigation.tsx:4`; `apps/src/features/audit/components/audit-workspace.tsx:4`; `apps/src/features/properties/components/building-detail.tsx:6`; `apps/src/features/properties/components/building-form.tsx:3`; `apps/src/features/properties/components/floor-detail.tsx:6`; `apps/src/features/properties/components/floor-form.tsx:4`; `apps/src/features/properties/components/property-detail.tsx:12`; `apps/src/features/properties/components/property-form.tsx:5`; `apps/src/features/properties/components/property-list.tsx:10`; `apps/src/features/properties/components/room-pages.tsx:5`; `apps/src/features/users/components/user-create.tsx:6`; `apps/src/features/users/components/user-detail.stories.tsx:4`; `apps/src/features/users/components/user-list.tsx:10`; `apps/src/testing/page-system-example.tsx:3`.
- **Hook calls / ownership evidence:** `useId` L32.
- **Uncommitted diff evidence:** `@@ -15,6 +15,7 @@ export type PageShellProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {`; `@@ -24,11 +25,24 @@ export const PageShell = ({`; `@@ -60,16 +74,14 @@ export const PageShell = ({`.
- **Snapshot evidence:** `apps/src/components/layouts/page-shell.tsx:1–89`; SHA-256 `91c805b0a72ed4277ad3a67ec34873ad9bc8484478cca68e77d92a083844baa5`. Review full sides with `git show 59b0319:apps/src/components/layouts/page-shell.tsx`, `git show HEAD:apps/src/components/layouts/page-shell.tsx`, and `git diff HEAD -- apps/src/components/layouts/page-shell.tsx` as applicable.

#### C029. `apps/src/components/ui/dialog/form-dialog.tsx`

- **Responsibility before baseline:** Shared form modal with busy dismissal veto and opener restoration; no feature Escape callback.
- **Committed HEAD checkpoint:** 110 lines; already tracked at the integration checkpoint. Public symbols: `FormDialog`, `FormDialogBody`, `FormDialogFooter`.
- **Implementation / responsibility now:** Adds optional native onEscapeKeyDown callback, invoked before the existing busy dismissal veto. RoomForm opts in to protect parent dismissal while a searchable input is expanded. Current size: 113 lines.
- **Current public surface:** `FormDialog` (L15), `FormDialogBody` (L92), `FormDialogFooter` (L105).
- **Callable parameter/interface evidence:**

```typescript
FormDialog({
  title,
  description,
  open = true,
  busy = false,
  close,
  restoreFocus,
  onEscapeKeyDown,
  role = 'dialog',
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  open?: boolean;
  busy?: boolean;
  close: () => void;
  restoreFocus?: () => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  role?: 'dialog' | 'alertdialog';
  className?: string;
  children: ReactNode;
}) // apps/src/components/ui/dialog/form-dialog.tsx:15
```

```typescript
FormDialogBody({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) // apps/src/components/ui/dialog/form-dialog.tsx:92
```

```typescript
FormDialogFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) // apps/src/components/ui/dialog/form-dialog.tsx:105
```
- **Dependencies:** `react` (L1, import); `@/utils/cn` (L3, import); `./dialog` (L5, import).
- **Static import consumers:** `apps/src/app/users/lazy-own-password-dialog.tsx:4`; `apps/src/components/ui/searchable-select/searchable-select.test.tsx:6`; `apps/src/features/access/components/access-common.tsx:7`; `apps/src/features/properties/components/hierarchy-form-dialog.tsx:5`; `apps/src/features/users/components/account-action.tsx:5`; `apps/src/features/users/components/onboarding-assignment.tsx:7`; `apps/src/features/users/components/own-password-dialog.tsx:7`.
- **Hook calls / ownership evidence:** `useId` L38, `useRef` L39, `useRef` L40.
- **Local state/ref declarations:** `opener` via `useRef` L39, `openerForm` via `useRef` L40.
- **Uncommitted diff evidence:** `@@ -19,6 +19,7 @@ export const FormDialog = ({`; `@@ -29,6 +30,7 @@ export const FormDialog = ({`; `@@ -54,6 +56,7 @@ export const FormDialog = ({`.
- **Snapshot evidence:** `apps/src/components/ui/dialog/form-dialog.tsx:1–113`; SHA-256 `0f0705d3c5c1437665b4d2b5999aae55a93fc16ed59f7785a3be0adc4b6e8c89`. Review full sides with `git show 59b0319:apps/src/components/ui/dialog/form-dialog.tsx`, `git show HEAD:apps/src/components/ui/dialog/form-dialog.tsx`, and `git diff HEAD -- apps/src/components/ui/dialog/form-dialog.tsx` as applicable.

#### C030. `apps/src/components/ui/searchable-select/searchable-select.test.tsx`

- **Responsibility before baseline:** Existing F — Supporting surface; 122 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 147 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for Escape closes a nested picker before its containing form dialog; searches labels and keywords, selects by keyboard, and restores trigger focus; current execution not performed. Current size: 147 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `react` (L2, import); `@/testing/test-utils` (L4, import); `../dialog` (L6, import); `./searchable-select` (L8, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `useState` L65.
- **Local state/ref declarations:** `[value, setValue]` via `useState` L65.
- **Committed diff evidence:** `@@ -3,6 +3,8 @@ import { useState } from 'react';`; `@@ -10,6 +12,29 @@ const options = [`.
- **Found test declarations:** L15: Escape closes a nested picker before its containing form dialog; L38: searches labels and keywords, selects by keyboard, and restores trigger focus; L63: multi-select preserves hidden choices, remains open, and skips disabled options; L107: shows distinct loading, empty and retry states without exposing an unresolved ID; L131: connects validation help and disables the trigger. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/components/ui/searchable-select/searchable-select.test.tsx:1–147`; SHA-256 `7db671cdf6553fcb951183bed11029a6e854667d0e54820d319463bd3ba1cb55`. Review full sides with `git show 59b0319:apps/src/components/ui/searchable-select/searchable-select.test.tsx`, `git show HEAD:apps/src/components/ui/searchable-select/searchable-select.test.tsx`, and `git diff HEAD -- apps/src/components/ui/searchable-select/searchable-select.test.tsx` as applicable.

#### C031. `apps/src/components/ui/searchable-select/searchable-select.tsx`

- **Responsibility before baseline:** Shared local searchable single/multiple choice picker with keyboard navigation, validation/help and footer action; no remote paging interface.
- **Committed HEAD checkpoint:** 345 lines; already tracked at the integration checkpoint. Public symbols: `SearchableOption`, `SearchableSelectProps`, `SearchableSelect`.
- **Implementation / responsibility now:** Adds opt-in remote search/load-more/IME lifecycle with keyboard active-index handling and optional reserveErrorSpace; local option filtering and reserved validation space remain defaults. Committed layer also upgrades integration behavior; inspect both diffs. Current size: 399 lines.
- **Current public surface:** `SearchableOption` (L11), `SearchableSelectProps` (L28), `SearchableSelect` (L65).
- **Callable parameter/interface evidence:**

```typescript
SearchableSelect(props: SearchableSelectProps) // apps/src/components/ui/searchable-select/searchable-select.tsx:65
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/utils/cn` (L4, import); `../button` (L6, import); `../form/field-error` (L7, import); `../input` (L8, import); `../popover` (L9, import).
- **Static import consumers:** `apps/src/components/ui/searchable-select/searchable-select.stories.tsx:4`; `apps/src/components/ui/searchable-select/searchable-select.test.tsx:8`; `apps/src/features/audit/components/audit-filters.tsx:17`; `apps/src/features/properties/components/room-controls.tsx:4`; `apps/src/features/properties/components/structure-floor-selector.tsx:5`.
- **Hook calls / ownership evidence:** `React.useId` L66, `React.useState` L68, `React.useState` L69, `React.useState` L70, `React.useRef` L71, `React.useRef` L72, `React.useRef` L73, `React.useEffect` L129.
- **Local state/ref declarations:** `[open, setOpen]` via `React.useState` L68, `[search, setSearch]` via `React.useState` L69, `[active, setActive]` via `React.useState` L70, `input` via `React.useRef` L71, `trigger` via `React.useRef` L72, `list` via `React.useRef` L73.
- **Committed diff evidence:** `@@ -82,7 +82,7 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -208,6 +208,11 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`.
- **Uncommitted diff evidence:** `@@ -32,6 +32,7 @@ export type SearchableSelectProps = Selection & {`; `@@ -39,6 +40,18 @@ export type SearchableSelectProps = Selection & {`; `@@ -78,14 +91,19 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -99,7 +117,7 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -123,6 +141,7 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -157,6 +176,7 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -193,25 +213,34 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -234,6 +263,29 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -257,10 +309,10 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`; `@@ -339,7 +391,9 @@ export const SearchableSelect = (props: SearchableSelectProps) => {`.
- **Snapshot evidence:** `apps/src/components/ui/searchable-select/searchable-select.tsx:1–399`; SHA-256 `602ddf781d19a49b6d7d36398a6f016218895fcd7280c172136327b0c380bd6f`. Review full sides with `git show 59b0319:apps/src/components/ui/searchable-select/searchable-select.tsx`, `git show HEAD:apps/src/components/ui/searchable-select/searchable-select.tsx`, and `git diff HEAD -- apps/src/components/ui/searchable-select/searchable-select.tsx` as applicable.

#### C032. `apps/src/components/ui/sheet/sheet.tsx`

- **Responsibility before baseline:** Shared side-sheet presentation with a configurable close label; no close-control disabled prop.
- **Committed HEAD checkpoint:** 131 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Adds optional closeDisabled, default false, disabling the close control while a Room preview command is busy. Consumer still owns Escape/outside dismissal policy. Current size: 136 lines.
- **Current public surface:** `Sheet` (L125), `SheetPortal` (L125), `SheetOverlay` (L125), `SheetTrigger` (L125), `SheetClose` (L125), `SheetContent` (L125), `SheetHeader` (L125), `SheetFooter` (L125), `SheetTitle` (L125), `SheetDescription` (L125).
- **Dependencies:** `@radix-ui/react-dialog` (L2, import); `class-variance-authority` (L3, import); `lucide-react` (L4, import); `react` (L5, import); `@/utils/cn` (L7, import).
- **Static import consumers:** `apps/src/app/shell/mobile-nav.tsx:8`; `apps/src/components/ui/form/form-drawer.tsx:6`; `apps/src/components/ui/form/operational-form.tsx:5`; `apps/src/features/audit/components/audit-access-snapshot.tsx:2`; `apps/src/features/properties/components/room-preview-drawer.tsx:7`.
- **Uncommitted diff evidence:** `@@ -41,7 +41,10 @@ const sheetVariants = cva(`; `@@ -52,6 +55,7 @@ const SheetContent = React.forwardRef<`; `@@ -65,6 +69,7 @@ const SheetContent = React.forwardRef<`.
- **Snapshot evidence:** `apps/src/components/ui/sheet/sheet.tsx:1–136`; SHA-256 `6d0662ac83ab4ce8a6d2e2b81457b5cd9b0217dcf29a1c740302f8c30adbe96a`. Review full sides with `git show 59b0319:apps/src/components/ui/sheet/sheet.tsx`, `git show HEAD:apps/src/components/ui/sheet/sheet.tsx`, and `git diff HEAD -- apps/src/components/ui/sheet/sheet.tsx` as applicable.

#### C033. `apps/src/config/audit-entry.ts`

- **Responsibility before baseline:** Constructed Audit origins using the narrower Property/scope/tab keys.
- **Committed HEAD checkpoint:** 38 lines; already tracked at the integration checkpoint. Public symbols: `auditEntry`.
- **Implementation / responsibility now:** Copies allowlisted workspace search state when constructing Property-root Audit origins; unrelated surfaces retain the narrower origin set. Current size: 46 lines.
- **Current public surface:** `auditEntry` (L35).
- **Callable parameter/interface evidence:**

```typescript
auditEntry(propertyId: string | null, resourceType?: string, resourceId?: string, returnTo?: string) // apps/src/config/audit-entry.ts:35
```
- **Dependencies:** `@/lib/property-workspace-search` (L1, import); `./audit-navigation` (L3, import).
- **Static import consumers:** `apps/src/app/users/user-workspace.tsx:14`; `apps/src/features/access/components/role-editor.tsx:11`; `apps/src/features/properties/components/building-detail.tsx:8`; `apps/src/features/properties/components/floor-detail.tsx:8`; `apps/src/features/properties/components/property-detail.tsx:16`; `apps/src/features/properties/components/room-pages.tsx:7`; `apps/src/features/properties/components/room-preview-drawer.tsx:14`; `apps/src/features/properties/lib/room-workspace-transitions.test.ts:1`.
- **Uncommitted diff evidence:** `@@ -1,3 +1,5 @@`; `@@ -15,7 +17,13 @@ const sourceHref = (source: string | undefined, propertyId: string | null) => {`.
- **Snapshot evidence:** `apps/src/config/audit-entry.ts:1–46`; SHA-256 `fc36d2b9906739b7b6cf61fd4cce458d3ded53486e099103593db937930be44a`. Review full sides with `git show 59b0319:apps/src/config/audit-entry.ts`, `git show HEAD:apps/src/config/audit-entry.ts`, and `git diff HEAD -- apps/src/config/audit-entry.ts` as applicable.

#### C034. `apps/src/config/audit-navigation.test.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 96 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 96 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for workspace Audit returns retain validated state and reject unsafe or malformed intent; recent exact-resource intent supplies paired dates instead of requesting all history; current execution not performed. Current size: 125 lines.
- **Dependencies:** `./audit-navigation` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Uncommitted diff evidence:** `@@ -7,6 +7,21 @@ import {`; `@@ -94,3 +109,17 @@ test('return links and builder reject contradictory scope instead of repairing i`.
- **Found test declarations:** L11: workspace Audit returns retain validated state and reject unsafe or malformed intent; L25: recent exact-resource intent supplies paired dates instead of requesting all history; L44: round-trips an exact-resource history link and event with a safe contextual return; L62: global links preserve exact workflow references without changing case; L73: rejects invalid or ambiguous URL %s; L89: discards unsafe return destination %s; L100: return links and builder reject contradictory scope instead of repairing it; L113: Audit returns preserve validated explorer state and reject mixed independent filters. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/config/audit-navigation.test.ts:1–125`; SHA-256 `68bc6320d9cfd18b47eb518136acbf0433bc73c6f4c861102c27d23e1d02c383`. Review full sides with `git show 59b0319:apps/src/config/audit-navigation.test.ts`, `git show HEAD:apps/src/config/audit-navigation.test.ts`, and `git diff HEAD -- apps/src/config/audit-navigation.test.ts` as applicable.

#### C035. `apps/src/config/audit-navigation.ts`

- **Responsibility before baseline:** Validated supported Audit return surfaces and narrow query keys; no Room-detail origin path or full workspace query vocabulary.
- **Committed HEAD checkpoint:** 199 lines; already tracked at the integration checkpoint. Public symbols: `AuditLocation`, `auditReturnTo`, `parseAuditLocation`, `auditHref`, `auditLocationFilters`.
- **Implementation / responsibility now:** Recognizes Room detail origins in the committed layer and validates/copies the expanded Property-root workspace allowlist locally. Origin/scope/duplicate-key checks remain relevant to cross-module returns. Current size: 211 lines.
- **Current public surface:** `AuditLocation` (L13), `auditReturnTo` (L40), `parseAuditLocation` (L122), `auditHref` (L170), `auditLocationFilters` (L195).
- **Callable parameter/interface evidence:**

```typescript
auditReturnTo(value: string | undefined, propertyId: string | null) // apps/src/config/audit-navigation.ts:40
```

```typescript
parseAuditLocation(search: string) // apps/src/config/audit-navigation.ts:122
```

```typescript
auditHref(location: AuditLocation) // apps/src/config/audit-navigation.ts:170
```

```typescript
auditLocationFilters(location: AuditLocation, now: Date = new Date()) // apps/src/config/audit-navigation.ts:195
```
- **Dependencies:** `zod` (L1, import); `@/lib/audit-search` (L3, import); `@/lib/property-workspace-search` (L8, import).
- **Static import consumers:** `apps/src/app/users/user-workspace.tsx:15`; `apps/src/config/audit-entry.ts:3`; `apps/src/config/audit-navigation.test.ts:1`; `apps/src/features/audit/components/audit-event-detail.tsx:10`; `apps/src/features/audit/components/audit-filters.test.tsx:3`; `apps/src/features/audit/components/audit-filters.tsx:25`; `apps/src/features/audit/components/audit-investigation.tsx:8`; `apps/src/features/audit/components/audit-workspace.tsx:7`; `apps/src/features/audit/hooks/use-audit-history.ts:4`; `apps/src/features/audit/lib/audit-filters.test.ts:1`; `apps/src/features/audit/lib/audit-filters.ts:3`; `apps/src/features/properties/lib/room-navigation.test.ts:4`; `apps/src/features/properties/lib/room-workspace-transitions.test.ts:2`.
- **Committed diff evidence:** `@@ -55,9 +55,18 @@ export const auditReturnTo = (`.
- **Uncommitted diff evidence:** `@@ -5,6 +5,10 @@ import {`; `@@ -82,10 +86,18 @@ export const auditReturnTo = (`.
- **Snapshot evidence:** `apps/src/config/audit-navigation.ts:1–211`; SHA-256 `53bb7693195a160f1a773f4cdb5fa325714110791dbe5d32e958184547564dd6`. Review full sides with `git show 59b0319:apps/src/config/audit-navigation.ts`, `git show HEAD:apps/src/config/audit-navigation.ts`, and `git diff HEAD -- apps/src/config/audit-navigation.ts` as applicable.

#### C036. `apps/src/features/properties/api/room-contracts.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 72 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for preserves exact Int64 and rejects unsafe or out-of-range values; enforces exact area precision and hierarchy; current execution not performed. Current size: 216 lines.
- **Dependencies:** `vitest` (L1, import); `./room-contracts` (L3, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,72 @@`.
- **Uncommitted diff evidence:** `@@ -4,6 +4,7 @@ import {`; `@@ -70,3 +71,146 @@ describe('Room contracts', () => {`.
- **Found test declarations:** L31: preserves exact Int64 and rejects unsafe or out-of-range values; L40: enforces exact area precision and hierarchy; L51: validates scoped identities and requires enriched fields for reads; L89: accepts paired locations across write/read boundaries: %j; L100: rejects either unpaired location and focuses Floor: %j; L120: rejects invalid IDs without clearing them: %s; L152: omitted write locations clear both IDs, while response fields remain required; L176: read filters stay independent and false canonicalizes to omission; L194: independent-only rejects location filters on its own field: %j; L209: API input requires a boolean, not %j. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/api/room-contracts.test.ts:1–216`; SHA-256 `ccb82d54b257f4424905422074011a20a29d5c8af04ba833425a775c5f763b50`. Review full sides with `git show 59b0319:apps/src/features/properties/api/room-contracts.test.ts`, `git show HEAD:apps/src/features/properties/api/room-contracts.test.ts`, and `git diff HEAD -- apps/src/features/properties/api/room-contracts.test.ts` as applicable.

#### C037. `apps/src/features/properties/api/room-contracts.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 144 lines; introduced in the integration commit. Public symbols: `roomStatusSchema`, `roomRentSchema`, `roomAreaSchema`, `roomCreateSchema`, `roomUpdateSchema`, `roomLifecycleSchema`, `roomMutationSchema`, `roomReadSchema`, `roomPageSchema`, `roomListInputSchema`, `RoomRead`, `RoomMutationResult`, `RoomCreate`, `RoomUpdate`, `RoomLifecycle`, `RoomListInput`, `parseRoom`.
- **Implementation / responsibility now:** Introduces Zod Room DTO/write/list schemas and lossless rent/area adaptation. Local delta rejects nil UUIDs, requires null/null or valid Building/Floor pairs, defaults omitted write locations to null and adds mutually exclusive independentOnly with false/omitted normalization. Current size: 168 lines.
- **Current public surface:** `roomIdentifierSchema` (L12), `roomStatusSchema` (L30), `roomRentSchema` (L40), `roomAreaSchema` (L49), `roomCreateSchema` (L79), `roomUpdateSchema` (L89), `roomLifecycleSchema` (L95), `roomMutationSchema` (L107), `roomReadSchema` (L108), `roomPageSchema` (L128), `roomListInputSchema` (L130), `RoomRead` (L152), `RoomMutationResult` (L153), `RoomCreate` (L154), `RoomUpdate` (L155), `RoomLifecycle` (L156), `RoomListInput` (L157), `parseRoom` (L158).
- **Callable parameter/interface evidence:**

```typescript
parseRoom(schema: S, response: unknown, expected: { id?: string; propertyId?: string } = {}) // apps/src/features/properties/api/room-contracts.ts:158
```
- **Dependencies:** `zod` (L1, import); `@/lib/api-contracts` (L3, import); `@/lib/room-query-filters` (L10, import).
- **Static import consumers:** `apps/src/features/properties/api/room-contracts.test.ts:3`; `apps/src/features/properties/api/room-queries.test.ts:8`; `apps/src/features/properties/api/room-queries.ts:4`; `apps/src/features/properties/components/compact-room-grid.test.tsx:4`; `apps/src/features/properties/components/compact-room-grid.tsx:7`; `apps/src/features/properties/components/room-detail-content.tsx:3`; `apps/src/features/properties/components/room-presentation.tsx:3`; `apps/src/features/properties/components/room-results.tsx:13`; `apps/src/features/properties/components/structure-room-section.tsx:7`; `apps/src/features/properties/hooks/use-room-editor-entry.ts:8`; `apps/src/features/properties/hooks/use-room-form.ts:13`; `apps/src/features/properties/hooks/use-structure-pages.ts:10`; `apps/src/features/properties/lib/room-list-scope.ts:1`; `apps/src/testing/mocks/access-fixtures.ts:12`; `apps/src/testing/mocks/room-handlers.ts:4`.
- **Committed diff evidence:** `@@ -0,0 +1,144 @@`.
- **Uncommitted diff evidence:** `@@ -7,6 +7,12 @@ import {`; `@@ -50,13 +56,13 @@ export const roomAreaSchema = decimalString`; `@@ -64,29 +70,35 @@ const details = {`; `@@ -115,16 +127,28 @@ export const roomReadSchema = base`.
- **Snapshot evidence:** `apps/src/features/properties/api/room-contracts.ts:1–168`; SHA-256 `1bcb346a27a0f1d0bcefb120a07df159f6728705b9f8f8d2edf75fbeb416a586`. Review full sides with `git show 59b0319:apps/src/features/properties/api/room-contracts.ts`, `git show HEAD:apps/src/features/properties/api/room-contracts.ts`, and `git diff HEAD -- apps/src/features/properties/api/room-contracts.ts` as applicable.

#### C038. `apps/src/features/properties/api/room-queries.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 103 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for all Room adapters use scoped routes, exact amounts and expected payloads; Room query keys participate in property cancellation and remain actor-scoped; current execution not performed. Current size: 263 lines.
- **Dependencies:** `msw` (L1, import); `vitest` (L2, import); `@/lib/api-client` (L4, import); `@/lib/query-keys` (L5, import); `@/testing/mocks/server` (L6, import); `./room-contracts` (L8, import); `./room-queries` (L9, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,103 @@`.
- **Uncommitted diff evidence:** `@@ -1,9 +1,11 @@`; `@@ -101,3 +103,161 @@ test('rejects a Room read from a different Property without leaking the payload'`.
- **Found test declarations:** L37: all Room adapters use scoped routes, exact amounts and expected payloads; L83: Room query keys participate in property cancellation and remain actor-scoped; L96: rejects a Room read from a different Property without leaking the payload; L112: serializes true and omits false using the same normalization as Room keys; L142: invalid list inputs never reach the transport: %j; L161: invalid writes never reach the transport: %j; L187: nil route identifiers cannot reach any Room transport; L214: invalid response locations reject the entire read, list and mutation: %j. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/api/room-queries.test.ts:1–263`; SHA-256 `b5c8f5d4723cea0f477ce6ef02f7b65ebd3e62ffa5bdecc6cbdf7aa40f5e2297`. Review full sides with `git show 59b0319:apps/src/features/properties/api/room-queries.test.ts`, `git show HEAD:apps/src/features/properties/api/room-queries.test.ts`, and `git diff HEAD -- apps/src/features/properties/api/room-queries.test.ts` as applicable.

#### C039. `apps/src/features/properties/api/room-queries.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 86 lines; introduced in the integration commit. Public symbols: `roomsApi`.
- **Implementation / responsibility now:** Adds property-scoped list/detail/create/update/deactivate/reactivate adapters, lossless reads/writes and response identity checks. Local delta validates endpoint UUIDs before HTTP requests. Current size: 105 lines.
- **Current public surface:** `roomsApi` (L20).
- **Dependencies:** `@/lib/api-client` (L1, import); `@/lib/api-routes` (L2, import); `./room-contracts` (L4, import).
- **Static import consumers:** `apps/src/features/properties/api/room-queries.test.ts:9`; `apps/src/features/properties/components/room-list-section.tsx:13`; `apps/src/features/properties/components/room-pages.tsx:12`; `apps/src/features/properties/components/room-preview-drawer.tsx:19`; `apps/src/features/properties/hooks/use-room-editor-entry.ts:9`; `apps/src/features/properties/hooks/use-room-form.ts:19`; `apps/src/features/properties/hooks/use-structure-pages.ts:11`.
- **Committed diff evidence:** `@@ -0,0 +1,86 @@`.
- **Uncommitted diff evidence:** `@@ -4,6 +4,7 @@ import { apiRoutes } from '@/lib/api-routes';`; `@@ -24,11 +25,14 @@ export const roomsApi = {`; `@@ -37,17 +41,23 @@ export const roomsApi = {`; `@@ -57,7 +67,10 @@ export const roomsApi = {`; `@@ -67,7 +80,10 @@ export const roomsApi = {`; `@@ -77,7 +93,10 @@ export const roomsApi = {`.
- **Snapshot evidence:** `apps/src/features/properties/api/room-queries.ts:1–105`; SHA-256 `4508d1244185ac27fa5ac36381d7f37dbf20bd044b272f5181d2e2124a4290da`. Review full sides with `git show 59b0319:apps/src/features/properties/api/room-queries.ts`, `git show HEAD:apps/src/features/properties/api/room-queries.ts`, and `git diff HEAD -- apps/src/features/properties/api/room-queries.ts` as applicable.

#### C040. `apps/src/features/properties/components/building-detail.tsx`

- **Responsibility before baseline:** Building facts, status/lifecycle and Floor configuration list; no scoped Rooms/Structure workspace actions.
- **Committed HEAD checkpoint:** 215 lines; already tracked at the integration checkpoint. Public symbols: `BuildingDetail`.
- **Implementation / responsibility now:** Moves from embedded descendant Room browsing to configuration plus scoped Rooms/Structure links; current information renders directly in two columns, with link actions inside the basic-information card. Current size: 213 lines.
- **Current public surface:** `BuildingDetail` (L28).
- **Callable parameter/interface evidence:**

```typescript
BuildingDetail({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) // apps/src/features/properties/components/building-detail.tsx:28
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `lucide-react` (L2, import); `react` (L3, import); `react-router` (L4, import); `@/components/layouts` (L6, import); `@/components/states` (L7, import); `@/config/audit-entry` (L8, import); `@/lib/property-context` (L9, import); `@/lib/query-keys` (L10, import); `@/lib/session/session-provider` (L11, import); `../api/building-queries` (L13, import); `../lib/property-navigation` (L14, import); `./building-form` (L19, import); `./floor-list` (L20, import); `./hierarchy-detail-presentation` (L21, import); `./property-list` (L25, import); `./scope-workspace-links` (L26, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:9`.
- **Hook calls / ownership evidence:** `usePropertyContext` L35, `useSession` L36, `useLocation` L37, `React.useState` L38, `React.useRef` L39, `React.useState` L40, `useQuery` L41.
- **Local state/ref declarations:** `[mode, setMode]` via `React.useState` L38, `opener` via `React.useRef` L39, `[opening, setOpening]` via `React.useState` L40.
- **Committed diff evidence:** `@@ -23,6 +23,7 @@ import {`; `@@ -185,6 +186,15 @@ export const BuildingDetail = ({`.
- **Uncommitted diff evidence:** `@@ -23,7 +23,7 @@ import {`; `@@ -74,6 +74,7 @@ export const BuildingDetail = ({`; `@@ -168,6 +169,11 @@ export const BuildingDetail = ({`; `@@ -185,16 +191,8 @@ export const BuildingDetail = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/building-detail.tsx:1–213`; SHA-256 `2bd6726e2deb4ba9504c72da73fb803e88adec1ffefbe6f8cb0eb7ed1eb6ca2c`. Review full sides with `git show 59b0319:apps/src/features/properties/components/building-detail.tsx`, `git show HEAD:apps/src/features/properties/components/building-detail.tsx`, and `git diff HEAD -- apps/src/features/properties/components/building-detail.tsx` as applicable.

#### C041. `apps/src/features/properties/components/building-form.tsx`

- **Responsibility before baseline:** Versioned Building create/edit/lifecycle form and modal composition; no create-result callback prop.
- **Committed HEAD checkpoint:** 243 lines; already tracked at the integration checkpoint. Public symbols: `BuildingCreate`, `BuildingCreateDialog`, `BuildingDialog`.
- **Implementation / responsibility now:** Accepts optional onCreated and forwards it to useBuildingForm, retaining existing modal/direct-route completion behavior. Current size: 248 lines.
- **Current public surface:** `BuildingCreate` (L24), `BuildingCreateDialog` (L55), `BuildingDialog` (L75).
- **Callable parameter/interface evidence:**

```typescript
BuildingCreate({ propertyId }: { propertyId: string }) // apps/src/features/properties/components/building-form.tsx:24
```

```typescript
BuildingCreateDialog({
  propertyId,
  close,
  restoreFocus,
  onCreated,
}: {
  propertyId: string;
  close: () => void;
  restoreFocus: () => void;
  onCreated?: (item: Building) => void;
}) // apps/src/features/properties/components/building-form.tsx:55
```

```typescript
BuildingDialog({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Building;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) // apps/src/features/properties/components/building-form.tsx:75
```
- **Dependencies:** `lucide-react` (L1, import); `@/components/layouts` (L3, import); `@/components/states` (L8, import); `@/components/ui/form/field-error` (L9, import); `@/components/ui/form/input-field` (L10, import); `@/lib/property-context` (L11, import); `../api/hierarchy-contracts` (L13, import); `../hooks/use-building-form` (L14, import); `../lib/property-navigation` (L15, import); `./hierarchy-form-dialog` (L17, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:10`; `apps/src/features/properties/components/building-detail.tsx:19`; `apps/src/features/properties/components/property-structure-workspace.tsx:25`.
- **Hook calls / ownership evidence:** `usePropertyContext` L25, `useBuildingForm` L127.
- **Committed diff evidence:** `@@ -137,8 +137,8 @@ const BuildingForm = ({`.
- **Uncommitted diff evidence:** `@@ -56,14 +56,17 @@ export const BuildingCreateDialog = ({`; `@@ -95,12 +98,14 @@ const BuildingForm = ({`; `@@ -119,7 +124,7 @@ const BuildingForm = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/building-form.tsx:1–248`; SHA-256 `3765ef1f26ac9a35a2d6449c93114d841e5748fb33820d96b6df8c4ca12746ca`. Review full sides with `git show 59b0319:apps/src/features/properties/components/building-form.tsx`, `git show HEAD:apps/src/features/properties/components/building-form.tsx`, and `git diff HEAD -- apps/src/features/properties/components/building-form.tsx` as applicable.

#### C042. `apps/src/features/properties/components/compact-room-grid.test.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for Structure tiles expose code, type and textual status without changing Detail navigation; missing or whitespace type uses the existing neutral no-data convention; current execution not performed. Current size: 97 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `react-router` (L2, import); `../api/room-contracts` (L4, import); `./compact-room-grid` (L6, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L97; no Git preimage exists.
- **Found test declarations:** L29: Structure tiles expose code, type and textual status without changing Detail navigation; L62: missing or whitespace type uses the existing neutral no-data convention. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/components/compact-room-grid.test.tsx:1–97`; SHA-256 `f8eea5b4b8be612fe4de72332cc53d38e8d862b6c1597438c2a1cd3a028bb503`. Review full sides with `git show 59b0319:apps/src/features/properties/components/compact-room-grid.test.tsx`, `git show HEAD:apps/src/features/properties/components/compact-room-grid.test.tsx`, and `git diff HEAD -- apps/src/features/properties/components/compact-room-grid.test.tsx` as applicable.

#### C043. `apps/src/features/properties/components/compact-room-grid.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New shared Structure grid for independent and Floor Rooms: code/type/status, fixed Room/Add geometry, contextual creation affordance, accessible full text and Room Detail links; no normal Room hover tooltip. Current size: 86 lines.
- **Current public surface:** `CompactRoomGrid` (L15).
- **Callable parameter/interface evidence:**

```typescript
CompactRoomGrid({
  items,
  returnTo,
  create,
}: {
  items: RoomRead[];
  returnTo: string;
  create?: {
    label: string;
    disabled: boolean;
    onClick: () => void;
    reasonId?: string;
    focusKey: string;
  };
}) // apps/src/features/properties/components/compact-room-grid.tsx:15
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/ui/button` (L5, import); `../api/room-contracts` (L7, import); `../lib/property-navigation` (L8, import); `./room-presentation` (L10, import).
- **Static import consumers:** `apps/src/features/properties/components/compact-room-grid.test.tsx:6`; `apps/src/features/properties/components/structure-room-section.tsx:11`.
- **Hook calls / ownership evidence:** `useId` L30.
- **Addition evidence:** untracked file, full current source L1–L86; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/compact-room-grid.tsx:1–86`; SHA-256 `d5a7eb9b8f4c12ad86c69cacde3e0f56dfe9db2a3af31d223e1336e092677acf`. Review full sides with `git show 59b0319:apps/src/features/properties/components/compact-room-grid.tsx`, `git show HEAD:apps/src/features/properties/components/compact-room-grid.tsx`, and `git diff HEAD -- apps/src/features/properties/components/compact-room-grid.tsx` as applicable.

#### C044. `apps/src/features/properties/components/floor-detail.tsx`

- **Responsibility before baseline:** Floor facts, ancestry and status/lifecycle configuration; no scoped Room workspace handoff.
- **Committed HEAD checkpoint:** 248 lines; already tracked at the integration checkpoint. Public symbols: `FloorDetail`.
- **Implementation / responsibility now:** Removes embedded Room fetching in favor of scoped workspace navigation; information/structure cards render directly and navigation actions sit under basic fields. Current size: 245 lines.
- **Current public surface:** `FloorDetail` (L29).
- **Callable parameter/interface evidence:**

```typescript
FloorDetail({
  propertyId,
  buildingId,
  id,
}: {
  propertyId: string;
  buildingId: string;
  id: string;
}) // apps/src/features/properties/components/floor-detail.tsx:29
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `lucide-react` (L2, import); `react` (L3, import); `react-router` (L4, import); `@/components/layouts` (L6, import); `@/components/states` (L7, import); `@/config/audit-entry` (L8, import); `@/lib/property-context` (L9, import); `@/lib/query-keys` (L10, import); `@/lib/session/session-provider` (L11, import); `../api/building-queries` (L13, import); `../api/floor-queries` (L14, import); `../lib/property-navigation` (L15, import); `./floor-form` (L21, import); `./hierarchy-detail-presentation` (L22, import); `./property-list` (L26, import); `./scope-workspace-links` (L27, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:11`.
- **Hook calls / ownership evidence:** `usePropertyContext` L38, `useSession` L39, `useLocation` L40, `React.useState` L41, `React.useRef` L42, `React.useState` L43, `useQuery` L44, `useQuery` L50.
- **Local state/ref declarations:** `[mode, setMode]` via `React.useState` L41, `opener` via `React.useRef` L42, `[opening, setOpening]` via `React.useState` L43.
- **Committed diff evidence:** `@@ -24,6 +24,7 @@ import {`; `@@ -217,6 +218,16 @@ export const FloorDetail = ({`.
- **Uncommitted diff evidence:** `@@ -24,7 +24,7 @@ import {`; `@@ -85,6 +85,7 @@ export const FloorDetail = ({`; `@@ -193,6 +194,11 @@ export const FloorDetail = ({`; `@@ -218,16 +224,7 @@ export const FloorDetail = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/floor-detail.tsx:1–245`; SHA-256 `0bfd299c8a923f3b59c881e8a969329eb32ab22510aa77af15d07fc6c3e7b31e`. Review full sides with `git show 59b0319:apps/src/features/properties/components/floor-detail.tsx`, `git show HEAD:apps/src/features/properties/components/floor-detail.tsx`, and `git diff HEAD -- apps/src/features/properties/components/floor-detail.tsx` as applicable.

#### C045. `apps/src/features/properties/components/floor-form.tsx`

- **Responsibility before baseline:** Versioned Floor create/edit/lifecycle form/modal; no Room Sheet embedding/busy callback or created-read recovery surface.
- **Committed HEAD checkpoint:** 277 lines; already tracked at the integration checkpoint. Public symbols: `FloorCreate`, `FloorCreateDialog`, `FloorDialog`.
- **Implementation / responsibility now:** Adds onCreated, embedded composition and busy reporting; can render within the Room edit Sheet. Committed-create recovery reloads reads rather than replaying the Floor write. Current size: 322 lines.
- **Current public surface:** `FloorCreate` (L26), `FloorCreateDialog` (L68), `FloorDialog` (L97).
- **Callable parameter/interface evidence:**

```typescript
FloorCreate({
  propertyId,
  buildingId,
}: {
  propertyId: string;
  buildingId: string;
}) // apps/src/features/properties/components/floor-form.tsx:26
```

```typescript
FloorCreateDialog({
  propertyId,
  buildingId,
  close,
  restoreFocus,
  onCreated,
  embedded,
  onBusyChange,
}: {
  propertyId: string;
  buildingId: string;
  close: () => void;
  restoreFocus: () => void;
  onCreated?: (item: Floor) => void;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) // apps/src/features/properties/components/floor-form.tsx:68
```

```typescript
FloorDialog({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Floor;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) // apps/src/features/properties/components/floor-form.tsx:97
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/components/layouts` (L4, import); `@/components/states` (L9, import); `@/components/ui/button` (L10, import); `@/components/ui/form/field-error` (L11, import); `@/components/ui/form/input-field` (L12, import); `@/lib/property-context` (L13, import); `../api/hierarchy-contracts` (L15, import); `../hooks/use-floor-form` (L16, import); `../lib/property-navigation` (L17, import); `./hierarchy-form-dialog` (L19, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:12`; `apps/src/features/properties/components/floor-detail.tsx:21`; `apps/src/features/properties/components/floor-list.tsx:16`; `apps/src/features/properties/components/property-structure-workspace.tsx:26`; `apps/src/features/properties/components/room-form.tsx:14`.
- **Hook calls / ownership evidence:** `usePropertyContext` L33, `useFloorForm` L160, `React.useRef` L161, `React.useLayoutEffect` L162, `React.useEffect` L166.
- **Local state/ref declarations:** `formRef` via `React.useRef` L161.
- **Committed diff evidence:** `@@ -162,7 +162,7 @@ const FloorForm = ({`.
- **Uncommitted diff evidence:** `@@ -1,4 +1,5 @@`; `@@ -6,6 +7,7 @@ import {`; `@@ -68,18 +70,27 @@ export const FloorCreateDialog = ({`; `@@ -111,6 +122,9 @@ const FloorForm = ({`; `@@ -118,6 +132,9 @@ const FloorForm = ({`; `@@ -139,15 +156,29 @@ const FloorForm = ({`; `@@ -222,6 +253,7 @@ const FloorForm = ({`; `@@ -234,6 +266,19 @@ const FloorForm = ({`; `@@ -263,7 +308,7 @@ const FloorForm = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/floor-form.tsx:1–322`; SHA-256 `9e5aa6fe40d133325448b35169011b90c045178891fde2b7a27b9096da9f9448`. Review full sides with `git show 59b0319:apps/src/features/properties/components/floor-form.tsx`, `git show HEAD:apps/src/features/properties/components/floor-form.tsx`, and `git diff HEAD -- apps/src/features/properties/components/floor-form.tsx` as applicable.

#### C046. `apps/src/features/properties/components/floor-list.tsx`

- **Responsibility before baseline:** Server-paged Floor list and hierarchy filters with contextual Floor creation; existing per-item Detail navigation.
- **Committed HEAD checkpoint:** 158 lines; already tracked at the integration checkpoint. Public symbols: `FloorList`.
- **Implementation / responsibility now:** Keeps server-filtered Floor configuration lists and contextual modal creation; redundant post-create Floor success/link rendering is absent in current source. Current size: 169 lines.
- **Current public surface:** `FloorListContent` (L28), `FloorList` (L163).
- **Callable parameter/interface evidence:**

```typescript
FloorListContent({
  building,
  readFailed = false,
  filters,
}: {
  building: Building;
  readFailed?: boolean;
  filters: ReturnType<typeof useHierarchyFilters>;
}) // apps/src/features/properties/components/floor-list.tsx:28
```

```typescript
FloorList(props: {
  building: Building;
  readFailed?: boolean;
}) // apps/src/features/properties/components/floor-list.tsx:163
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/data-display` (L5, import); `@/components/states` (L6, import); `@/lib/property-context` (L7, import); `@/lib/query-keys` (L8, import); `@/lib/session/session-provider` (L9, import); `../api/floor-queries` (L11, import); `../api/hierarchy-contracts` (L12, import); `../hooks/use-hierarchy-filters` (L13, import); `../lib/property-navigation` (L14, import); `./floor-form` (L16, import); `./hierarchy-detail-presentation` (L17, import); `./hierarchy-filters` (L21, import); `./hierarchy-form-dialog` (L22, import); `./property-list` (L26, import).
- **Static import consumers:** `apps/src/features/properties/components/building-detail.tsx:20`.
- **Hook calls / ownership evidence:** `useSession` L37, `React.useState` L38, `React.useRef` L39, `usePropertyContext` L40, `useLocation` L41, `useQuery` L42, `useHierarchyFilters` L167.
- **Local state/ref declarations:** `[creating, setCreating]` via `React.useState` L38, `opener` via `React.useRef` L39.
- **Uncommitted diff evidence:** `@@ -25,18 +25,19 @@ import {`; `@@ -93,10 +94,12 @@ export const FloorList = ({`; `@@ -156,3 +159,11 @@ export const FloorList = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/floor-list.tsx:1–169`; SHA-256 `b6c8697df554b6d9ccb4c5e57a6521919168c4f0563c0fed89bc8012f7b2af9c`. Review full sides with `git show 59b0319:apps/src/features/properties/components/floor-list.tsx`, `git show HEAD:apps/src/features/properties/components/floor-list.tsx`, and `git diff HEAD -- apps/src/features/properties/components/floor-list.tsx` as applicable.

#### C047. `apps/src/features/properties/components/hierarchy-filters.test.tsx`

- **Responsibility before baseline:** Existing F — Supporting surface; 122 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 122 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for search drafts apply after 350ms of idle time and reset pagination; IME composition never applies unfinished text; current execution not performed. Current size: 155 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `react-router` (L2, import); `@/lib/property-workspace-search` (L4, import); `../hooks/use-hierarchy-filters` (L6, import); `./hierarchy-filters` (L8, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `useHierarchyFilters` L11, `useLocation` L12, `useNavigate` L13, `useHierarchyFilters` L83, `useHierarchyFilters` L84, `useLocation` L85.
- **Uncommitted diff evidence:** `@@ -1,6 +1,8 @@`; `@@ -70,10 +72,41 @@ test('status is immediate and preserves the pending search draft', () => {`.
- **Found test declarations:** L37: search drafts apply after 350ms of idle time and reset pagination; L52: IME composition never applies unfinished text; L69: status is immediate and preserves the pending search draft; L81: another hierarchy list cannot cancel an uncommitted search draft; L112: reset clears pending and applied filters and cancels stale work; L123: external navigation synchronizes the input and cancels a stale timer; L134: Back and Forward synchronize drafts and cancel pending edits. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/components/hierarchy-filters.test.tsx:1–155`; SHA-256 `ab7cf8df23df05775271992ba782dd186e64037de749d696b5f759c0688a2228`. Review full sides with `git show 59b0319:apps/src/features/properties/components/hierarchy-filters.test.tsx`, `git show HEAD:apps/src/features/properties/components/hierarchy-filters.test.tsx`, and `git diff HEAD -- apps/src/features/properties/components/hierarchy-filters.test.tsx` as applicable.

#### C048. `apps/src/features/properties/components/hierarchy-filters.tsx`

- **Responsibility before baseline:** Visible hierarchy search/status controls using the hierarchy filter hook; no compact layout or contextual action children.
- **Committed HEAD checkpoint:** 69 lines; already tracked at the integration checkpoint. Public symbols: `HierarchyFilters`.
- **Implementation / responsibility now:** Adds opt-in compact search/direct-status layout and contextual action children, retaining the default hierarchy filter layout for other callers. Current size: 120 lines.
- **Current public surface:** `HierarchyFilters` (L16).
- **Callable parameter/interface evidence:**

```typescript
HierarchyFilters({
  filters,
  label,
  compact = false,
  children,
}: {
  filters: ReturnType<typeof useHierarchyFilters>;
  label: string;
  compact?: boolean;
  children?: ReactNode;
}) // apps/src/features/properties/components/hierarchy-filters.tsx:16
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/components/ui/button` (L4, import); `@/components/ui/input` (L5, import); `@/components/ui/select` (L6, import); `../hooks/use-hierarchy-filters` (L14, import).
- **Static import consumers:** `apps/src/features/properties/components/floor-list.tsx:21`; `apps/src/features/properties/components/hierarchy-filters.test.tsx:8`; `apps/src/features/properties/components/property-list.tsx:21`; `apps/src/features/properties/components/property-structure-workspace.tsx:27`.
- **Hook calls / ownership evidence:** `useId` L27.
- **Uncommitted diff evidence:** `@@ -1,4 +1,5 @@`; `@@ -15,41 +16,28 @@ import type { useHierarchyFilters } from '../hooks/use-hierarchy-filters';`; `@@ -59,11 +47,74 @@ export const HierarchyFilters = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/hierarchy-filters.tsx:1–120`; SHA-256 `408aae666fadacae5b1c0bf686bb11cf6b5cdfc5da30bb1371cab1d679ecd428`. Review full sides with `git show 59b0319:apps/src/features/properties/components/hierarchy-filters.tsx`, `git show HEAD:apps/src/features/properties/components/hierarchy-filters.tsx`, and `git diff HEAD -- apps/src/features/properties/components/hierarchy-filters.tsx` as applicable.

#### C049. `apps/src/features/properties/components/hierarchy-form-dialog.tsx`

- **Responsibility before baseline:** Feature-shared dialog/body/footer/focus composition with fixed default width; no feature width or Escape override forwarding.
- **Committed HEAD checkpoint:** 71 lines; already tracked at the integration checkpoint. Public symbols: `hierarchyCreateAction`, `restoreHierarchyFocus`, `HierarchyFormDialog`, `hierarchyFormClass`, `HierarchyFormBody`, `HierarchyFormFooter`.
- **Implementation / responsibility now:** Adds opt-in className and Escape callback forwarding while preserving default modal width and existing body/footer/focus helper composition. Current size: 76 lines.
- **Current public surface:** `hierarchyCreateAction` (L7), `restoreHierarchyFocus` (L21), `HierarchyFormDialog` (L30), `hierarchyFormClass` (L58), `HierarchyFormBody` (L61), `HierarchyFormFooter` (L71).
- **Callable parameter/interface evidence:**

```typescript
hierarchyCreateAction(id: string, label: string, onSelect: () => void) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:7
```

```typescript
restoreHierarchyFocus(opener: React.RefObject<HTMLElement>) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:21
```

```typescript
HierarchyFormDialog({
  title,
  busy,
  close,
  restoreFocus,
  className,
  onEscapeKeyDown,
  children,
}: React.PropsWithChildren<{
  title: string;
  busy: boolean;
  close: () => void;
  restoreFocus?: () => void;
  className?: string;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}>) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:30
```

```typescript
hierarchyFormClass(modal: boolean) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:58
```

```typescript
HierarchyFormBody({
  modal,
  children,
}: React.PropsWithChildren<{ modal: boolean }>) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:61
```

```typescript
HierarchyFormFooter({
  modal,
  children,
}: React.PropsWithChildren<{ modal: boolean }>) // apps/src/features/properties/components/hierarchy-form-dialog.tsx:71
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/components/layouts` (L4, import); `@/components/ui/dialog` (L5, import).
- **Static import consumers:** `apps/src/features/properties/components/building-form.tsx:17`; `apps/src/features/properties/components/floor-form.tsx:19`; `apps/src/features/properties/components/floor-list.tsx:22`; `apps/src/features/properties/components/property-form.tsx:29`; `apps/src/features/properties/components/property-list.tsx:22`; `apps/src/features/properties/components/property-structure-workspace.tsx:28`; `apps/src/features/properties/components/room-form.tsx:15`; `apps/src/features/properties/components/room-list-section.tsx:21`.
- **Uncommitted diff evidence:** `@@ -32,19 +32,24 @@ export const HierarchyFormDialog = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/hierarchy-form-dialog.tsx:1–76`; SHA-256 `e80573a3e4923aa3ff92b02b7d42ae1e5b86062ba2becb6d936d55e8bd73c659`. Review full sides with `git show 59b0319:apps/src/features/properties/components/hierarchy-form-dialog.tsx`, `git show HEAD:apps/src/features/properties/components/hierarchy-form-dialog.tsx`, and `git diff HEAD -- apps/src/features/properties/components/hierarchy-form-dialog.tsx` as applicable.

#### C050. `apps/src/features/properties/components/property-detail.tsx`

- **Responsibility before baseline:** Property information/lifecycle and server-paged Building configuration owned directly by the page; no Room workspace orchestration.
- **Committed HEAD checkpoint:** 388 lines; already tracked at the integration checkpoint. Public symbols: `PropertyDetail`.
- **Implementation / responsibility now:** Replaces the original Building-oriented detail body and later embedded Room lists with URL-owned Rooms/Structure/Information tabs, compact Property status heading, direct information cards and delegated workspace ownership. Current size: 301 lines.
- **Current public surface:** `PropertyDetail` (L35).
- **Callable parameter/interface evidence:**

```typescript
PropertyDetail({ id }: { id: string }) // apps/src/features/properties/components/property-detail.tsx:35
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `lucide-react` (L2, import); `react` (L9, import); `react-router` (L10, import); `@/components/layouts` (L12, import); `@/components/states` (L13, import); `@/components/ui/button` (L14, import); `@/components/ui/tabs` (L15, import); `@/config/audit-entry` (L16, import); `@/lib/property-context` (L17, import); `@/lib/property-workspace-search` (L18, import); `@/lib/query-keys` (L19, import); `@/lib/session/session-provider` (L20, import); `../api/properties` (L22, import); `../api/property-contracts` (L23, import); `../lib/property-navigation` (L24, import); `./hierarchy-detail-presentation` (L26, import); `./property-form` (L30, import); `./property-list` (L31, import); `./property-structure-workspace` (L32, import); `./room-list-section` (L33, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:13`.
- **Hook calls / ownership evidence:** `usePropertyContext` L36, `useQueryClient` L37, `useSession` L38, `useLocation` L39, `useSearchParams` L40, `React.useState` L48, `React.useState` L51, `React.useRef` L52, `React.useState` L53, `React.useEffect` L54.
- **Local state/ref declarations:** `[snapshot, setSnapshot]` via `React.useState` L48, `[mode, setMode]` via `React.useState` L51, `opener` via `React.useRef` L52, `[opening, setOpening]` via `React.useState` L53.
- **Committed diff evidence:** `@@ -2,17 +2,17 @@ import { useQuery, useQueryClient } from '@tanstack/react-query';`; `@@ -38,12 +38,15 @@ import {`; `@@ -60,7 +63,11 @@ export const PropertyDetail = ({ id }: { id: string }) => {`; `@@ -237,106 +244,122 @@ export const PropertyDetail = ({ id }: { id: string }) => {`.
- **Uncommitted diff evidence:** `@@ -1,4 +1,4 @@`; `@@ -9,36 +9,28 @@ import {`; `@@ -47,28 +39,22 @@ export const PropertyDetail = ({ id }: { id: string }) => {`; `@@ -82,8 +68,6 @@ export const PropertyDetail = ({ id }: { id: string }) => {`; `@@ -120,29 +104,18 @@ export const PropertyDetail = ({ id }: { id: string }) => {`; `@@ -151,12 +124,24 @@ export const PropertyDetail = ({ id }: { id: string }) => {`; `@@ -219,154 +204,82 @@ export const PropertyDetail = ({ id }: { id: string }) => {`.
- **Snapshot evidence:** `apps/src/features/properties/components/property-detail.tsx:1–301`; SHA-256 `4fe6286e5f3800694f1f70ae2dc6c861d0c99fe24c6fc53bd63e0f10cf7be2c6`. Review full sides with `git show 59b0319:apps/src/features/properties/components/property-detail.tsx`, `git show HEAD:apps/src/features/properties/components/property-detail.tsx`, and `git diff HEAD -- apps/src/features/properties/components/property-detail.tsx` as applicable.

#### C051. `apps/src/features/properties/components/property-form.tsx`

- **Responsibility before baseline:** Existing Property create/edit/lifecycle form, permissions, dirty guards and version/conflict handling.
- **Committed HEAD checkpoint:** 400 lines; already tracked at the integration checkpoint. Public symbols: `PropertyCreate`, `PropertyCreateDialog`, `PropertyDialog`.
- **Implementation / responsibility now:** Committed integration adjusts Property lifecycle messaging for descendant Rooms; normal-success extra Detail links are not introduced by this file. Current size: 400 lines.
- **Current public surface:** `PropertyCreate` (L106), `PropertyCreateDialog` (L108), `PropertyDialog` (L230).
- **Callable parameter/interface evidence:**

```typescript
PropertyCreate() // apps/src/features/properties/components/property-form.tsx:106
```

```typescript
PropertyCreateDialog(props: {
  close: () => void;
  restoreFocus: () => void;
}) // apps/src/features/properties/components/property-form.tsx:108
```

```typescript
PropertyDialog({
  initial,
  mode,
  close,
  committed,
  restoreFocus,
}: {
  initial: Property;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  committed: (next: Property) => void;
  restoreFocus: () => void;
}) // apps/src/features/properties/components/property-form.tsx:230
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/layouts` (L5, import); `@/components/states` (L10, import); `@/components/ui/form/field-error` (L11, import); `@/components/ui/form/input-field` (L12, import); `@/lib/form-changes` (L13, import); `@/lib/property-context` (L14, import); `@/lib/session/session-provider` (L15, import); `@/lib/unsaved-changes` (L16, import); `../api/hierarchy-contracts` (L18, import); `../api/properties` (L24, import); `../api/property-contracts` (L25, import); `../hooks/use-property-command` (L26, import); `../lib/property-navigation` (L27, import); `./hierarchy-form-dialog` (L29, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:14`; `apps/src/features/properties/components/property-detail.tsx:30`; `apps/src/features/properties/components/property-list.tsx:26`.
- **Hook calls / ownership evidence:** `useLocation` L120, `useNavigate` L121, `useOptionalUnsavedChanges` L122, `usePropertyCommand` L123, `useSession` L124, `React.useState` L130, `React.useState` L131, `useFormChanges` L132, `useDirtyForm` L134, `useSession` L243, `usePropertyContext` L244, `usePropertyCommand` L245, `React.useState` L246, `React.useState` L247, `React.useState` L248, `React.useState` L249, `useFormChanges` L252, `useDirtyForm` L262.
- **Local state/ref declarations:** `[values, setValues]` via `React.useState` L130, `[created, setCreated]` via `React.useState` L131, `[snapshot, setSnapshot]` via `React.useState` L246, `[values, setValues]` via `React.useState` L247, `[reason, setReason]` via `React.useState` L248, `[confirmed, setConfirmed]` via `React.useState` L249.
- **Committed diff evidence:** `@@ -335,9 +335,9 @@ export const PropertyDialog = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/property-form.tsx:1–400`; SHA-256 `fe2b11371bf25a038e3d8bcf83b3a8eb29833834b324cdf64d312afd1e8ce9da`. Review full sides with `git show 59b0319:apps/src/features/properties/components/property-form.tsx`, `git show HEAD:apps/src/features/properties/components/property-form.tsx`, and `git diff HEAD -- apps/src/features/properties/components/property-form.tsx` as applicable.

#### C052. `apps/src/features/properties/components/property-structure-workspace.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New orchestration for independent Rooms, server-paged Buildings, multiple bordered disclosures, per-Building detail/Floor/Room reads, auto-first-Floor selection, contextual dialogs and aggregate restoration readiness. Success-only saved-link state is absent. Current size: 546 lines.
- **Current public surface:** `PropertyStructureWorkspace` (L356).
- **Callable parameter/interface evidence:**

```typescript
PropertyStructureWorkspace({
  propertyId,
}: {
  propertyId: string;
}) // apps/src/features/properties/components/property-structure-workspace.tsx:356
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `lucide-react` (L2, import); `react` (L3, import); `react-router` (L4, import); `@/components/states` (L6, import); `@/components/ui/button` (L7, import); `@/lib/property-context` (L8, import); `@/lib/property-workspace-search` (L9, import); `@/lib/query-keys` (L10, import); `@/lib/session/session-provider` (L11, import); `../api/building-queries` (L13, import); `../api/floor-queries` (L14, import); `../api/hierarchy-contracts` (L15, import); `../hooks/use-hierarchy-filters` (L16, import); `../hooks/use-structure-pages` (L17, import); `../hooks/use-structure-position` (L21, import); `../hooks/use-structure-search` (L22, import); `../lib/property-navigation` (L23, import); `./building-form` (L25, import); `./floor-form` (L26, import); `./hierarchy-filters` (L27, import); `./hierarchy-form-dialog` (L28, import); `./property-list` (L29, import); `./room-form` (L30, import); `./scope-workspace-links` (L31, import); `./structure-floor-selector` (L32, import); `./structure-load-more` (L33, import); `./structure-room-section` (L34, import).
- **Static import consumers:** `apps/src/features/properties/components/property-detail.tsx:32`.
- **Hook calls / ownership evidence:** `usePropertyContext` L52, `useSession` L53, `useLocation` L54, `useHierarchyFilters` L57, `useStructureFloors` L62, `useQuery` L68, `React.useState` L81, `React.useCallback` L82, `React.useEffect` L96, `React.useEffect` L114, `usePropertyContext` L252, `useSession` L253, `useLocation` L254, `React.useId` L255, `React.useId` L256, `useQuery` L260, `React.useCallback` L269, `React.useEffect` L273, `usePropertyContext` L361, `useLocation` L362, `useStructureSearch` L363, `React.useState` L364, `React.useRef` L365, `React.useState` L366, `React.useCallback` L369, `React.useState` L376, `useStructureBuildings` L379, `useStructurePosition` L385.
- **Local state/ref declarations:** `[roomsReady, setRoomsReady]` via `React.useState` L81, `[creating, setCreating]` via `React.useState` L364, `opener` via `React.useRef` L365, `[branchReady, setBranchReady]` via `React.useState` L366, `[independentReady, setIndependentReady]` via `React.useState` L376.
- **Addition evidence:** untracked file, full current source L1–L546; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/property-structure-workspace.tsx:1–546`; SHA-256 `b90fb7855187e65d95163f28e503b180d7e159b735f991104de687e1350d1cd3`. Review full sides with `git show 59b0319:apps/src/features/properties/components/property-structure-workspace.tsx`, `git show HEAD:apps/src/features/properties/components/property-structure-workspace.tsx`, and `git diff HEAD -- apps/src/features/properties/components/property-structure-workspace.tsx` as applicable.

#### C053. `apps/src/features/properties/components/room-controls.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 149 lines; introduced in the integration commit. Public symbols: `RoomChoice`, `RoomLocationFields`.
- **Implementation / responsibility now:** Introduces shared Room status/location controls. Local delta supplies remote paged choices, selected identity fallback, editable active-only rules and opt-in validation-space control; defaults remain for forms. Current size: 162 lines.
- **Current public surface:** `RoomChoice` (L15), `RoomLocationFields` (L62).
- **Callable parameter/interface evidence:**

```typescript
RoomChoice({
  label,
  value,
  onChange,
  options,
  disabled,
  error,
  reserveErrorSpace = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  error?: string;
  reserveErrorSpace?: boolean;
}) // apps/src/features/properties/components/room-controls.tsx:15
```

```typescript
RoomLocationFields({
  buildings,
  floors,
  buildingId,
  floorId,
  onBuildingChange,
  onFloorChange,
  showBuilding = true,
  showFloor = true,
  editable = false,
  disabled = false,
  errors = {},
  reserveErrorSpace = true,
}: Pick<ReturnType<typeof useRoomLocations>, 'buildings' | 'floors'> & {
  buildingId: string;
  floorId: string;
  onBuildingChange: (value: string) => void;
  onFloorChange: (value: string) => void;
  showBuilding?: boolean;
  showFloor?: boolean;
  editable?: boolean;
  disabled?: boolean;
  errors?: Record<string, string>;
  reserveErrorSpace?: boolean;
}) // apps/src/features/properties/components/room-controls.tsx:62
```
- **Dependencies:** `react` (L1, import); `@/components/ui/form/field-error` (L3, import); `@/components/ui/searchable-select` (L4, import); `@/components/ui/select` (L5, import); `../hooks/use-room-locations` (L13, import).
- **Static import consumers:** `apps/src/features/properties/components/room-filters.tsx:13`; `apps/src/features/properties/components/room-form.tsx:21`; `apps/src/features/properties/components/structure-floor-selector.tsx:12`.
- **Hook calls / ownership evidence:** `React.useId` L32.
- **Committed diff evidence:** `@@ -0,0 +1,149 @@`.
- **Uncommitted diff evidence:** `@@ -19,6 +19,7 @@ export const RoomChoice = ({`; `@@ -26,6 +27,7 @@ export const RoomChoice = ({`; `@@ -50,7 +52,9 @@ export const RoomChoice = ({`; `@@ -67,7 +71,8 @@ export const RoomLocationFields = ({`; `@@ -77,6 +82,7 @@ export const RoomLocationFields = ({`; `@@ -108,17 +114,20 @@ export const RoomLocationFields = ({`; `@@ -126,17 +135,21 @@ export const RoomLocationFields = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-controls.tsx:1–162`; SHA-256 `4b71ccd36740880c1e82b73f47b6aee4fc80343c5faa2a231cb84d1ab1ac4900`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-controls.tsx`, `git show HEAD:apps/src/features/properties/components/room-controls.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-controls.tsx` as applicable.

#### C054. `apps/src/features/properties/components/room-detail-content.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New reusable read facts and configuration links shared by Room Detail and Quick View, separating presentation from editor entry and commands. Current size: 75 lines.
- **Current public surface:** `RoomDetailContent` (L12).
- **Callable parameter/interface evidence:**

```typescript
RoomDetailContent({
  item,
  returnTo,
}: {
  item: RoomRead;
  returnTo?: string;
}) // apps/src/features/properties/components/room-detail-content.tsx:12
```
- **Dependencies:** `react-router` (L1, import); `../api/room-contracts` (L3, import); `../lib/property-navigation` (L4, import); `./hierarchy-detail-presentation` (L6, import); `./room-presentation` (L10, import).
- **Static import consumers:** `apps/src/features/properties/components/room-pages.tsx:21`; `apps/src/features/properties/components/room-preview-drawer.tsx:23`.
- **Addition evidence:** untracked file, full current source L1–L75; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/room-detail-content.tsx:1–75`; SHA-256 `be913b6999a507fdde9bab36610da13a6db9c3eb8428139ebbf4524586c28648`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-detail-content.tsx`, `git show HEAD:apps/src/features/properties/components/room-detail-content.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-detail-content.tsx` as applicable.

#### C055. `apps/src/features/properties/components/room-filters.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 134 lines; introduced in the integration commit. Public symbols: `RoomFilters`.
- **Implementation / responsibility now:** Moves Room criteria to a directly visible five-field desktop row with responsive wrapping and visible Independent Only. Existing available-only URLs still get a removable chip. Chip clearing, pending text, IME and URL writes remain delegated to useRoomFilters. Current size: 182 lines.
- **Current public surface:** `RoomFilters` (L16).
- **Callable parameter/interface evidence:**

```typescript
RoomFilters({
  scope,
  filters,
  locations,
}: {
  scope: RoomListScope;
  filters: ReturnType<typeof useRoomFilters>;
  locations: ReturnType<typeof useRoomLocations>;
}) // apps/src/features/properties/components/room-filters.tsx:16
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `@/components/layouts` (L4, import); `@/components/ui/button` (L5, import); `@/components/ui/checkbox` (L6, import); `@/components/ui/form/input-field` (L7, import); `../hooks/use-room-filters` (L9, import); `../hooks/use-room-locations` (L10, import); `../lib/room-list-scope` (L11, import); `./room-controls` (L13, import); `./room-presentation` (L14, import).
- **Static import consumers:** `apps/src/features/properties/components/room-list-section.tsx:25`.
- **Hook calls / ownership evidence:** `React.useId` L25, `React.useRef` L26, `React.useRef` L27, `React.useLayoutEffect` L50.
- **Local state/ref declarations:** `root` via `React.useRef` L26, `pendingFocus` via `React.useRef` L27.
- **Committed diff evidence:** `@@ -0,0 +1,134 @@`.
- **Uncommitted diff evidence:** `@@ -1,4 +1,4 @@`; `@@ -7,8 +7,8 @@ import { Checkbox } from '@/components/ui/checkbox';`; `@@ -16,119 +16,167 @@ import { roomStatuses } from './room-presentation';`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-filters.tsx:1–182`; SHA-256 `eedad80661aa74ce841b9e23e0111c7b926b03e16e73131f76b2b5e4b5cec876`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-filters.tsx`, `git show HEAD:apps/src/features/properties/components/room-filters.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-filters.tsx` as applicable.

#### C056. `apps/src/features/properties/components/room-form.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 210 lines; introduced in the integration commit. Public symbols: `RoomForm`.
- **Implementation / responsibility now:** Introduces Room create/edit/lifecycle UI. Current composition includes explicit location modes, wider two-column creation, consecutive-create submit intent, read-recovery controls and embedded Edit-mode Floor creation; Create mode has no Add Floor action or new-item Detail link. Current size: 410 lines.
- **Current public surface:** `RoomForm` (L23).
- **Callable parameter/interface evidence:**

```typescript
RoomForm(props: RoomFormProps) // apps/src/features/properties/components/room-form.tsx:23
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/layouts` (L5, import); `@/components/ui/button` (L6, import); `@/components/ui/checkbox` (L7, import); `@/components/ui/form/field-error` (L8, import); `@/components/ui/form/input-field` (L9, import); `../api/hierarchy-contracts` (L11, import); `../hooks/use-room-form` (L12, import); `./floor-form` (L14, import); `./hierarchy-form-dialog` (L15, import); `./room-controls` (L21, import); `./room-presentation` (L22, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:30`; `apps/src/features/properties/components/room-list-section.tsx:26`; `apps/src/features/properties/components/room-pages.tsx:22`; `apps/src/features/properties/components/room-preview-drawer.tsx:24`.
- **Hook calls / ownership evidence:** `React.useId` L25, `React.useState` L26, `React.useEffect` L34, `React.useRef` L38, `React.useRef` L39, `React.useState` L44, `useRoomForm` L74, `React.useEffect` L75.
- **Local state/ref declarations:** `[creatingFloor, setCreatingFloor]` via `React.useState` L26, `childOpen` via `React.useRef` L38, `roomOpener` via `React.useRef` L39, `[createdFloor, setCreatedFloor]` via `React.useState` L44.
- **Committed diff evidence:** `@@ -0,0 +1,210 @@`.
- **Uncommitted diff evidence:** `@@ -1,12 +1,17 @@`; `@@ -17,6 +22,26 @@ import { RoomChoice, RoomLocationFields } from './room-controls';`; `@@ -35,9 +60,24 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -54,15 +94,25 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -111,19 +161,6 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -149,6 +186,105 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -162,6 +298,29 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -173,6 +332,17 @@ export const RoomForm = (props: RoomFormProps) => {`; `@@ -195,12 +365,42 @@ export const RoomForm = (props: RoomFormProps) => {`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-form.tsx:1–410`; SHA-256 `fb8a4e200a209e4011f8bdebbb49e5fc51f1b07ef1f651b3060bbd74d6a791fa`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-form.tsx`, `git show HEAD:apps/src/features/properties/components/room-form.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-form.tsx` as applicable.

#### C057. `apps/src/features/properties/components/room-list-section.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 164 lines; introduced in the integration commit. Public symbols: `RoomListSection`.
- **Implementation / responsibility now:** Evolves the initial scoped Room list into the full-width RoomWorkspace with filters/chips/single result count/table or cards, pagination, contextual Create and URL Quick View. The obsolete location sidebar/Sheet and post-create link banner are not rendered. Current size: 252 lines.
- **Current public surface:** `RoomWorkspace` (L30).
- **Callable parameter/interface evidence:**

```typescript
RoomWorkspace({
  scope,
  canCreate = true,
}: {
  scope: Exclude<RoomListScope, { kind: 'independent' }>;
  canCreate?: boolean;
}) // apps/src/features/properties/components/room-list-section.tsx:30
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/data-display` (L5, import); `@/components/layouts` (L6, import); `@/components/states` (L7, import); `@/components/ui/button` (L8, import); `@/lib/property-context` (L9, import); `@/lib/query-keys` (L10, import); `@/lib/session/session-provider` (L11, import); `../api/room-queries` (L13, import); `../hooks/use-room-filters` (L14, import); `../hooks/use-room-locations` (L15, import); `../hooks/use-room-position` (L16, import); `../hooks/use-room-preview` (L17, import); `../lib/room-list-scope` (L18, import); `./hierarchy-detail-presentation` (L20, import); `./hierarchy-form-dialog` (L21, import); `./room-filters` (L25, import); `./room-form` (L26, import); `./room-preview-drawer` (L27, import); `./room-results` (L28, import).
- **Static import consumers:** `apps/src/features/properties/components/property-detail.tsx:33`.
- **Hook calls / ownership evidence:** `usePropertyContext` L37, `useSession` L38, `useLocation` L39, `useRoomFilters` L40, `useRoomLocations` L41, `React.useState` L46, `React.useRef` L47, `useQuery` L48, `useRoomPreview` L63, `React.useEffect` L64, `useRoomPosition` L67.
- **Local state/ref declarations:** `[creating, setCreating]` via `React.useState` L46, `opener` via `React.useRef` L47.
- **Committed diff evidence:** `@@ -0,0 +1,164 @@`.
- **Uncommitted diff evidence:** `@@ -12,6 +12,9 @@ import { useSession } from '@/lib/session/session-provider';`; `@@ -21,19 +24,25 @@ import {`; `@@ -51,114 +60,193 @@ export const RoomListSection = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-list-section.tsx:1–252`; SHA-256 `940c161e75c13d1fec2d211bd642472275f18173676ca9c563de08eeed9cf8fe`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-list-section.tsx`, `git show HEAD:apps/src/features/properties/components/room-list-section.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-list-section.tsx` as applicable.

#### C058. `apps/src/features/properties/components/room-pages.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 248 lines; introduced in the integration commit. Public symbols: `RoomList`, `RoomDetail`, `RoomCreate`.
- **Implementation / responsibility now:** Committed layer adds Room routes. Current RoomList is a validated legacy redirect to Property Rooms; RoomDetail reuses shared facts/editor-entry and versioned forms; direct RoomCreate remains supported. Current size: 174 lines.
- **Current public surface:** `RoomList` (L23), `RoomDetail` (L40), `RoomCreate` (L162).
- **Callable parameter/interface evidence:**

```typescript
RoomList({ propertyId }: { propertyId: string }) // apps/src/features/properties/components/room-pages.tsx:23
```

```typescript
RoomDetail({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) // apps/src/features/properties/components/room-pages.tsx:40
```

```typescript
RoomCreate({ propertyId }: { propertyId: string }) // apps/src/features/properties/components/room-pages.tsx:162
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `lucide-react` (L2, import); `react-router` (L3, import); `@/components/layouts` (L5, import); `@/components/states` (L6, import); `@/config/audit-entry` (L7, import); `@/lib/property-context` (L8, import); `@/lib/query-keys` (L9, import); `@/lib/session/session-provider` (L10, import); `../api/room-queries` (L12, import); `../hooks/use-room-editor-entry` (L13, import); `../lib/property-navigation` (L14, import); `./room-detail-content` (L21, import); `./room-form` (L22, import).
- **Static import consumers:** `apps/src/app/routes/app/properties.tsx:16`.
- **Hook calls / ownership evidence:** `useLocation` L24, `usePropertyContext` L47, `useSession` L48, `useLocation` L49, `useRoomEditorEntry` L50, `useQuery` L52.
- **Committed diff evidence:** `@@ -0,0 +1,248 @@`.
- **Uncommitted diff evidence:** `@@ -1,7 +1,6 @@`; `@@ -10,23 +9,17 @@ import { usePropertyContext } from '@/lib/property-context';`; `@@ -54,31 +47,13 @@ export const RoomDetail = ({`; `@@ -169,64 +144,15 @@ export const RoomDetail = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-pages.tsx:1–174`; SHA-256 `9bc61ae6039071248c4218804052df82a1acec75c1368919b6dd4f3e52a28d3a`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-pages.tsx`, `git show HEAD:apps/src/features/properties/components/room-pages.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-pages.tsx` as applicable.

#### C059. `apps/src/features/properties/components/room-presentation.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 31 lines; introduced in the integration commit. Public symbols: `roomStatuses`, `roomMoney`, `roomLocation`, `RoomStatus`.
- **Implementation / responsibility now:** Introduces canonical status text, lossless money formatting and location fallback; local compact status labels serve tiles, with compact status native titles removed. Current size: 46 lines.
- **Current public surface:** `roomStatuses` (L5), `roomMoney` (L11), `roomLocation` (L13), `RoomStatus` (L16).
- **Callable parameter/interface evidence:**

```typescript
roomMoney(amount: string) // apps/src/features/properties/components/room-presentation.tsx:11
```

```typescript
roomLocation(room: RoomRead) // apps/src/features/properties/components/room-presentation.tsx:13
```

```typescript
RoomStatus({
  status,
  compact = false,
}: {
  status: RoomRead['status'];
  compact?: boolean;
}) // apps/src/features/properties/components/room-presentation.tsx:16
```
- **Dependencies:** `@/components/data-display` (L1, import); `../api/room-contracts` (L3, import).
- **Static import consumers:** `apps/src/features/properties/components/compact-room-grid.tsx:10`; `apps/src/features/properties/components/room-detail-content.tsx:10`; `apps/src/features/properties/components/room-filters.tsx:14`; `apps/src/features/properties/components/room-form.tsx:22`; `apps/src/features/properties/components/room-results.tsx:17`.
- **Committed diff evidence:** `@@ -0,0 +1,31 @@`.
- **Uncommitted diff evidence:** `@@ -13,10 +13,25 @@ export const roomMoney = (amount: string) =>`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-presentation.tsx:1–46`; SHA-256 `82f40842680a57bf219885942a7bfea136c4fec4c56cafba5da3a26e3fb63618`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-presentation.tsx`, `git show HEAD:apps/src/features/properties/components/room-presentation.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-presentation.tsx` as applicable.

#### C060. `apps/src/features/properties/components/room-preview-drawer.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New URL-driven Sheet: guarded read query, shared Room facts, fresh-authority editor entry, embedded forms, busy close prevention and deliberate focus/history restoration. Current size: 202 lines.
- **Current public surface:** `RoomPreviewDrawer` (L26).
- **Callable parameter/interface evidence:**

```typescript
RoomPreviewDrawer({
  propertyId,
  id,
  valid,
  close,
  background,
  restoreFocus,
}: {
  propertyId: string;
  id?: string;
  valid: boolean;
  close: () => void;
  background: string;
  restoreFocus: () => void;
}) // apps/src/features/properties/components/room-preview-drawer.tsx:26
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/states` (L5, import); `@/components/ui/button` (L6, import); `@/components/ui/sheet` (L7, import); `@/config/audit-entry` (L14, import); `@/lib/property-context` (L15, import); `@/lib/query-keys` (L16, import); `@/lib/session/session-provider` (L17, import); `../api/room-queries` (L19, import); `../hooks/use-room-editor-entry` (L20, import); `../lib/property-navigation` (L21, import); `./room-detail-content` (L23, import); `./room-form` (L24, import).
- **Static import consumers:** `apps/src/features/properties/components/room-list-section.tsx:27`.
- **Hook calls / ownership evidence:** `useSession` L41, `usePropertyContext` L42, `useLocation` L43, `useRoomEditorEntry` L46, `React.useState` L47, `React.useState` L48, `useQuery` L50, `React.useRef` L56, `React.useEffect` L59.
- **Local state/ref declarations:** `[busy, setBusy]` via `React.useState` L47, `[creatingFloor, setCreatingFloor]` via `React.useState` L48, `heading` via `React.useRef` L56.
- **Addition evidence:** untracked file, full current source L1–L202; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/room-preview-drawer.tsx:1–202`; SHA-256 `f963dec1973981d9e31087fcdacb50516d1ca2e6236627a1b18f9643c6ebb968`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-preview-drawer.tsx`, `git show HEAD:apps/src/features/properties/components/room-preview-drawer.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-preview-drawer.tsx` as applicable.

#### C061. `apps/src/features/properties/components/room-results.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 108 lines; introduced in the integration commit. Public symbols: `RoomResults`.
- **Implementation / responsibility now:** Introduces responsive table/cards. Current row action is one shared-primitive eye Quick View button; Room-code links retain Detail navigation. Action-column CSS is local and fallback Detail behavior remains when no preview callback is supplied. Current size: 154 lines.
- **Current public surface:** `RoomResults` (L19).
- **Callable parameter/interface evidence:**

```typescript
RoomResults({
  items,
  propertyId,
  returnTo,
  onPreview,
}: {
  items: RoomRead[];
  propertyId: string;
  returnTo: string;
  onPreview?: (id: string) => void;
}) // apps/src/features/properties/components/room-results.tsx:19
```
- **Dependencies:** `lucide-react` (L1, import); `react-router` (L2, import); `@/components/data-display` (L4, import); `@/components/ui/button` (L5, import); `@/components/ui/tooltip` (L6, import); `../api/room-contracts` (L13, import); `../lib/property-navigation` (L14, import); `./hierarchy-detail-presentation` (L16, import); `./room-presentation` (L17, import).
- **Static import consumers:** `apps/src/features/properties/components/room-list-section.tsx:28`.
- **Committed diff evidence:** `@@ -0,0 +1,108 @@`.
- **Uncommitted diff evidence:** `@@ -1,6 +1,14 @@`; `@@ -12,12 +20,36 @@ export const RoomResults = ({`; `@@ -25,17 +57,29 @@ export const RoomResults = ({`; `@@ -67,6 +111,7 @@ export const RoomResults = ({`; `@@ -80,6 +125,7 @@ export const RoomResults = ({`.
- **Snapshot evidence:** `apps/src/features/properties/components/room-results.tsx:1–154`; SHA-256 `8a1b1dc2ca94fb918eb5d334fd4e800b14a046a0206d5a674e1965adb981c99e`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-results.tsx`, `git show HEAD:apps/src/features/properties/components/room-results.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-results.tsx` as applicable.

#### C062. `apps/src/features/properties/components/room-scope-navigation.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New standalone disclosure-based location navigator with paged Building/Floor choices. Current RoomWorkspace no longer imports or mounts it; static consumer absence is a review candidate, not a deletion instruction. Current size: 210 lines.
- **Current public surface:** `RoomScopeNavigation` (L12).
- **Callable parameter/interface evidence:**

```typescript
RoomScopeNavigation({
  propertyId,
  buildingId,
  floorId,
  independentOnly = false,
  locations,
  select,
}: {
  propertyId: string;
  buildingId?: string;
  floorId?: string;
  independentOnly?: boolean;
  locations: ReturnType<typeof useRoomLocations>;
  select: (
    buildingId?: string,
    floorId?: string,
    independentOnly?: boolean,
  ) => void;
}) // apps/src/features/properties/components/room-scope-navigation.tsx:12
```
- **Dependencies:** `lucide-react` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/components/states` (L5, import); `@/components/ui/button` (L6, import); `@/lib/property-context` (L7, import); `../hooks/use-hierarchy-location-pages` (L9, import); `../hooks/use-room-locations` (L10, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `usePropertyContext` L31, `useLocation` L32, `React.useState` L33, `React.useId` L34, `useHierarchyLocationPages` L35, `useHierarchyLocationPages` L40.
- **Local state/ref declarations:** `[expanded, setExpanded]` via `React.useState` L33.
- **Addition evidence:** untracked file, full current source L1–L210; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/room-scope-navigation.tsx:1–210`; SHA-256 `a387ce943bd243fe91ed5e1f27174124295d05c06d86b8805b4612cc165ad2ca`. Review full sides with `git show 59b0319:apps/src/features/properties/components/room-scope-navigation.tsx`, `git show HEAD:apps/src/features/properties/components/room-scope-navigation.tsx`, and `git diff HEAD -- apps/src/features/properties/components/room-scope-navigation.tsx` as applicable.

#### C063. `apps/src/features/properties/components/scope-workspace-links.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New shared feature links connect Building/Floor configuration to scoped Rooms or Structure using validated navigation helpers and existing link-button presentation. Current size: 71 lines.
- **Current public surface:** `WorkspaceRoomLink` (L12), `ScopeWorkspaceLinks` (L31).
- **Callable parameter/interface evidence:**

```typescript
WorkspaceRoomLink({
  scope,
  label = 'Xem phòng',
}: {
  scope: RoomListScope;
  label?: string;
}) // apps/src/features/properties/components/scope-workspace-links.tsx:12
```

```typescript
ScopeWorkspaceLinks({
  scope,
}: {
  scope: Extract<RoomListScope, { kind: 'building' | 'floor' }>;
}) // apps/src/features/properties/components/scope-workspace-links.tsx:31
```
- **Dependencies:** `react-router` (L1, import); `@/components/ui/button` (L3, import); `../lib/property-navigation` (L5, import); `../lib/room-list-scope` (L10, import).
- **Static import consumers:** `apps/src/features/properties/components/building-detail.tsx:26`; `apps/src/features/properties/components/floor-detail.tsx:27`; `apps/src/features/properties/components/property-structure-workspace.tsx:31`; `apps/src/features/properties/components/structure-room-section.tsx:12`.
- **Hook calls / ownership evidence:** `useLocation` L19, `useLocation` L36.
- **Addition evidence:** untracked file, full current source L1–L71; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/scope-workspace-links.tsx:1–71`; SHA-256 `8c0920c9d3065561636b943f3f9da61fa4b48ab2f8237316157551ffc6603995`. Review full sides with `git show 59b0319:apps/src/features/properties/components/scope-workspace-links.tsx`, `git show HEAD:apps/src/features/properties/components/scope-workspace-links.tsx`, and `git diff HEAD -- apps/src/features/properties/components/scope-workspace-links.tsx` as applicable.

#### C064. `apps/src/features/properties/components/structure-floor-selector.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New controlled selected-Floor UI: Tabs for loaded choices, remote discovery for larger/filtered collections, empty versus filtered-empty/loading/error handling and contextual actions. Width and selector-open state affect composition. Current size: 250 lines.
- **Current public surface:** `StructureFloorSelector` (L15).
- **Callable parameter/interface evidence:**

```typescript
StructureFloorSelector({
  query,
  selected,
  selectedId,
  filters,
  select,
  createAction,
  panel,
  children,
}: {
  query: ReturnType<typeof useStructureFloors>;
  selected?: Floor;
  selectedId: string;
  filters: ReturnType<typeof useHierarchyFilters>;
  select: (id: string) => void;
  createAction?: React.ReactNode;
  panel?: React.ReactNode;
  children?: React.ReactNode;
}) // apps/src/features/properties/components/structure-floor-selector.tsx:15
```
- **Dependencies:** `react` (L1, import); `@/components/states` (L3, import); `@/components/ui/button` (L4, import); `@/components/ui/searchable-select` (L5, import); `@/components/ui/tabs` (L6, import); `../api/hierarchy-contracts` (L8, import); `../hooks/use-hierarchy-filters` (L9, import); `../hooks/use-structure-pages` (L10, import); `./room-controls` (L12, import); `./structure-load-more` (L13, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:32`.
- **Hook calls / ownership evidence:** `React.useState` L34, `React.useRef` L35, `React.useRef` L37, `React.useState` L38, `React.useLayoutEffect` L39.
- **Local state/ref declarations:** `[preferSelector, setPreferSelector]` via `React.useState` L34, `established` via `React.useRef` L35, `root` via `React.useRef` L37, `[width, setWidth]` via `React.useState` L38.
- **Addition evidence:** untracked file, full current source L1–L250; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/structure-floor-selector.tsx:1–250`; SHA-256 `192a146ec9d37d65520c9060170848ea772845e63e1a81d1d1d3cac6905d16db`. Review full sides with `git show 59b0319:apps/src/features/properties/components/structure-floor-selector.tsx`, `git show HEAD:apps/src/features/properties/components/structure-floor-selector.tsx`, and `git diff HEAD -- apps/src/features/properties/components/structure-floor-selector.tsx` as applicable.

#### C065. `apps/src/features/properties/components/structure-load-more.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New guarded append/prepend controls with explicit retry, announcements, keyboard focus and visible-anchor scroll compensation; no automatic eager traversal is implied. Current size: 117 lines.
- **Current public surface:** `StructureProgress` (L6), `StructureLoadMore` (L22).
- **Callable parameter/interface evidence:**

```typescript
StructureLoadMore({
  query,
  label,
}: {
  query: StructureProgress;
  label: string;
}) // apps/src/features/properties/components/structure-load-more.tsx:22
```
- **Dependencies:** `react` (L1, import); `@/components/ui/button` (L3, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:33`; `apps/src/features/properties/components/structure-floor-selector.tsx:13`; `apps/src/features/properties/components/structure-room-section.tsx:13`.
- **Hook calls / ownership evidence:** `React.useRef` L29, `React.useState` L30.
- **Local state/ref declarations:** `lock` via `React.useRef` L29, `[announcement, setAnnouncement]` via `React.useState` L30.
- **Addition evidence:** untracked file, full current source L1–L117; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/structure-load-more.tsx:1–117`; SHA-256 `4582379bf262b03d84123e83a49a988a30b8cac2441070c9712034bd3e9ea6a2`. Review full sides with `git show 59b0319:apps/src/features/properties/components/structure-load-more.tsx`, `git show HEAD:apps/src/features/properties/components/structure-load-more.tsx`, and `git diff HEAD -- apps/src/features/properties/components/structure-load-more.tsx` as applicable.

#### C066. `apps/src/features/properties/components/structure-room-section.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New reusable independent/Floor Room section owning the Structure Room query, permission/lifecycle gating, progress, empty/error rendering and contextual Add tile. Current size: 127 lines.
- **Current public surface:** `StructureRoomSection` (L15).
- **Callable parameter/interface evidence:**

```typescript
StructureRoomSection({
  propertyId,
  input,
  scope,
  active,
  onCreate,
  children,
  onReady,
}: {
  propertyId: string;
  input: RoomListInput;
  scope: RoomListScope;
  active: boolean;
  onCreate: () => void;
  children?: React.ReactNode;
  onReady?: (ready: boolean) => void;
}) // apps/src/features/properties/components/structure-room-section.tsx:15
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `@/components/states` (L4, import); `@/lib/property-context` (L5, import); `../api/room-contracts` (L7, import); `../hooks/use-structure-pages` (L8, import); `../lib/room-list-scope` (L9, import); `./compact-room-grid` (L11, import); `./scope-workspace-links` (L12, import); `./structure-load-more` (L13, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:34`.
- **Hook calls / ownership evidence:** `usePropertyContext` L32, `useLocation` L33, `React.useId` L36, `useStructureRooms` L37, `React.useEffect` L38.
- **Addition evidence:** untracked file, full current source L1–L127; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/components/structure-room-section.tsx:1–127`; SHA-256 `aa254955267464084760d60379f70b8c443d03886390af7f9dd732c49cec8329`. Review full sides with `git show 59b0319:apps/src/features/properties/components/structure-room-section.tsx`, `git show HEAD:apps/src/features/properties/components/structure-room-section.tsx`, and `git diff HEAD -- apps/src/features/properties/components/structure-room-section.tsx` as applicable.

#### C067. `apps/src/features/properties/hooks/use-building-form.ts`

- **Responsibility before baseline:** Building versioned command/state, parent reads and completion routing without a result callback.
- **Committed HEAD checkpoint:** 202 lines; already tracked at the integration checkpoint. Public symbols: `useBuildingForm`.
- **Implementation / responsibility now:** Adds optional create-result callback after the existing command finish path; direct create routing and mutation/cache/authorization ownership remain in the existing form hook. Current size: 205 lines.
- **Current public surface:** `useBuildingForm` (L27).
- **Callable parameter/interface evidence:**

```typescript
useBuildingForm({
  propertyId,
  initial,
  mode,
  close,
  onCreated,
}: {
  propertyId: string;
  initial?: Building;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  onCreated?: (item: Building) => void;
}) // apps/src/features/properties/hooks/use-building-form.ts:27
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/lib/property-context` (L5, import); `@/lib/query-keys` (L6, import); `@/lib/session/session-provider` (L7, import); `@/lib/unsaved-changes` (L8, import); `../api/building-queries` (L10, import); `../api/hierarchy-contracts` (L11, import); `../api/properties` (L17, import); `../lib/property-navigation` (L18, import); `./use-hierarchy-draft` (L24, import); `./use-property-command` (L25, import).
- **Static import consumers:** `apps/src/features/properties/components/building-form.tsx:14`.
- **Hook calls / ownership evidence:** `usePropertyContext` L40, `useSession` L41, `useQueryClient` L42, `usePropertyCommand` L43, `useLocation` L44, `useNavigate` L45, `useOptionalUnsavedChanges` L46, `useHierarchyDraft` L60, `useDirtyForm` L69.
- **Uncommitted diff evidence:** `@@ -29,11 +29,13 @@ export const useBuildingForm = ({`; `@@ -171,6 +173,7 @@ export const useBuildingForm = ({`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-building-form.ts:1–205`; SHA-256 `e292edff9207c99cedea441fb3f24162ed66e80dc10f95194bf0289a6969a54e`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-building-form.ts`, `git show HEAD:apps/src/features/properties/hooks/use-building-form.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-building-form.ts` as applicable.

#### C068. `apps/src/features/properties/hooks/use-floor-form.ts`

- **Responsibility before baseline:** Floor versioned command/state, ancestor reads and completion routing without a result callback/recoverCreated helper.
- **Committed HEAD checkpoint:** 257 lines; already tracked at the integration checkpoint. Public symbols: `useFloorForm`.
- **Implementation / responsibility now:** Adds create-result callback and recoverCreated read/invalidation completion. Existing versioned create/edit/lifecycle command and ancestor checks remain. Current size: 280 lines.
- **Current public surface:** `useFloorForm` (L28).
- **Callable parameter/interface evidence:**

```typescript
useFloorForm({
  propertyId,
  buildingId,
  initial,
  mode,
  close,
  onCreated,
}: {
  propertyId: string;
  buildingId: string;
  initial?: Floor;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  onCreated?: (item: Floor) => void;
}) // apps/src/features/properties/hooks/use-floor-form.ts:28
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/lib/property-context` (L5, import); `@/lib/query-keys` (L6, import); `@/lib/session/session-provider` (L7, import); `@/lib/unsaved-changes` (L8, import); `../api/building-queries` (L10, import); `../api/floor-queries` (L11, import); `../api/hierarchy-contracts` (L12, import); `../api/properties` (L18, import); `../lib/property-navigation` (L19, import); `./use-hierarchy-draft` (L25, import); `./use-property-command` (L26, import).
- **Static import consumers:** `apps/src/features/properties/components/floor-form.tsx:16`.
- **Hook calls / ownership evidence:** `usePropertyContext` L43, `useSession` L44, `useQueryClient` L45, `usePropertyCommand` L46, `useLocation` L47, `useNavigate` L48, `useOptionalUnsavedChanges` L49, `useQuery` L50, `useHierarchyDraft` L75, `useDirtyForm` L90.
- **Uncommitted diff evidence:** `@@ -31,12 +31,14 @@ export const useFloorForm = ({`; `@@ -214,6 +216,7 @@ export const useFloorForm = ({`; `@@ -231,6 +234,25 @@ export const useFloorForm = ({`; `@@ -253,5 +275,6 @@ export const useFloorForm = ({`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-floor-form.ts:1–280`; SHA-256 `07b1ff11a5d4f17025ad4fc8d2e0aadba945750f6b0724304792c2b12c5d79cb`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-floor-form.ts`, `git show HEAD:apps/src/features/properties/hooks/use-floor-form.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-floor-form.ts` as applicable.

#### C069. `apps/src/features/properties/hooks/use-hierarchy-draft.ts`

- **Responsibility before baseline:** Feature-shared snapshot/value/lifecycle state and committed adoption; no consecutive-create draft reset API.
- **Committed HEAD checkpoint:** 50 lines; already tracked at the integration checkpoint. Public symbols: `useHierarchyDraft`.
- **Implementation / responsibility now:** Adds resetDraft for consecutive Room creation: clear snapshot/created guard, adopt retained form defaults and reset lifecycle reason/confirmation. Existing consumers use unchanged defaults. Current size: 57 lines.
- **Current public surface:** `useHierarchyDraft` (L6).
- **Callable parameter/interface evidence:**

```typescript
useHierarchyDraft({
  initial,
  toValues,
  project,
}: {
  initial?: RecordType;
  toValues: (record?: RecordType) => Values;
  project: (values: Values) => SemanticValue;
}) // apps/src/features/properties/hooks/use-hierarchy-draft.ts:6
```
- **Dependencies:** `react` (L1, import); `@/lib/form-changes` (L3, import).
- **Static import consumers:** `apps/src/features/properties/hooks/use-building-form.ts:24`; `apps/src/features/properties/hooks/use-floor-form.ts:25`; `apps/src/features/properties/hooks/use-room-form.ts:26`.
- **Hook calls / ownership evidence:** `React.useState` L15, `React.useState` L16, `React.useState` L17, `React.useState` L18, `React.useState` L19, `React.useState` L20, `useFormChanges` L21.
- **Local state/ref declarations:** `[snapshot, setSnapshot]` via `React.useState` L15, `[values, setValues]` via `React.useState` L16, `[reason, setReason]` via `React.useState` L17, `[confirmed, setConfirmed]` via `React.useState` L18, `[created, setCreated]` via `React.useState` L19, `[loading, setLoading]` via `React.useState` L20.
- **Uncommitted diff evidence:** `@@ -46,5 +46,12 @@ export const useHierarchyDraft = <RecordType, Values>({`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-hierarchy-draft.ts:1–57`; SHA-256 `efddb25cea768967990caa500a5b10f7c14214272b61f7664a467b3d7beee7c7`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-hierarchy-draft.ts`, `git show HEAD:apps/src/features/properties/hooks/use-hierarchy-draft.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-hierarchy-draft.ts` as applicable.

#### C070. `apps/src/features/properties/hooks/use-hierarchy-filters.ts`

- **Responsibility before baseline:** Unnamespaced q/status/page/pageSize URL filters, debounced search and whole-location synchronization; actions replaced history.
- **Committed HEAD checkpoint:** 90 lines; already tracked at the integration checkpoint. Public symbols: `useHierarchyFilters`.
- **Implementation / responsibility now:** Adds namespaced key maps, branch reset identity and optional projected URL source. Debounce/IME, owned signature, validation and history writes replace global-query-string coupling; reset/status actions now push history by default while idle search replaces. Current size: 131 lines.
- **Current public surface:** `useHierarchyFilters` (L14).
- **Callable parameter/interface evidence:**

```typescript
useHierarchyFilters(keys: Keys = hierarchyFilterKeys, resetKey = '', source?: { params: URLSearchParams; setParams: SetURLSearchParams }) // apps/src/features/properties/hooks/use-hierarchy-filters.ts:14
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `@/lib/property-workspace-search` (L8, import).
- **Static import consumers:** `apps/src/features/properties/components/floor-list.tsx:13`; `apps/src/features/properties/components/hierarchy-filters.test.tsx:6`; `apps/src/features/properties/components/hierarchy-filters.tsx:14`; `apps/src/features/properties/components/property-list.tsx:17`; `apps/src/features/properties/components/property-structure-workspace.tsx:16`; `apps/src/features/properties/components/structure-floor-selector.tsx:9`; `apps/src/features/properties/hooks/use-structure-search.ts:23`.
- **Hook calls / ownership evidence:** `useSearchParams` L19, `useLocation` L24, `React.useRef` L28, `React.useState` L42, `React.useRef` L43, `React.useRef` L44, `React.useRef` L45, `React.useRef` L46, `React.useRef` L68, `React.useEffect` L80, `React.useEffect` L93.
- **Local state/ref declarations:** `previousScope` via `React.useRef` L28, `[searchDraft, setSearchDraft]` via `React.useState` L42, `draft` via `React.useRef` L43, `timer` via `React.useRef` L44, `composing` via `React.useRef` L45, `localNavigation` via `React.useRef` L46, `applySearch` via `React.useRef` L68.
- **Uncommitted diff evidence:** `@@ -1,66 +1,107 @@`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-hierarchy-filters.ts:1–131`; SHA-256 `657ff52b9685ceefa4ea54cd62b9fac5ade2a6b21c7dc8aee18938fbcb50b128`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-hierarchy-filters.ts`, `git show HEAD:apps/src/features/properties/hooks/use-hierarchy-filters.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-hierarchy-filters.ts` as applicable.

#### C071. `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New 50-record server-paged selector query over Building or Floor endpoints, actor/Property/branch/search/status keyed, with stable-ID deduplication and total-count-based next-page calculation. Current size: 54 lines.
- **Current public surface:** `useHierarchyLocationPages` (L11).
- **Callable parameter/interface evidence:**

```typescript
useHierarchyLocationPages(propertyId: string, branch: string | null, enabled: boolean, search = '', status?: 'active' | 'inactive') // apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:11
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `@/lib/query-keys` (L3, import); `@/lib/session/session-provider` (L4, import); `../api/building-queries` (L6, import); `../api/floor-queries` (L7, import); `../api/hierarchy-contracts` (L8, import).
- **Static import consumers:** `apps/src/features/properties/components/room-scope-navigation.tsx:9`; `apps/src/features/properties/hooks/use-room-locations.ts:12`.
- **Hook calls / ownership evidence:** `useSession` L18, `useInfiniteQuery` L19.
- **Addition evidence:** untracked file, full current source L1–L54; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:1–54`; SHA-256 `2284768dad9f9c89ed3aae8933542ca4f7e2531ff0b0783945f3ca50860555b6`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-hierarchy-location-pages.ts`, `git show HEAD:apps/src/features/properties/hooks/use-hierarchy-location-pages.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-hierarchy-location-pages.ts` as applicable.

#### C072. `apps/src/features/properties/hooks/use-property-command.ts`

- **Responsibility before baseline:** Feature-shared Property/hierarchy validation, permission refresh, errors, mutation running guard and feedback-owned refresh; no Room-localization flag.
- **Committed HEAD checkpoint:** 181 lines; already tracked at the integration checkpoint. Public symbols: `usePropertyCommand`.
- **Implementation / responsibility now:** Committed integration adds the optional Room error-localization flag to the feature-shared command hook; validation/field-error mapping can use Room names. Authority refresh, running guard and feedback-owned cache refresh remain core responsibilities. Current size: 181 lines.
- **Current public surface:** `usePropertyCommand` (L22).
- **Callable parameter/interface evidence:**

```typescript
usePropertyCommand(global: boolean, scope?: { propertyId: string; buildingId?: string }, room = false) // apps/src/features/properties/hooks/use-property-command.ts:22
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `zod` (L3, import); `@/components/ui/notifications` (L5, import); `@/lib/form-feedback` (L6, import); `@/lib/operation-feedback` (L7, import); `@/lib/property-context` (L8, import); `@/lib/query-keys` (L9, import); `@/lib/react-query` (L10, import); `@/lib/session/session-provider` (L14, import); `../api/property-contracts` (L16, import); `../lib/hierarchy-validation` (L17, import); `../lib/room-validation` (L18, import).
- **Static import consumers:** `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:9`; `apps/src/features/properties/components/property-form.tsx:26`; `apps/src/features/properties/hooks/use-building-form.ts:25`; `apps/src/features/properties/hooks/use-floor-form.ts:26`; `apps/src/features/properties/hooks/use-room-form.ts:27`.
- **Hook calls / ownership evidence:** `useSession` L27, `usePropertyContext` L28, `useQueryClient` L29, `React.useState` L30, `React.useRef` L31, `React.useState` L32, `useOperationFeedback` L34, `React.useEffect` L47.
- **Local state/ref declarations:** `[busy, setBusy]` via `React.useState` L30, `running` via `React.useRef` L31, `[errors, setErrors]` via `React.useState` L32.
- **Committed diff evidence:** `@@ -15,12 +15,14 @@ import { useSession } from '@/lib/session/session-provider';`; `@@ -53,8 +55,19 @@ export const usePropertyCommand = (`; `@@ -71,7 +84,9 @@ export const usePropertyCommand = (`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-property-command.ts:1–181`; SHA-256 `aa10beeef1e6f8bd309fb1cc83bd51215bdbfe589f0290cf25357e0d630e7272`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-property-command.ts`, `git show HEAD:apps/src/features/properties/hooks/use-property-command.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-property-command.ts` as applicable.

#### C073. `apps/src/features/properties/hooks/use-room-editor-entry.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New fresh editor-entry boundary: revalidate current authority, fetch the newest scoped Room snapshot, gate lifecycle eligibility, ignore obsolete generations and isolate actor/revision/entity identity. Current size: 85 lines.
- **Current public surface:** `useRoomEditorEntry` (L11).
- **Callable parameter/interface evidence:**

```typescript
useRoomEditorEntry(propertyId: string, id: string) // apps/src/features/properties/hooks/use-room-editor-entry.ts:11
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `@/lib/property-context` (L4, import); `@/lib/query-keys` (L5, import); `@/lib/session/session-provider` (L6, import); `../api/room-contracts` (L8, import); `../api/room-queries` (L9, import).
- **Static import consumers:** `apps/src/features/properties/components/room-pages.tsx:13`; `apps/src/features/properties/components/room-preview-drawer.tsx:20`.
- **Hook calls / ownership evidence:** `usePropertyContext` L12, `useSession` L13, `useQueryClient` L14, `React.useState` L15, `React.useState` L20, `React.useState` L21, `React.useRef` L22, `React.useRef` L23, `React.useRef` L25, `React.useEffect` L27.
- **Local state/ref declarations:** `[editor, setEditor]` via `React.useState` L15, `[opening, setOpening]` via `React.useState` L20, `[error, setError]` via `React.useState` L21, `generation` via `React.useRef` L22, `lastMode` via `React.useRef` L23, `currentIdentity` via `React.useRef` L25.
- **Addition evidence:** untracked file, full current source L1–L85; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-editor-entry.ts:1–85`; SHA-256 `ad2dd731e9798bddcda6521f78ed143c620d152375a7447045ac69918ae97463`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-editor-entry.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-editor-entry.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-editor-entry.ts` as applicable.

#### C074. `apps/src/features/properties/hooks/use-room-filters.test.tsx`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for a late composition end cannot overwrite %s; pending valid text commits atomically and does not later close preview; current execution not performed. Current size: 169 lines.
- **Dependencies:** `@testing-library/react` (L1, import); `react-router` (L2, import); `./use-room-filters` (L4, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Hook calls / ownership evidence:** `useRoomFilters` L9, `useLocation` L10, `useNavigate` L11.
- **Addition evidence:** untracked file, full current source L1–L169; no Git preimage exists.
- **Found test declarations:** L53: a late composition end cannot overwrite %s; L73: pending valid text commits atomically and does not later close preview; L87: history navigation cancels an old composition without overwriting committed text; L99: a normal completed composition still applies after the existing debounce; L114: independent, hierarchy and clear-location changes commit atomically; L141: clear all cancels drafts and removes criteria and location while retaining unrelated URL state. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-filters.test.tsx:1–169`; SHA-256 `a10cc7756fa5e286eb985e8b25a40405c866002d3191efbb37cfb9e8b63df1e8`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-filters.test.tsx`, `git show HEAD:apps/src/features/properties/hooks/use-room-filters.test.tsx`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-filters.test.tsx` as applicable.

#### C075. `apps/src/features/properties/hooks/use-room-filters.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 100 lines; introduced in the integration commit. Public symbols: `useRoomFilters`.
- **Implementation / responsibility now:** Introduces Room URL criteria and text drafts; local delta adds atomic text/explicit actions, preview handoff, independent/location exclusion, resetAll, history synchronization and stale-IME cancellation. Pagination and unrelated namespaces are preserved selectively. Current size: 194 lines.
- **Current public surface:** `useRoomFilters` (L12).
- **Callable parameter/interface evidence:**

```typescript
useRoomFilters(scope: RoomListScope) // apps/src/features/properties/hooks/use-room-filters.ts:12
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `../lib/room-list-scope` (L4, import); `../lib/room-workspace-transitions` (L10, import).
- **Static import consumers:** `apps/src/features/properties/components/room-filters.tsx:9`; `apps/src/features/properties/components/room-list-section.tsx:14`; `apps/src/features/properties/hooks/use-room-filters.test.tsx:4`.
- **Hook calls / ownership evidence:** `useLocation` L13, `useSearchParams` L14, `React.useState` L16, `React.useRef` L20, `React.useRef` L21, `React.useRef` L22, `React.useRef` L23, `React.useEffect` L42.
- **Local state/ref declarations:** `[draft, setDraft]` via `React.useState` L16, `currentDraft` via `React.useRef` L20, `timer` via `React.useRef` L21, `composing` via `React.useRef` L22, `localNavigation` via `React.useRef` L23.
- **Committed diff evidence:** `@@ -0,0 +1,100 @@`.
- **Uncommitted diff evidence:** `@@ -7,6 +7,7 @@ import {`; `@@ -21,6 +22,23 @@ export const useRoomFilters = (scope: RoomListScope) => {`; `@@ -35,26 +53,34 @@ export const useRoomFilters = (scope: RoomListScope) => {`; `@@ -63,29 +89,93 @@ export const useRoomFilters = (scope: RoomListScope) => {`; `@@ -93,6 +183,10 @@ export const useRoomFilters = (scope: RoomListScope) => {`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-filters.ts:1–194`; SHA-256 `7e85cd1e9d14adfc3ae53dd41daf8fb490a5c82da101c338e7a3fbb121bb269c`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-filters.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-filters.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-filters.ts` as applicable.

#### C076. `apps/src/features/properties/hooks/use-room-form.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 290 lines; introduced in the integration commit. Public symbols: `RoomFormProps`, `useRoomForm`.
- **Implementation / responsibility now:** Introduces versioned Room command workflow and ancestor reads. Local delta adds explicit independent/paired modes, completion intent, committed-read synchronization, duplicate/in-flight guards, stale snapshot detection, consecutive reset and callback/busy APIs. Current size: 421 lines.
- **Current public surface:** `RoomFormProps` (L29), `useRoomForm` (L44).
- **Callable parameter/interface evidence:**

```typescript
useRoomForm({
  propertyId,
  initial,
  mode,
  close,
  returnTo,
  initialLocation,
  afterCreate = 'detail',
  onCreated,
  allowCreateAnother = false,
  onBusyChange,
}: RoomFormProps) // apps/src/features/properties/hooks/use-room-form.ts:44
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `@/components/ui/notifications` (L4, import); `@/lib/property-context` (L5, import); `@/lib/query-keys` (L6, import); `@/lib/session/session-provider` (L7, import); `@/lib/unsaved-changes` (L8, import); `../api/building-queries` (L10, import); `../api/floor-queries` (L11, import); `../api/properties` (L12, import); `../api/room-contracts` (L13, import); `../api/room-queries` (L19, import); `../lib/property-navigation` (L20, import); `./use-hierarchy-draft` (L26, import); `./use-property-command` (L27, import); `./use-room-locations` (L28, import).
- **Static import consumers:** `apps/src/features/properties/components/room-form.tsx:12`.
- **Hook calls / ownership evidence:** `useLocation` L56, `usePropertyContext` L60, `useSession` L61, `useNavigate` L62, `useOptionalUnsavedChanges` L63, `usePropertyCommand` L64, `React.useState` L65, `React.useState` L66, `React.useState` L67, `React.useRef` L68, `React.useRef` L69, `React.useRef` L70, `React.useState` L71, `React.useRef` L72, `React.useRef` L73, `useHierarchyDraft` L105, `useRoomLocations` L114, `React.useLayoutEffect` L125, `React.useLayoutEffect` L133, `useDirtyForm` L137.
- **Local state/ref declarations:** `[committed, setCommitted]` via `React.useState` L65, `[savedId, setSavedId]` via `React.useState` L66, `[finishing, setFinishing]` via `React.useState` L67, `inFlight` via `React.useRef` L68, `completion` via `React.useRef` L69, `completed` via `React.useRef` L70, `[lastCreated, setLastCreated]` via `React.useState` L71, `formRef` via `React.useRef` L72, `focusNextDraft` via `React.useRef` L73.
- **Committed diff evidence:** `@@ -0,0 +1,290 @@`.
- **Uncommitted diff evidence:** `@@ -34,6 +34,12 @@ export type RoomFormProps = {`; `@@ -42,6 +48,10 @@ export const useRoomForm = ({`; `@@ -53,16 +63,27 @@ export const useRoomForm = ({`; `@@ -80,6 +101,7 @@ export const useRoomForm = ({`; `@@ -89,13 +111,30 @@ export const useRoomForm = ({`; `@@ -142,9 +181,26 @@ export const useRoomForm = ({`; `@@ -168,6 +224,16 @@ export const useRoomForm = ({`; `@@ -221,11 +287,16 @@ export const useRoomForm = ({`; `@@ -239,7 +310,7 @@ export const useRoomForm = ({`; `@@ -257,8 +328,24 @@ export const useRoomForm = ({`; `@@ -268,6 +355,11 @@ export const useRoomForm = ({`; `@@ -283,8 +375,47 @@ export const useRoomForm = ({`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-form.ts:1–421`; SHA-256 `f18965fc0ed8c1e4ec202636cd73089e866a0caf226081eeb5c52a67cd0d184a`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-form.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-form.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-form.ts` as applicable.

#### C077. `apps/src/features/properties/hooks/use-room-locations.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 66 lines; introduced in the integration commit. Public symbols: `useRoomLocations`.
- **Implementation / responsibility now:** Replaces the initial broad location lookup with per-open debounced server search, paged options, selected-detail hydration and optional active-only filtering, delegating reads to useHierarchyLocationPages. Current size: 151 lines.
- **Current public surface:** `useRoomLocations` (L83).
- **Callable parameter/interface evidence:**

```typescript
useRoomLocations(propertyId: string, buildingId: string, options: {
    buildings?: boolean;
    floors?: boolean;
    floorId?: string;
    activeOnly?: boolean;
  } = {}) // apps/src/features/properties/hooks/use-room-locations.ts:83
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `@/lib/api-contracts` (L4, import); `@/lib/property-context` (L5, import); `@/lib/query-keys` (L6, import); `@/lib/session/session-provider` (L7, import); `../api/building-queries` (L9, import); `../api/floor-queries` (L10, import); `./use-hierarchy-location-pages` (L12, import).
- **Static import consumers:** `apps/src/features/properties/components/room-controls.tsx:13`; `apps/src/features/properties/components/room-filters.tsx:10`; `apps/src/features/properties/components/room-list-section.tsx:15`; `apps/src/features/properties/components/room-scope-navigation.tsx:10`; `apps/src/features/properties/hooks/use-room-form.ts:28`.
- **Hook calls / ownership evidence:** `React.useState` L20, `React.useState` L21, `React.useState` L22, `React.useRef` L23, `React.useRef` L24, `React.useEffect` L25, `useHierarchyLocationPages` L37, `useSession` L93, `usePropertyContext` L94, `useLocationOptions` L98, `useLocationOptions` L104, `useQuery` L110, `useQuery` L116.
- **Local state/ref declarations:** `[open, setOpen]` via `React.useState` L20, `[search, setSearch]` via `React.useState` L21, `[applied, setApplied]` via `React.useState` L22, `timer` via `React.useRef` L23, `composing` via `React.useRef` L24.
- **Committed diff evidence:** `@@ -0,0 +1,66 @@`.
- **Uncommitted diff evidence:** `@@ -1,66 +1,151 @@`.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-locations.ts:1–151`; SHA-256 `d2853c6cc3fff748b8ad2a53b5f1b7d241d8ced64fffd854387da0572e690bf4`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-locations.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-locations.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-locations.ts` as applicable.

#### C078. `apps/src/features/properties/hooks/use-room-position.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for clears saved positions when the old session cache is removed outside the workspace; isolates query clients and ignores delayed removal of an earlier revision; current execution not performed. Current size: 31 lines.
- **Dependencies:** `@tanstack/react-query` (L1, import); `./use-room-position` (L3, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L31; no Git preimage exists.
- **Found test declarations:** L5: clears saved positions when the old session cache is removed outside the workspace; L18: isolates query clients and ignores delayed removal of an earlier revision. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-position.test.ts:1–31`; SHA-256 `51a7fd8640b8e3c25b8e044315fbc2038e780d91872be45d477c736f694a653c`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-position.test.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-position.test.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-position.test.ts` as applicable.

#### C079. `apps/src/features/properties/hooks/use-room-position.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New per-QueryClient/actor-revision bounded position cache with table scroll and Room/Quick View focus restoration; local filter actions retain focus while POP and explicit restore still use saved positions. Current size: 145 lines.
- **Current public surface:** `roomPositionCache` (L13), `useRoomPosition` (L37).
- **Callable parameter/interface evidence:**

```typescript
roomPositionCache(client: QueryClient) // apps/src/features/properties/hooks/use-room-position.ts:13
```

```typescript
useRoomPosition(ready: boolean) // apps/src/features/properties/hooks/use-room-position.ts:37
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/lib/session/session-provider` (L5, import); `../lib/room-workspace-transitions` (L7, import).
- **Static import consumers:** `apps/src/features/properties/components/room-list-section.tsx:16`; `apps/src/features/properties/hooks/use-room-position.test.ts:3`.
- **Hook calls / ownership evidence:** `useSession` L38, `useQueryClient` L39, `useLocation` L41, `useNavigationType` L42, `React.useRef` L43, `React.useReducer` L46, `React.useRef` L50, `React.useRef` L52, `React.useLayoutEffect` L55, `React.useCallback` L61, `React.useLayoutEffect` L93, `React.useLayoutEffect` L94.
- **Local state/ref declarations:** `root` via `React.useRef` L43, `[restoreRequest, requestRestore]` via `React.useReducer` L46, `requestHandled` via `React.useRef` L50, `restored` via `React.useRef` L52.
- **Addition evidence:** untracked file, full current source L1–L145; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-position.ts:1–145`; SHA-256 `ec1f65927d91cf992b45032ccab69104a9ae2312679d0ab965acfe531b03c4f0`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-position.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-position.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-position.ts` as applicable.

#### C080. `apps/src/features/properties/hooks/use-room-preview.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New roomPreviewId parser/navigation wrapper with identity/provenance history markers. Close uses Back only for a known matching origin, otherwise removes preview via replace. Current size: 59 lines.
- **Current public surface:** `useRoomPreview` (L9).
- **Callable parameter/interface evidence:**

```typescript
useRoomPreview(previewParams: (id: string) => URLSearchParams) // apps/src/features/properties/hooks/use-room-preview.ts:9
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `@/lib/property-workspace-search` (L4, import); `@/lib/session/session-provider` (L5, import); `../lib/room-workspace-transitions` (L7, import).
- **Static import consumers:** `apps/src/features/properties/components/room-list-section.tsx:17`.
- **Hook calls / ownership evidence:** `useLocation` L12, `useNavigate` L13, `useSession` L14, `React.useRef` L17.
- **Local state/ref declarations:** `provenance` via `React.useRef` L17.
- **Addition evidence:** untracked file, full current source L1–L59; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-room-preview.ts:1–59`; SHA-256 `7a25ccf52a8d63272eaa68168420713a8715db67927cc3c9291569c9fd0ce312`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-room-preview.ts`, `git show HEAD:apps/src/features/properties/hooks/use-room-preview.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-room-preview.ts` as applicable.

#### C081. `apps/src/features/properties/hooks/use-structure-pages.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New independent infinite-query families with fixed 20-record anchors, explicit earlier/later pages, stable-ID merge, later-page error direction and 401/403/404 suppression of previously cached items. Current size: 133 lines.
- **Current public surface:** `structureWindow` (L21), `useStructureRooms` (L90), `useStructureBuildings` (L103), `useStructureFloors` (L118).
- **Callable parameter/interface evidence:**

```typescript
structureWindow(input: {
  page?: number;
  pageSize?: number;
}) // apps/src/features/properties/hooks/use-structure-pages.ts:21
```

```typescript
useStructureRooms(propertyId: string, input: RoomListInput) // apps/src/features/properties/hooks/use-structure-pages.ts:90
```

```typescript
useStructureBuildings(propertyId: string, input: HierarchyListInput, enabled: boolean) // apps/src/features/properties/hooks/use-structure-pages.ts:103
```

```typescript
useStructureFloors(propertyId: string, buildingId: string, input: HierarchyListInput, enabled: boolean) // apps/src/features/properties/hooks/use-structure-pages.ts:118
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `@/lib/api-contracts` (L3, import); `@/lib/property-context` (L4, import); `@/lib/query-keys` (L5, import); `@/lib/session/session-provider` (L6, import); `../api/building-queries` (L8, import); `../api/floor-queries` (L9, import); `../api/room-contracts` (L10, import); `../api/room-queries` (L11, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:17`; `apps/src/features/properties/components/structure-floor-selector.tsx:10`; `apps/src/features/properties/components/structure-room-section.tsx:8`.
- **Hook calls / ownership evidence:** `useQueryClient` L35, `useInfiniteQuery` L40, `useSession` L91, `usePropertyContext` L92, `useStructurePages` L95, `useSession` L108, `useStructurePages` L110, `useSession` L124, `useStructurePages` L126.
- **Addition evidence:** untracked file, full current source L1–L133; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-structure-pages.ts:1–133`; SHA-256 `c4ad143eb29ee70aa624f200c42fbf133d4063643e277129a9461b2c64d0378c`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-structure-pages.ts`, `git show HEAD:apps/src/features/properties/hooks/use-structure-pages.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-structure-pages.ts` as applicable.

#### C082. `apps/src/features/properties/hooks/use-structure-position.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New per-client/revision Structure scroll/focus cache, sorted workspace URL keys, bounded 20 entries and readiness-gated animation-frame restoration; selected entity data keys identify targets. Current size: 98 lines.
- **Current public surface:** `useStructurePosition` (L11).
- **Callable parameter/interface evidence:**

```typescript
useStructurePosition(ready: boolean) // apps/src/features/properties/hooks/use-structure-position.ts:11
```
- **Dependencies:** `@tanstack/react-query` (L1, import); `react` (L2, import); `react-router` (L3, import); `@/lib/session/session-provider` (L5, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:21`.
- **Hook calls / ownership evidence:** `useQueryClient` L12, `useSession` L13, `useLocation` L14, `React.useRef` L38, `React.useRef` L39, `React.useLayoutEffect` L40, `React.useCallback` L46, `React.useLayoutEffect` L68, `React.useLayoutEffect` L69.
- **Local state/ref declarations:** `root` via `React.useRef` L38, `restored` via `React.useRef` L39.
- **Addition evidence:** untracked file, full current source L1–L98; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-structure-position.ts:1–98`; SHA-256 `295706de752bcf2ec7e4ed9ae6093c9a795f4fa0655127935ef199eaff1286d7`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-structure-position.ts`, `git show HEAD:apps/src/features/properties/hooks/use-structure-position.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-structure-position.ts` as applicable.

#### C083. `apps/src/features/properties/hooks/use-structure-search.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New canonical Structure URL owner and branch projections; merges sibling asynchronous writes, persists open/selected state per Building and uses replace for automatic Floor defaults. Current size: 111 lines.
- **Current public surface:** `useStructureSearch` (L25).
- **Callable parameter/interface evidence:**

```typescript
useStructureSearch() // apps/src/features/properties/hooks/use-structure-search.ts:25
```
- **Dependencies:** `react` (L1, import); `react-router` (L2, import); `@/lib/property-workspace-search` (L8, import); `../lib/structure-search` (L15, import); `./use-hierarchy-filters` (L23, import).
- **Static import consumers:** `apps/src/features/properties/components/property-structure-workspace.tsx:22`.
- **Hook calls / ownership evidence:** `useSearchParams` L26, `React.useRef` L27, `React.useEffect` L41, `useHierarchyFilters` L46.
- **Local state/ref declarations:** `current` via `React.useRef` L27.
- **Addition evidence:** untracked file, full current source L1–L111; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/hooks/use-structure-search.ts:1–111`; SHA-256 `89f541447cc55dcc50bd5e6742caf5b783bae37c4fef659614ab75cc41f7068c`. Review full sides with `git show 59b0319:apps/src/features/properties/hooks/use-structure-search.ts`, `git show HEAD:apps/src/features/properties/hooks/use-structure-search.ts`, and `git diff HEAD -- apps/src/features/properties/hooks/use-structure-search.ts` as applicable.

#### C084. `apps/src/features/properties/lib/property-navigation.test.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 167 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 166 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for directory and creation are independent of remembered scope; canonicalize missing scope but reject explicit mismatches before requests; current execution not performed. Current size: 275 lines.
- **Dependencies:** `./property-navigation` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -148,7 +148,6 @@ test.each(selectedSurfaces)(`.
- **Uncommitted diff evidence:** `@@ -4,6 +4,8 @@ import {`; `@@ -83,6 +85,113 @@ test('nested identity comes only from the path; legacy query branch markers are`.
- **Found test declarations:** L12: directory and creation are independent of remembered scope; L20: canonicalize missing scope but reject explicit mismatches before requests; L36: retain list return filters and reject external or cross-scope returns; L50: nested returns preserve only the immediate parent list and its query state; L70: nested identity comes only from the path; legacy query branch markers are rejected; L89: workspace modes and Structure parameters stay on the property route; L113: configuration room links retain criteria but reject conflicting scope; L131: Floor details and forms can return to their containing inline Structure list only; L157: Floor return accepts its open secondary branch while rejecting closed or malformed branch state; L216: parses $target with named identity and canonical scope; L241: rejects contradictory scope on $target; L257: rejects unsupported or malformed nested identity: %s; L270: keeps unrelated routes outside Property interpretation: %s. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/property-navigation.test.ts:1–275`; SHA-256 `cce02f499687fc014e8f12a8e870da0df09a8f927845347a9b78bc3342b0309b`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/property-navigation.test.ts`, `git show HEAD:apps/src/features/properties/lib/property-navigation.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/property-navigation.test.ts` as applicable.

#### C085. `apps/src/features/properties/lib/property-navigation.ts`

- **Responsibility before baseline:** Property/Building/Floor route identity, return handling and detail links; no scoped Room routes/workspace handoffs.
- **Committed HEAD checkpoint:** 236 lines; already tracked at the integration checkpoint. Public symbols: `propertyRoot`, `propertyHref`, `PropertyRouteContext`, `propertyRouteContext`, `propertyReturnHref`, `roomsHref`, `legacyRoomListHref`, `roomHref`, `buildingHref`, `hierarchyParentReturnHref`, `floorHref`.
- **Implementation / responsibility now:** Adds scoped Room endpoints/legacy redirects and validated return helpers; local delta supports workspace namespaces, fixed-location handoffs, Structure links and return to an open secondary Building branch. URL intent is not authority. Current size: 365 lines.
- **Current public surface:** `propertyRoot` (L15), `propertyHref` (L16), `PropertyRouteContext` (L31), `propertyRouteContext` (L40), `propertyReturnHref` (L112), `roomsHref` (L185), `scopedRoomsHref` (L189), `structureHref` (L224), `workspaceRoomsHref` (L249), `legacyRoomListHref` (L269), `roomHref` (L303), `buildingHref` (L313), `hierarchyParentReturnHref` (L324), `floorHref` (L356).
- **Callable parameter/interface evidence:**

```typescript
propertyHref(id: string, returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:16
```

```typescript
propertyRouteContext(pathname: string, search: string) // apps/src/features/properties/lib/property-navigation.ts:40
```

```typescript
propertyReturnHref(search: string, fallback = propertyRoot, propertyId?: string) // apps/src/features/properties/lib/property-navigation.ts:112
```

```typescript
roomsHref(propertyId: string) // apps/src/features/properties/lib/property-navigation.ts:185
```

```typescript
scopedRoomsHref(scope: RoomListScope, search = '', returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:189
```

```typescript
structureHref(propertyId: string, buildingId: string, search = '', floorId?: string) // apps/src/features/properties/lib/property-navigation.ts:224
```

```typescript
workspaceRoomsHref(scope: RoomListScope, search: string, returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:249
```

```typescript
legacyRoomListHref(propertyId: string, search: string) // apps/src/features/properties/lib/property-navigation.ts:269
```

```typescript
roomHref(propertyId: string, roomId: string, returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:303
```

```typescript
buildingHref(propertyId: string, id: string, returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:313
```

```typescript
hierarchyParentReturnHref(search: string, parent: string, propertyId: string) // apps/src/features/properties/lib/property-navigation.ts:324
```

```typescript
floorHref(propertyId: string, buildingId: string, id: string, returnTo?: string) // apps/src/features/properties/lib/property-navigation.ts:356
```
- **Dependencies:** `@/lib/api-contracts` (L1, import); `@/lib/property-workspace-search` (L2, import); `./room-list-scope` (L9, import).
- **Static import consumers:** `apps/src/app/property-context-provider.tsx:11`; `apps/src/app/property-scope-navigation.ts:1`; `apps/src/app/property-switcher.tsx:14`; `apps/src/app/routes/app/properties.tsx:21`; `apps/src/features/properties/components/building-detail.tsx:14`; `apps/src/features/properties/components/building-form.tsx:15`; `apps/src/features/properties/components/compact-room-grid.tsx:8`; `apps/src/features/properties/components/floor-detail.tsx:15`; `apps/src/features/properties/components/floor-form.tsx:17`; `apps/src/features/properties/components/floor-list.tsx:14`; `apps/src/features/properties/components/property-detail.tsx:24`; `apps/src/features/properties/components/property-form.tsx:27`; `apps/src/features/properties/components/property-list.tsx:18`; `apps/src/features/properties/components/property-structure-workspace.tsx:23`; `apps/src/features/properties/components/room-detail-content.tsx:4`; `apps/src/features/properties/components/room-pages.tsx:14`; `apps/src/features/properties/components/room-preview-drawer.tsx:21`; `apps/src/features/properties/components/room-results.tsx:14`; `apps/src/features/properties/components/scope-workspace-links.tsx:5`; `apps/src/features/properties/hooks/use-building-form.ts:18`; `apps/src/features/properties/hooks/use-floor-form.ts:19`; `apps/src/features/properties/hooks/use-room-form.ts:20`; `apps/src/features/properties/lib/property-navigation.test.ts:1`; `apps/src/features/properties/lib/room-list-scope.test.ts:3`; `apps/src/features/properties/lib/room-navigation.test.ts:6`; `apps/src/features/properties/lib/room-workspace-transitions.test.ts:8`; `apps/src/features/properties/lib/structure-search.test.ts:7`.
- **Committed diff evidence:** `@@ -1,5 +1,7 @@`; `@@ -9,6 +11,8 @@ export const propertyHref = (id: string, returnTo?: string) => {`; `@@ -49,13 +53,22 @@ export const propertyRouteContext = (`; `@@ -67,6 +80,12 @@ export const propertyRouteContext = (`; `@@ -111,6 +130,18 @@ export const propertyReturnHref = (`; `@@ -123,6 +154,53 @@ export const propertyReturnHref = (`.
- **Uncommitted diff evidence:** `@@ -1,6 +1,16 @@`; `@@ -66,7 +76,11 @@ export const propertyRouteContext = (`; `@@ -136,11 +150,19 @@ export const propertyReturnHref = (`; `@@ -148,6 +170,12 @@ export const propertyReturnHref = (`; `@@ -157,6 +185,86 @@ export const propertyReturnHref = (`; `@@ -170,6 +278,7 @@ export const legacyRoomListHref = (`; `@@ -218,6 +327,26 @@ export const hierarchyParentReturnHref = (`.
- **Snapshot evidence:** `apps/src/features/properties/lib/property-navigation.ts:1–365`; SHA-256 `78f8cc6cc3d69514f237ef3f3e414b655449e4c9a79e1a32f7317af36d2b39e5`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/property-navigation.ts`, `git show HEAD:apps/src/features/properties/lib/property-navigation.ts`, and `git diff HEAD -- apps/src/features/properties/lib/property-navigation.ts` as applicable.

#### C086. `apps/src/features/properties/lib/room-list-scope.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 86 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for Room filtering is independent from hierarchy filtering; route scope cannot be broadened by optional filters; current execution not performed. Current size: 86 lines.
- **Dependencies:** `vitest` (L1, import); `./property-navigation` (L3, import); `./room-list-scope` (L4, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,86 @@`.
- **Found test declarations:** L9: Room filtering is independent from hierarchy filtering; L26: route scope cannot be broadened by optional filters; L51: duplicate and malformed criteria stay invalid; contradictory availability remains an AND query; L71: legacy lists translate to Property tabs while preserving safe return destinations. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/room-list-scope.test.ts:1–86`; SHA-256 `97b7a7f66e849c8d59c290eeb15bab638973e80e4c3483fc9aa02436d0218504`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-list-scope.test.ts`, `git show HEAD:apps/src/features/properties/lib/room-list-scope.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-list-scope.test.ts` as applicable.

#### C087. `apps/src/features/properties/lib/room-list-scope.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 48 lines; introduced in the integration commit. Public symbols: `RoomListScope`, `roomFilterKeys`, `RoomFilterKey`, `parseRoomListFilters`.
- **Implementation / responsibility now:** Introduces fixed Property/Building/Floor Room scopes and namespaced parsing; adds independent scope/filter and rejects independent/location contradictions through the shared schema. Current size: 56 lines.
- **Current public surface:** `RoomListScope` (L3), `roomFilterKeys` (L9), `RoomFilterKey` (L20), `parseRoomListFilters` (L22).
- **Callable parameter/interface evidence:**

```typescript
parseRoomListFilters(search: string, scope: RoomListScope) // apps/src/features/properties/lib/room-list-scope.ts:22
```
- **Dependencies:** `../api/room-contracts` (L1, import).
- **Static import consumers:** `apps/src/features/properties/components/room-filters.tsx:11`; `apps/src/features/properties/components/room-list-section.tsx:18`; `apps/src/features/properties/components/scope-workspace-links.tsx:10`; `apps/src/features/properties/components/structure-room-section.tsx:9`; `apps/src/features/properties/hooks/use-room-filters.ts:4`; `apps/src/features/properties/lib/property-navigation.ts:9`; `apps/src/features/properties/lib/room-list-scope.test.ts:4`; `apps/src/features/properties/lib/room-workspace-transitions.ts:1`; `apps/src/features/properties/lib/structure-search.test.ts:12`.
- **Committed diff evidence:** `@@ -0,0 +1,48 @@`.
- **Uncommitted diff evidence:** `@@ -2,6 +2,7 @@ import { roomListInputSchema } from '../api/room-contracts';`; `@@ -12,6 +13,7 @@ export const roomFilterKeys = {`; `@@ -30,7 +32,13 @@ export const parseRoomListFilters = (search: string, scope: RoomListScope) => {`.
- **Snapshot evidence:** `apps/src/features/properties/lib/room-list-scope.ts:1–56`; SHA-256 `d7af51dada87a87363654afe52f545f888a0732a1f13d3f34fe0a9a36440b5f0`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-list-scope.ts`, `git show HEAD:apps/src/features/properties/lib/room-list-scope.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-list-scope.ts` as applicable.

#### C088. `apps/src/features/properties/lib/room-navigation.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 50 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Test evidence for Room routes preserve Property scope and filters while rejecting conflicting scope; Audit returns only to the scoped Room detail; current execution not performed. Current size: 50 lines.
- **Dependencies:** `vitest` (L1, import); `@/app/property-scope-navigation` (L3, import); `@/config/audit-navigation` (L4, import); `./property-navigation` (L6, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,50 @@`.
- **Found test declarations:** L14: Room routes preserve Property scope and filters while rejecting conflicting scope; L43: Audit returns only to the scoped Room detail. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/room-navigation.test.ts:1–50`; SHA-256 `f2d80ebf22b85df8a5001cb7a8d500ff949d78761be209d7561ac594049a082f`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-navigation.test.ts`, `git show HEAD:apps/src/features/properties/lib/room-navigation.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-navigation.test.ts` as applicable.

#### C089. `apps/src/features/properties/lib/room-validation.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for backend pair validation maps to an actionable Floor error; backend independent filter conflict keeps its filter identity; current execution not performed. Current size: 33 lines.
- **Dependencies:** `./room-validation` (L1, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L33; no Git preimage exists.
- **Found test declarations:** L3: backend pair validation maps to an actionable Floor error; L11: backend independent filter conflict keeps its filter identity; L23: empty-ID errors keep their corresponding field instead of becoming pair errors. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/room-validation.test.ts:1–33`; SHA-256 `d67f06ff94f8874d237e3cc9928635830e6bab55733b368f44152f530497980b`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-validation.test.ts`, `git show HEAD:apps/src/features/properties/lib/room-validation.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-validation.test.ts` as applicable.

#### C090. `apps/src/features/properties/lib/room-validation.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 50 lines; introduced in the integration commit. Public symbols: `roomFieldName`, `roomFieldError`, `roomFieldErrors`.
- **Implementation / responsibility now:** Introduces localized server/client Room field errors; local delta maps BuildingId/FloorId and paired-location errors to form fields. Current size: 59 lines.
- **Current public surface:** `roomFieldName` (L16), `roomFieldError` (L30), `roomFieldErrors` (L46).
- **Callable parameter/interface evidence:**

```typescript
roomFieldName(field: string) // apps/src/features/properties/lib/room-validation.ts:16
```

```typescript
roomFieldError(field: string, message: string) // apps/src/features/properties/lib/room-validation.ts:30
```

```typescript
roomFieldErrors(errors: Record<string, string[]>, code?: string) // apps/src/features/properties/lib/room-validation.ts:46
```
- **Dependencies:** `@/lib/form-feedback` (L1, import).
- **Static import consumers:** `apps/src/features/properties/hooks/use-property-command.ts:18`; `apps/src/features/properties/lib/room-validation.test.ts:1`.
- **Committed diff evidence:** `@@ -0,0 +1,50 @@`.
- **Uncommitted diff evidence:** `@@ -8,6 +8,7 @@ const names: Record<string, string> = {`; `@@ -21,11 +22,19 @@ export const roomFieldName = (field: string) => {`.
- **Snapshot evidence:** `apps/src/features/properties/lib/room-validation.ts:1–59`; SHA-256 `a4f617d52ef1ce29a2f03f478999bb2fe8bcd53087a6f44e1688d83a04ca0003`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-validation.ts`, `git show HEAD:apps/src/features/properties/lib/room-validation.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-validation.ts` as applicable.

#### C091. `apps/src/features/properties/lib/room-workspace-transitions.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for retains a validated preview on an Audit round trip without allowing return chains; preserves pagination for unchanged drafts and excludes preview from list identity; current execution not performed. Current size: 63 lines.
- **Dependencies:** `@/config/audit-entry` (L1, import); `@/config/audit-navigation` (L2, import); `@/lib/property-workspace-search` (L3, import); `./property-navigation` (L8, import); `./room-workspace-transitions` (L12, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L63; no Git preimage exists.
- **Found test declarations:** L20: retains a validated preview on an Audit round trip without allowing return chains; L33: preserves pagination for unchanged drafts and excludes preview from list identity; L44: allows validated previews only on the property Rooms workspace and safe returns. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/room-workspace-transitions.test.ts:1–63`; SHA-256 `90c826da89b29c85c91fd6bbe61255b19547705de2a45945bda66b5c5754af33`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-workspace-transitions.test.ts`, `git show HEAD:apps/src/features/properties/lib/room-workspace-transitions.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-workspace-transitions.test.ts` as applicable.

#### C092. `apps/src/features/properties/lib/room-workspace-transitions.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New pure pending-text-to-URL commit and preview-free sorted background-search helpers shared by filters, preview and restoration. Current size: 27 lines.
- **Current public surface:** `RoomTextDraft` (L3), `applyRoomDraft` (L6), `roomBackgroundSearch` (L22).
- **Callable parameter/interface evidence:**

```typescript
applyRoomDraft(params: URLSearchParams, draft: RoomTextDraft) // apps/src/features/properties/lib/room-workspace-transitions.ts:6
```

```typescript
roomBackgroundSearch(search: string) // apps/src/features/properties/lib/room-workspace-transitions.ts:22
```
- **Dependencies:** `./room-list-scope` (L1, import).
- **Static import consumers:** `apps/src/features/properties/hooks/use-room-filters.ts:10`; `apps/src/features/properties/hooks/use-room-position.ts:7`; `apps/src/features/properties/hooks/use-room-preview.ts:7`; `apps/src/features/properties/lib/room-workspace-transitions.test.ts:12`.
- **Addition evidence:** untracked file, full current source L1–L27; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/lib/room-workspace-transitions.ts:1–27`; SHA-256 `7a0e06d50457db786b6d80373c0dc6080eef6f309d8d30332023fdd927ce6a02`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/room-workspace-transitions.ts`, `git show HEAD:apps/src/features/properties/lib/room-workspace-transitions.ts`, and `git diff HEAD -- apps/src/features/properties/lib/room-workspace-transitions.ts` as applicable.

#### C093. `apps/src/features/properties/lib/structure-search.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for multiple branches retain independent selections, filters and legacy return URLs; branch URL validation rejects malformed state: %s; current execution not performed. Current size: 206 lines.
- **Dependencies:** `@/lib/property-workspace-search` (L1, import); `./property-navigation` (L7, import); `./room-list-scope` (L12, import); `./structure-search` (L13, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L206; no Git preimage exists.
- **Found test declarations:** L26: multiple branches retain independent selections, filters and legacy return URLs; L70: branch URL validation rejects malformed state: %s; L86: old Structure aliases canonicalize without touching Room criteria or pagination; L106: invalid Structure state is never silently repaired: %s; L119: Building and Floor selections clear only dependent state; L139: independent Room URL input is strict and cannot broaden fixed hierarchy scope; L164: Structure return/Audit validation supports all new state and rejects contradictions; L180: explicit explorer handoffs replace valid location filters but preserve other criteria. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/features/properties/lib/structure-search.test.ts:1–206`; SHA-256 `e713b7f655bfe70029b033f6ebdffad292e13fdc293e2240edde67354ef10448`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/structure-search.test.ts`, `git show HEAD:apps/src/features/properties/lib/structure-search.test.ts`, and `git diff HEAD -- apps/src/features/properties/lib/structure-search.test.ts` as applicable.

#### C094. `apps/src/features/properties/lib/structure-search.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New pure Structure branch read/project/update helpers; legacy active keys override that branch, while structureBranches retains siblings. Dependent selection changes clear only owned pagination/preview state. Current size: 133 lines.
- **Current public surface:** `structureBranches` (L19), `structureBranchParams` (L42), `updateStructureBranch` (L60), `writeStructureBranchParams` (L99), `selectStructureBuilding` (L114), `selectStructureFloor` (L127).
- **Callable parameter/interface evidence:**

```typescript
structureBranches(source: URLSearchParams) // apps/src/features/properties/lib/structure-search.ts:19
```

```typescript
structureBranchParams(source: URLSearchParams, buildingId: string) // apps/src/features/properties/lib/structure-search.ts:42
```

```typescript
updateStructureBranch(source: URLSearchParams, buildingId: string, update: (branch: StructureBranch) => StructureBranch, focus = true) // apps/src/features/properties/lib/structure-search.ts:60
```

```typescript
writeStructureBranchParams(source: URLSearchParams, buildingId: string, params: URLSearchParams) // apps/src/features/properties/lib/structure-search.ts:99
```

```typescript
selectStructureBuilding(source: URLSearchParams, id: string) // apps/src/features/properties/lib/structure-search.ts:114
```

```typescript
selectStructureFloor(source: URLSearchParams, id: string) // apps/src/features/properties/lib/structure-search.ts:127
```
- **Dependencies:** `@/lib/property-workspace-search` (L1, import).
- **Static import consumers:** `apps/src/features/properties/hooks/use-structure-search.ts:15`; `apps/src/features/properties/lib/structure-search.test.ts:13`.
- **Addition evidence:** untracked file, full current source L1–L133; no Git preimage exists.
- **Snapshot evidence:** `apps/src/features/properties/lib/structure-search.ts:1–133`; SHA-256 `5b2dbb5344217d4564cd50bf96939bbdf59d4523fc3dc2fd8903dfc15558167d`. Review full sides with `git show 59b0319:apps/src/features/properties/lib/structure-search.ts`, `git show HEAD:apps/src/features/properties/lib/structure-search.ts`, and `git diff HEAD -- apps/src/features/properties/lib/structure-search.ts` as applicable.

#### C095. `apps/src/lib/api-client.test.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 120 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 172 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for lossless responses preserve numeric tokens and normalize error responses; lossless requests retain exact rent and retry with the same parser after authentication recovery; current execution not performed. Current size: 172 lines.
- **Dependencies:** `msw` (L1, import); `vitest` (L2, import); `@/testing/mocks/server` (L4, import); `./api-client` (L6, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -5,6 +5,58 @@ import { server } from '@/testing/mocks/server';`.
- **Found test declarations:** L8: lossless responses preserve numeric tokens and normalize error responses; L33: lossless requests retain exact rent and retry with the same parser after authentication recovery; L60: preserves rate-limit timing without retrying a command or refreshing the session; L83: refreshes once and retries a protected request after a 401 response; L115: notifies the session once when refresh cannot recover a 401 response; L140: does not refresh a second time when the retried request is still unauthorized; L160: does not attempt token recovery for %s. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/lib/api-client.test.ts:1–172`; SHA-256 `7bbea8d30d6d8c59378905f99c21c0afc250523f260aa85703a2037e4e426d08`. Review full sides with `git show 59b0319:apps/src/lib/api-client.test.ts`, `git show HEAD:apps/src/lib/api-client.test.ts`, and `git diff HEAD -- apps/src/lib/api-client.test.ts` as applicable.

#### C096. `apps/src/lib/api-client.ts`

- **Responsibility before baseline:** Shared Axios/session-aware HTTP methods, response/error interception and request options; no lossless option or number-token preservation.
- **Committed HEAD checkpoint:** 117 lines; already tracked at the integration checkpoint. Public symbols: `SessionAccessPort`, `QueryParameters`, `RequestOptions`, `createHttpClient`, `configureSessionAccess`, `api`.
- **Implementation / responsibility now:** Adds opt-in lossless RequestOptions and response transform preserving all JSON number tokens as strings; default requests retain Axios behavior. Room adapters opt in, while ordinary API consumers retain the same exported methods. Current size: 117 lines.
- **Current public surface:** `SessionAccessPort` (L12), `QueryParameters` (L18), `RequestOptions` (L22), `createHttpClient` (L46), `configureSessionAccess` (L111), `api` (L117).
- **Callable parameter/interface evidence:**

```typescript
createHttpClient(session: SessionAccessPort = {}) // apps/src/lib/api-client.ts:46
```

```typescript
configureSessionAccess(access: SessionAccessPort) // apps/src/lib/api-client.ts:111
```
- **Dependencies:** `axios` (L1, import); `lossless-json` (L5, import); `nanoid` (L6, import); `@/config/env` (L8, import); `@/lib/api-error` (L9, import); `@/lib/api-routes` (L10, import).
- **Static import consumers:** `apps/src/features/access/api/access.ts:1`; `apps/src/features/audit/api/audit.ts:1`; `apps/src/features/properties/api/building-queries.ts:1`; `apps/src/features/properties/api/floor-queries.ts:1`; `apps/src/features/properties/api/properties.ts:1`; `apps/src/features/properties/api/room-queries.test.ts:4`; `apps/src/features/properties/api/room-queries.ts:1`; `apps/src/features/users/api/users.ts:5`; `apps/src/lib/api-client.test.ts:6`; `apps/src/lib/api-contracts.test.ts:17`; `apps/src/lib/session/http-session-port.ts:1`; `apps/src/lib/session/session-provider.tsx:4`.
- **Committed diff evidence:** `@@ -2,6 +2,7 @@ import Axios, {`; `@@ -20,6 +21,26 @@ export type QueryParameters = Record<`; `@@ -76,11 +97,11 @@ export const createHttpClient = (session: SessionAccessPort = {}) => {`.
- **Snapshot evidence:** `apps/src/lib/api-client.ts:1–117`; SHA-256 `ce51677a5c039888bdf7dde153efa9a98e83ee59a3daa1bea231d67eb3bb584c`. Review full sides with `git show 59b0319:apps/src/lib/api-client.ts`, `git show HEAD:apps/src/lib/api-client.ts`, and `git diff HEAD -- apps/src/lib/api-client.ts` as applicable.

#### C097. `apps/src/lib/api-routes.ts`

- **Responsibility before baseline:** Shared endpoint builders for existing Property/Building/Floor, Access and other resources, without the Room family.
- **Committed HEAD checkpoint:** 85 lines; already tracked at the integration checkpoint. Public symbols: `apiRoutes`, `sessionRequestsWithoutRefresh`.
- **Implementation / responsibility now:** Adds property-scoped Room collection/detail/lifecycle endpoint builders to the shared route catalog. Current size: 85 lines.
- **Current public surface:** `apiRoutes` (L10), `sessionRequestsWithoutRefresh` (L81).
- **Static import consumers:** `apps/src/app/__tests__/audit-workflows.test.tsx:4`; `apps/src/app/__tests__/building-workflows.test.tsx:8`; `apps/src/app/__tests__/floor-workflows.test.tsx:9`; `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:10`; `apps/src/app/__tests__/property-context.test.tsx:6`; `apps/src/app/__tests__/property-workflows.test.tsx:8`; `apps/src/app/__tests__/room-quick-operations.test.tsx:7`; `apps/src/app/__tests__/room-workflows.test.tsx:6`; `apps/src/app/__tests__/room-workspace.test.tsx:7`; `apps/src/features/access/api/access.ts:3`; `apps/src/features/audit/api/audit.test.ts:3`; `apps/src/features/audit/api/audit.ts:3`; `apps/src/features/properties/api/building-queries.ts:2`; `apps/src/features/properties/api/floor-queries.ts:2`; `apps/src/features/properties/api/properties.ts:3`; `apps/src/features/properties/api/room-queries.ts:2`; `apps/src/features/users/api/users.ts:7`; `apps/src/lib/administration-contract.test.ts:25`; `apps/src/lib/api-client.ts:10`; `apps/src/lib/session/http-session-port.ts:7`; `apps/src/testing/mocks/access-handlers.ts:11`; `apps/src/testing/mocks/audit-handlers.ts:4`; `apps/src/testing/mocks/handlers.ts:3`; `apps/src/testing/mocks/property-handlers.ts:13`; `apps/src/testing/mocks/room-handlers.test.ts:2`; `apps/src/testing/mocks/room-handlers.ts:11`; `apps/src/testing/mocks/user-handlers.ts:11`.
- **Committed diff evidence:** `@@ -62,6 +62,15 @@ export const apiRoutes = {`.
- **Snapshot evidence:** `apps/src/lib/api-routes.ts:1–85`; SHA-256 `5a5fa0d926383dde076914e3c15dd7fb327d45389fc1109e5555d54d1b26b684`. Review full sides with `git show 59b0319:apps/src/lib/api-routes.ts`, `git show HEAD:apps/src/lib/api-routes.ts`, and `git diff HEAD -- apps/src/lib/api-routes.ts` as applicable.

#### C098. `apps/src/lib/property-workspace-search.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New shared URL vocabulary, alias canonicalization, strict preview/workspace validation and branch JSON schema with a 64,000-character bound; consumed by Property navigation and Audit origins. Current size: 212 lines.
- **Current public surface:** `hierarchyFilterKeys` (L5), `floorFilterKeys` (L11), `structureBuildingFilterKeys` (L17), `structureAliases` (L23), `structureFilterKeys` (L33), `workspaceSearchKeys` (L45), `StructureBranch` (L92), `canonicalStructureSearch` (L138), `parseStructureSearch` (L153), `parseRoomPreview` (L192), `validWorkspaceSearch` (L204).
- **Callable parameter/interface evidence:**

```typescript
canonicalStructureSearch(source: URLSearchParams) // apps/src/lib/property-workspace-search.ts:138
```

```typescript
parseStructureSearch(source: URLSearchParams) // apps/src/lib/property-workspace-search.ts:153
```

```typescript
parseRoomPreview(params: URLSearchParams) // apps/src/lib/property-workspace-search.ts:192
```

```typescript
validWorkspaceSearch(params: URLSearchParams) // apps/src/lib/property-workspace-search.ts:204
```
- **Dependencies:** `zod` (L1, import); `./api-contracts` (L3, import).
- **Static import consumers:** `apps/src/config/audit-entry.ts:1`; `apps/src/config/audit-navigation.ts:8`; `apps/src/features/properties/components/hierarchy-filters.test.tsx:4`; `apps/src/features/properties/components/property-detail.tsx:18`; `apps/src/features/properties/components/property-structure-workspace.tsx:9`; `apps/src/features/properties/hooks/use-hierarchy-filters.ts:8`; `apps/src/features/properties/hooks/use-room-preview.ts:4`; `apps/src/features/properties/hooks/use-structure-search.ts:8`; `apps/src/features/properties/lib/property-navigation.ts:2`; `apps/src/features/properties/lib/room-workspace-transitions.test.ts:3`; `apps/src/features/properties/lib/structure-search.test.ts:1`; `apps/src/features/properties/lib/structure-search.ts:1`.
- **Addition evidence:** untracked file, full current source L1–L212; no Git preimage exists.
- **Snapshot evidence:** `apps/src/lib/property-workspace-search.ts:1–212`; SHA-256 `d7a65411a0adca0eda84cc5d330ebdfcc03b6401df93fb1a2afcaf433cd4518c`. Review full sides with `git show 59b0319:apps/src/lib/property-workspace-search.ts`, `git show HEAD:apps/src/lib/property-workspace-search.ts`, and `git diff HEAD -- apps/src/lib/property-workspace-search.ts` as applicable.

#### C099. `apps/src/lib/query-keys.test.ts`

- **Responsibility before baseline:** Existing F — Supporting surface; 311 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 311 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Test evidence for Room false/omitted independent filters share a key without mutating input; independent Room pages remain decoded, scoped, and refreshable across actor revisions; current execution not performed. Current size: 521 lines.
- **Dependencies:** `@tanstack/react-query` (L1, import); `vitest` (L2, import); `./api-contracts` (L4, import); `./query-keys` (L5, import); `./room-query-filters` (L21, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Uncommitted diff evidence:** `@@ -1,3 +1,4 @@`; `@@ -17,7 +18,126 @@ import {`; `@@ -309,3 +429,93 @@ test('Property cancellation and member-removal skip checks use named resource id`.
- **Found test declarations:** L24: Room false/omitted independent filters share a key without mutating input; L38: independent Room pages remain decoded, scoped, and refreshable across actor revisions; L72: Property cancellation aborts independent queries and hierarchy refresh invalidates their cache; L112: paged location caches remain scoped and participate in hierarchy refresh; L144: factories preserve released tuple ordering without caching command inputs; L178: ordinary refresh policies match revision and parents while authority refresh excludes other actors; L292: $name retains its exact tuple and matches only its actor/revision; L310: resource matching safely rejects malformed/unrelated key %#; L338: authority refresh includes old and unknown resources but rejects other actor identities; L361: profile refresh includes account lists and target user access across scopes, never member/roles/hierarchy; L377: hierarchy refresh preserves its Property/Building dependency sets and Header options; L413: Property cancellation and member-removal skip checks use named resource identities; L433: Structure infinite families isolate cache shapes and participate in actual cancellation and refresh. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/lib/query-keys.test.ts:1–521`; SHA-256 `7e50a545b1d874f385035c4ddcbe1b9209a48493baa9512306e27b2fac70a413`. Review full sides with `git show 59b0319:apps/src/lib/query-keys.test.ts`, `git show HEAD:apps/src/lib/query-keys.test.ts`, and `git diff HEAD -- apps/src/lib/query-keys.test.ts` as applicable.

#### C100. `apps/src/lib/query-keys.ts`

- **Responsibility before baseline:** Actor/revision-scoped existing feature query factories, key validation, resource classification and refresh policies; no Room or Structure Room families.
- **Committed HEAD checkpoint:** 405 lines; already tracked at the integration checkpoint. Public symbols: `QueryActor`, `ActorQueryKey`, `RoomQueryFilters`, `actorQueryKey`, `hierarchyKeys`, `usersKeys`, `accessKeys`, `HierarchyQueryKey`, `auditKeys`, `AuditQueryKey`, `UsersQueryKey`, `AccessQueryKey`, `AppQueryKey`, `actorQueryIdentity`, `isAppQueryKey`, `queryResource`, `actorRefreshPolicy`, `actorRevisionPolicy`, `propertyQueryPolicy`, `accessMemberQuery`, `profileRefreshPolicy`, `hierarchyRefreshPolicy`.
- **Implementation / responsibility now:** Adds Room resources in the committed layer; local delta normalizes independent false/omitted keys, adds separate Structure families and paged location shapes, recognizes them in key validation and maps them into existing resource refresh policies. Current size: 447 lines.
- **Current public surface:** `RoomQueryFilters` (L13), `QueryActor` (L15), `ActorQueryKey` (L16), `actorQueryKey` (L21), `hierarchyKeys` (L31), `usersKeys` (L99), `accessKeys` (L107), `HierarchyQueryKey` (L124), `auditKeys` (L127), `AuditQueryKey` (L154), `UsersQueryKey` (L157), `AccessQueryKey` (L160), `AppQueryKey` (L163), `actorQueryIdentity` (L170), `isAppQueryKey` (L241), `queryResource` (L324), `actorRefreshPolicy` (L381), `actorRevisionPolicy` (L383), `propertyQueryPolicy` (L387), `accessMemberQuery` (L395), `profileRefreshPolicy` (L406), `hierarchyRefreshPolicy` (L418).
- **Callable parameter/interface evidence:**

```typescript
actorQueryKey(actor: QueryActor, ...parts: Parts) // apps/src/lib/query-keys.ts:21
```

```typescript
actorQueryIdentity({ queryKey }: KeyedQuery) // apps/src/lib/query-keys.ts:170
```

```typescript
isAppQueryKey(key: readonly unknown[]) // apps/src/lib/query-keys.ts:241
```

```typescript
queryResource({ queryKey: key }: KeyedQuery) // apps/src/lib/query-keys.ts:324
```

```typescript
actorRefreshPolicy(actor: QueryActor) // apps/src/lib/query-keys.ts:381
```

```typescript
actorRevisionPolicy(actor: QueryActor) // apps/src/lib/query-keys.ts:383
```

```typescript
propertyQueryPolicy(actor: QueryActor, propertyId: string) // apps/src/lib/query-keys.ts:387
```

```typescript
accessMemberQuery(queryKey: readonly unknown[], userId: string) // apps/src/lib/query-keys.ts:395
```

```typescript
profileRefreshPolicy(actor: QueryActor, userId: string) // apps/src/lib/query-keys.ts:406
```

```typescript
hierarchyRefreshPolicy(actor: QueryActor, scope?: { propertyId: string; buildingId?: string }) // apps/src/lib/query-keys.ts:418
```
- **Dependencies:** `./api-contracts` (L1, import); `./audit-search` (L2, import); `./room-query-filters` (L8, import); `./room-query-filters` (L13, reexport).
- **Static import consumers:** `apps/src/app/__tests__/access-integration.test.tsx:13`; `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:15`; `apps/src/app/property-context-provider.tsx:20`; `apps/src/app/property-switcher.tsx:16`; `apps/src/app/routes/app/administration-route.tsx:18`; `apps/src/app/users/user-workspace.tsx:24`; `apps/src/features/access/components/access-workspace.tsx:6`; `apps/src/features/access/components/assignment-editor.tsx:16`; `apps/src/features/access/components/member-editor.tsx:26`; `apps/src/features/access/components/property-picker.tsx:12`; `apps/src/features/access/hooks/use-access-scope.ts:3`; `apps/src/features/access/hooks/use-capabilities.ts:3`; `apps/src/features/access/hooks/use-mutation-feedback.ts:4`; `apps/src/features/access/hooks/use-user-access-editor.ts:14`; `apps/src/features/audit/components/audit-actor-picker.tsx:19`; `apps/src/features/audit/components/audit-event-detail.tsx:12`; `apps/src/features/audit/hooks/use-audit-history.ts:10`; `apps/src/features/properties/api/properties.test.ts:5`; `apps/src/features/properties/api/room-queries.test.ts:5`; `apps/src/features/properties/components/building-detail.tsx:10`; `apps/src/features/properties/components/floor-detail.tsx:10`; `apps/src/features/properties/components/floor-list.tsx:8`; `apps/src/features/properties/components/property-detail.tsx:19`; `apps/src/features/properties/components/property-list.tsx:12`; `apps/src/features/properties/components/property-structure-workspace.tsx:10`; `apps/src/features/properties/components/room-list-section.tsx:10`; `apps/src/features/properties/components/room-pages.tsx:9`; `apps/src/features/properties/components/room-preview-drawer.tsx:16`; `apps/src/features/properties/hooks/use-building-form.ts:6`; `apps/src/features/properties/hooks/use-floor-form.ts:6`; `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:3`; `apps/src/features/properties/hooks/use-property-command.ts:9`; `apps/src/features/properties/hooks/use-room-editor-entry.ts:5`; `apps/src/features/properties/hooks/use-room-form.ts:6`; `apps/src/features/properties/hooks/use-room-locations.ts:6`; `apps/src/features/properties/hooks/use-structure-pages.ts:5`; `apps/src/features/users/components/account-panel.tsx:10`; `apps/src/features/users/components/user-create.tsx:11`; `apps/src/features/users/components/user-list.tsx:20`; `apps/src/features/users/hooks/use-user-create-command.ts:12`; `apps/src/lib/audit-query-keys.test.ts:3`; `apps/src/lib/query-keys.test.ts:5`; `apps/src/lib/react-query.ts:16`; `apps/src/lib/session/session-cache-boundary.test.tsx:4`; `apps/src/lib/session/session-cache-boundary.tsx:4`.
- **Committed diff evidence:** `@@ -11,6 +11,16 @@ export type ActorQueryKey<`; `@@ -23,6 +33,18 @@ export const actorQueryKey = <const Parts extends readonly unknown[]>(`; `@@ -151,6 +173,45 @@ const isListInput = (value: unknown, hierarchy = false): boolean => {`; `@@ -195,6 +256,12 @@ export const isAppQueryKey = (key: readonly unknown[]): key is AppQueryKey => {`; `@@ -239,6 +306,9 @@ export const queryResource = ({ queryKey: key }: KeyedQuery) => {`; `@@ -318,6 +388,9 @@ export const hierarchyRefreshPolicy =`.
- **Uncommitted diff evidence:** `@@ -5,22 +5,18 @@ import {`; `@@ -33,18 +29,45 @@ export const actorQueryKey = <const Parts extends readonly unknown[]>(`; `@@ -190,13 +213,15 @@ const isRoomFilters = (value: unknown): boolean => {`; `@@ -254,16 +279,23 @@ export const isAppQueryKey = (key: readonly unknown[]): key is AppQueryKey => {`; `@@ -292,6 +324,16 @@ export const isAppQueryKey = (key: readonly unknown[]): key is AppQueryKey => {`.
- **Snapshot evidence:** `apps/src/lib/query-keys.ts:1–447`; SHA-256 `13de1cb2edc68ace0337986776576e66959bd7be2fcf99d1903d0d689db8c2ff`. Review full sides with `git show 59b0319:apps/src/lib/query-keys.ts`, `git show HEAD:apps/src/lib/query-keys.ts`, and `git diff HEAD -- apps/src/lib/query-keys.ts` as applicable.

#### C101. `apps/src/lib/room-query-filters.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** New low-level Room query type and false/omitted independent-only normalization shared by schemas and key factories to align wire/cache identity. Current size: 24 lines.
- **Current public surface:** `RoomQueryFilters` (L1), `normalizeRoomQueryFilters` (L14).
- **Callable parameter/interface evidence:**

```typescript
normalizeRoomQueryFilters(input: Readonly<RoomQueryFilters>) // apps/src/lib/room-query-filters.ts:14
```
- **Static import consumers:** `apps/src/features/properties/api/room-contracts.ts:10`; `apps/src/lib/query-keys.test.ts:21`; `apps/src/lib/query-keys.ts:8`.
- **Addition evidence:** untracked file, full current source L1–L24; no Git preimage exists.
- **Snapshot evidence:** `apps/src/lib/room-query-filters.ts:1–24`; SHA-256 `73c645fa2e3666f461496d1662b90c59dd7fd253f75dbdeb4532dc82ab8efbd2`. Review full sides with `git show 59b0319:apps/src/lib/room-query-filters.ts`, `git show HEAD:apps/src/lib/room-query-filters.ts`, and `git diff HEAD -- apps/src/lib/room-query-filters.ts` as applicable.

#### C102. `apps/src/testing/mocks/access-fixtures.ts`

- **Responsibility before baseline:** Shared synthetic account/access/Property/Building/Floor datasets and reset, without Room fixture storage.
- **Committed HEAD checkpoint:** 248 lines; already tracked at the integration checkpoint. Public symbols: `fixtureIds`, `operationalKeys`, `resetAccessFixtures`, `fixtureActor`, `readMockAccount`, `hasReadableMockAccess`, `mockPropertyAccess`.
- **Implementation / responsibility now:** Adds Room fixture storage/reset to shared mock datasets; does not modify production authorization. Current size: 248 lines.
- **Current public surface:** `fixtureIds` (L16), `operationalKeys` (L25), `mockProperties` (L28), `mockBuildings` (L29), `mockFloors` (L30), `mockRooms` (L31), `mockRoles` (L32), `mockAccess` (L33), `mockAccounts` (L39), `resetAccessFixtures` (L40), `fixtureActor` (L167), `readMockAccount` (L181), `hasReadableMockAccess` (L194), `mockPropertyAccess` (L204).
- **Callable parameter/interface evidence:**

```typescript
resetAccessFixtures() // apps/src/testing/mocks/access-fixtures.ts:40
```

```typescript
fixtureActor(name: FixtureRole) // apps/src/testing/mocks/access-fixtures.ts:167
```

```typescript
readMockAccount(id: string) // apps/src/testing/mocks/access-fixtures.ts:181
```

```typescript
hasReadableMockAccess(id: string) // apps/src/testing/mocks/access-fixtures.ts:194
```

```typescript
mockPropertyAccess(userId: string, propertyId: string) // apps/src/testing/mocks/access-fixtures.ts:204
```
- **Dependencies:** `@/features/access/api/access-contracts` (L1, import); `@/features/access/lib/access-policy` (L6, import); `@/features/properties/api/hierarchy-contracts` (L7, import); `@/features/properties/api/property-contracts` (L11, import); `@/features/properties/api/room-contracts` (L12, import); `@/features/users/api/users` (L13, import); `@/lib/session/fixture-actors` (L14, import).
- **Static import consumers:** `apps/src/app/__tests__/access-integration.test.tsx:17`; `apps/src/app/__tests__/access-policy.test.ts:12`; `apps/src/app/__tests__/administration-integration.test.tsx:14`; `apps/src/app/__tests__/audit-contextual-links.test.tsx:6`; `apps/src/app/__tests__/audit-workflows.test.tsx:8`; `apps/src/app/__tests__/building-workflows.test.tsx:11`; `apps/src/app/__tests__/floor-workflows.test.tsx:12`; `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:18`; `apps/src/app/__tests__/property-context.test.tsx:10`; `apps/src/app/__tests__/property-scope-navigation.test.ts:1`; `apps/src/app/__tests__/property-workflows.test.tsx:11`; `apps/src/app/__tests__/room-quick-operations.test.tsx:10`; `apps/src/app/__tests__/room-workflows.test.tsx:9`; `apps/src/app/__tests__/room-workspace.test.tsx:10`; `apps/src/app/__tests__/users-workflows.test.tsx:17`; `apps/src/features/access/hooks/use-editor-authority.test.tsx:15`; `apps/src/features/audit/api/audit.test.ts:4`; `apps/src/features/properties/api/properties.test.ts:7`; `apps/src/features/users/api/users.test.ts:7`; `apps/src/features/users/lib/user-create-model.test.ts:1`; `apps/src/lib/api-contracts.test.ts:10`; `apps/src/testing/mocks/access-handlers.ts:14`; `apps/src/testing/mocks/audit-fixtures.ts:8`; `apps/src/testing/mocks/audit-handlers.test.ts:3`; `apps/src/testing/mocks/handlers.ts:7`; `apps/src/testing/mocks/property-handlers.ts:16`; `apps/src/testing/mocks/room-handlers.test.ts:4`; `apps/src/testing/mocks/room-handlers.ts:14`; `apps/src/testing/mocks/user-handlers.ts:14`.
- **Committed diff evidence:** `@@ -9,6 +9,7 @@ import type {`; `@@ -27,6 +28,7 @@ export const operationalKeys = localCapabilityMetadata`; `@@ -36,6 +38,7 @@ type AccountProfile = Omit<`.
- **Snapshot evidence:** `apps/src/testing/mocks/access-fixtures.ts:1–248`; SHA-256 `357194924739e34aad5c615df32c95f3eb7d27ac84ead84ab2d150c538e9e536`. Review full sides with `git show 59b0319:apps/src/testing/mocks/access-fixtures.ts`, `git show HEAD:apps/src/testing/mocks/access-fixtures.ts`, and `git diff HEAD -- apps/src/testing/mocks/access-fixtures.ts` as applicable.

#### C103. `apps/src/testing/mocks/handlers.ts`

- **Responsibility before baseline:** Common MSW handler/session composition without Room endpoints.
- **Committed HEAD checkpoint:** 134 lines; already tracked at the integration checkpoint. Public symbols: `resetMockSession`, `handlers`.
- **Implementation / responsibility now:** Registers Room MSW handlers in the common mock composition. Current size: 134 lines.
- **Current public surface:** `resetMockSession` (L45), `handlers` (L51).
- **Callable parameter/interface evidence:**

```typescript
resetMockSession() // apps/src/testing/mocks/handlers.ts:45
```
- **Dependencies:** `msw` (L1, import); `@/lib/api-routes` (L3, import); `@/lib/session/fixture-actors` (L4, import); `@/lib/session/session-contract` (L5, import); `./access-fixtures` (L7, import); `./access-handlers` (L12, import); `./audit-handlers` (L13, import); `./property-handlers` (L14, import); `./room-handlers` (L15, import); `./user-handlers` (L16, import).
- **Static import consumers:** `apps/src/app/__tests__/access-integration.test.tsx:24`; `apps/src/app/__tests__/administration-integration.test.tsx:21`; `apps/src/app/__tests__/audit-contextual-links.test.tsx:12`; `apps/src/app/__tests__/audit-workflows.test.tsx:20`; `apps/src/app/__tests__/building-workflows.test.tsx:18`; `apps/src/app/__tests__/floor-workflows.test.tsx:19`; `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:27`; `apps/src/app/__tests__/property-context.test.tsx:15`; `apps/src/app/__tests__/property-workflows.test.tsx:17`; `apps/src/app/__tests__/room-quick-operations.test.tsx:17`; `apps/src/app/__tests__/room-workflows.test.tsx:14`; `apps/src/app/__tests__/room-workspace.test.tsx:17`; `apps/src/app/__tests__/users-workflows.test.tsx:24`; `apps/src/features/users/api/users.test.ts:14`; `apps/src/testing/mocks/browser.ts:3`; `apps/src/testing/mocks/handlers.test.ts:7`; `apps/src/testing/mocks/server.ts:3`.
- **Committed diff evidence:** `@@ -12,6 +12,7 @@ import {`; `@@ -124,6 +125,7 @@ export const handlers = [`.
- **Snapshot evidence:** `apps/src/testing/mocks/handlers.ts:1–134`; SHA-256 `a3d1dd5da3dec8e5ef70beb859368b162acdac1f353cb5741b303f849ae45be9`. Review full sides with `git show 59b0319:apps/src/testing/mocks/handlers.ts`, `git show HEAD:apps/src/testing/mocks/handlers.ts`, and `git diff HEAD -- apps/src/testing/mocks/handlers.ts` as applicable.

#### C104. `apps/src/testing/mocks/property-handlers.ts`

- **Responsibility before baseline:** Mock Property/Building/Floor CRUD/lifecycle and hierarchy validation without descendant-Room lifecycle blockers.
- **Committed HEAD checkpoint:** 500 lines; already tracked at the integration checkpoint. Public symbols: `createPropertyHandlers`.
- **Implementation / responsibility now:** Adds mock parent lifecycle blockers when non-inactive descendant Rooms exist, preserving mock scope/version checks. Current size: 500 lines.
- **Current public surface:** `createPropertyHandlers` (L26).
- **Callable parameter/interface evidence:**

```typescript
createPropertyHandlers(authenticate: (request: Request) => FixtureRole | null) // apps/src/testing/mocks/property-handlers.ts:26
```
- **Dependencies:** `msw` (L1, import); `zod` (L2, import); `@/features/properties/api/hierarchy-contracts` (L4, import); `@/lib/api-routes` (L13, import); `@/lib/session/fixture-actors` (L14, import); `./access-fixtures` (L16, import).
- **Static import consumers:** `apps/src/testing/mocks/handlers.ts:14`.
- **Committed diff evidence:** `@@ -18,6 +18,7 @@ import {`; `@@ -181,6 +182,14 @@ export const createPropertyHandlers = (`; `@@ -274,6 +283,16 @@ export const createPropertyHandlers = (`; `@@ -416,6 +435,16 @@ export const createPropertyHandlers = (`.
- **Snapshot evidence:** `apps/src/testing/mocks/property-handlers.ts:1–500`; SHA-256 `29dc2d4af55c0bfa0efaa042ef4092de2fa6f726364149921639754b2dce2247`. Review full sides with `git show 59b0319:apps/src/testing/mocks/property-handlers.ts`, `git show HEAD:apps/src/testing/mocks/property-handlers.ts`, and `git diff HEAD -- apps/src/testing/mocks/property-handlers.ts` as applicable.

#### C105. `apps/src/testing/mocks/room-handlers.test.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Test evidence for independent filtering precedes totalCount and pagination within the Property; false and omission return all scoped Rooms, including located Rooms; current execution not performed. Current size: 241 lines.
- **Dependencies:** `@/config/env` (L1, import); `@/lib/api-routes` (L2, import); `./access-fixtures` (L4, import); `./room-handlers` (L11, import); `./server` (L12, import).
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L241; no Git preimage exists.
- **Found test declarations:** L82: independent filtering precedes totalCount and pagination within the Property; L104: false and omission return all scoped Rooms, including located Rooms; L120: Building-only and Floor-only list filters remain valid and combine with AND; L141: contradictory independent filter reports the backend field: %s; L159: malformed boolean binding returns safe generic validation: %s; L176: invalid raw create/update does not mutate fixtures: $location; L203: raw creation accepts both valid locations, including omitted independent IDs: %j; L219: omitted update locations clear a valid pair; L229: paired writes still validate ancestor membership and activity. **Not executed — Inventory only.**
- **Snapshot evidence:** `apps/src/testing/mocks/room-handlers.test.ts:1–241`; SHA-256 `572c5026993e5e1df3ad248996099fded2a6c1722fc88a37832d5453a0fa8a0b`. Review full sides with `git show 59b0319:apps/src/testing/mocks/room-handlers.test.ts`, `git show HEAD:apps/src/testing/mocks/room-handlers.test.ts`, and `git diff HEAD -- apps/src/testing/mocks/room-handlers.test.ts` as applicable.

#### C106. `apps/src/testing/mocks/room-handlers.ts`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 254 lines; introduced in the integration commit. Public symbols: `createRoomHandlers`.
- **Implementation / responsibility now:** Adds scoped Room MSW CRUD/lifecycle/read projection and version/access checks; local delta mirrors independent-only and paired-location contracts. Mock fidelity is not backend proof. Current size: 270 lines.
- **Current public surface:** `createRoomHandlers` (L24).
- **Callable parameter/interface evidence:**

```typescript
createRoomHandlers(authenticate: (request: Request) => FixtureRole | null) // apps/src/testing/mocks/room-handlers.ts:24
```
- **Dependencies:** `msw` (L1, import); `zod` (L2, import); `@/features/properties/api/room-contracts` (L4, import); `@/lib/api-routes` (L11, import); `@/lib/session/fixture-actors` (L12, import); `./access-fixtures` (L14, import).
- **Static import consumers:** `apps/src/testing/mocks/handlers.ts:15`; `apps/src/testing/mocks/room-handlers.test.ts:11`.
- **Committed diff evidence:** `@@ -0,0 +1,254 @@`.
- **Uncommitted diff evidence:** `@@ -77,7 +77,11 @@ export const createRoomHandlers = (`; `@@ -137,13 +141,25 @@ export const createRoomHandlers = (`.
- **Snapshot evidence:** `apps/src/testing/mocks/room-handlers.ts:1–270`; SHA-256 `fea349e38ae61d3fc672ef2775cedb087e6608448e76cfa51d79091e23aeabc4`. Review full sides with `git show 59b0319:apps/src/testing/mocks/room-handlers.ts`, `git show HEAD:apps/src/testing/mocks/room-handlers.ts`, and `git diff HEAD -- apps/src/testing/mocks/room-handlers.ts` as applicable.

#### C107. `apps/yarn.lock`

- **Responsibility before baseline:** Existing F — Supporting surface; 10705 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 10710 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Lockfile entries corresponding to committed lossless-json and Popover changes. Current size: 10710 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -1838,7 +1838,7 @@`; `@@ -7459,6 +7459,11 @@ loose-envify@^1.0.0, loose-envify@^1.1.0, loose-envify@^1.4.0:`.
- **Snapshot evidence:** `apps/yarn.lock:1–10710`; SHA-256 `7e0fefc52e63cf3dfcaa95608be02b65acd170dc55c0be9b57125d79691f2327`. Review full sides with `git show 59b0319:apps/yarn.lock`, `git show HEAD:apps/yarn.lock`, and `git diff HEAD -- apps/yarn.lock` as applicable.

#### C108. `docs/README.md`

- **Responsibility before baseline:** Existing F — Supporting surface; 162 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 166 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 176 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -80,6 +80,7 @@ Contract snapshots:`; `@@ -105,12 +106,15 @@ Work tracking and decisions; read each document status before implementation.`.
- **Uncommitted diff evidence:** `@@ -107,6 +107,8 @@ Work tracking and decisions; read each document status before implementation.`; `@@ -114,6 +116,7 @@ Work tracking and decisions; read each document status before implementation.`; `@@ -153,6 +156,13 @@ Dated results and limitations; historical passes do not establish current live a`.
- **Snapshot evidence:** `docs/README.md:1–176`; SHA-256 `811aaada2dab0a9e35c1297075747729636795a382ca904c41eb0ffa8029bea2`. Review full sides with `git show 59b0319:docs/README.md`, `git show HEAD:docs/README.md`, and `git diff HEAD -- docs/README.md` as applicable.

#### C109. `docs/evidence/always-visible-room-filters-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 12 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L12; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/always-visible-room-filters-verification.md:1–12`; SHA-256 `e75b508d86ce330c08ce5801eb61ec04dd8a936acaa6368212b7151853417a05`. Review full sides with `git show 59b0319:docs/evidence/always-visible-room-filters-verification.md`, `git show HEAD:docs/evidence/always-visible-room-filters-verification.md`, and `git diff HEAD -- docs/evidence/always-visible-room-filters-verification.md` as applicable.

#### C110. `docs/evidence/flexible-room-location-p0-p1-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 91 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L91; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/flexible-room-location-p0-p1-verification.md:1–91`; SHA-256 `f9198397d2dd4bb146ca0e277feeb94c0ec6774d3fb52fadc8738423b043545e`. Review full sides with `git show 59b0319:docs/evidence/flexible-room-location-p0-p1-verification.md`, `git show HEAD:docs/evidence/flexible-room-location-p0-p1-verification.md`, and `git diff HEAD -- docs/evidence/flexible-room-location-p0-p1-verification.md` as applicable.

#### C111. `docs/evidence/flexible-room-location-p2-p6-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 84 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L84; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/flexible-room-location-p2-p6-verification.md:1–84`; SHA-256 `2577476a6d5918f04914e02e0255a5ad995b8a55ce9a2c0a7ed74384b772441c`. Review full sides with `git show 59b0319:docs/evidence/flexible-room-location-p2-p6-verification.md`, `git show HEAD:docs/evidence/flexible-room-location-p2-p6-verification.md`, and `git diff HEAD -- docs/evidence/flexible-room-location-p2-p6-verification.md` as applicable.

#### C112. `docs/evidence/minimal-structure-refinement-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 66 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L66; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/minimal-structure-refinement-verification.md:1–66`; SHA-256 `0bcdae5874f4759cf04140490f700a886f16732956ee13eea0f6b672fdc5a60b`. Review full sides with `git show 59b0319:docs/evidence/minimal-structure-refinement-verification.md`, `git show HEAD:docs/evidence/minimal-structure-refinement-verification.md`, and `git diff HEAD -- docs/evidence/minimal-structure-refinement-verification.md` as applicable.

#### C113. `docs/evidence/quiet-creation-feedback-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 25 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L25; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/quiet-creation-feedback-verification.md:1–25`; SHA-256 `df1e26b8087a764c238dde0b44c17a6b73bc937f4e071c1abd1bdcc19b804e02`. Review full sides with `git show 59b0319:docs/evidence/quiet-creation-feedback-verification.md`, `git show HEAD:docs/evidence/quiet-creation-feedback-verification.md`, and `git diff HEAD -- docs/evidence/quiet-creation-feedback-verification.md` as applicable.

#### C114. `docs/evidence/room-browsing-refinement-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 76 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 80 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,76 @@`.
- **Uncommitted diff evidence:** `@@ -1,3 +1,7 @@`.
- **Snapshot evidence:** `docs/evidence/room-browsing-refinement-verification.md:1–80`; SHA-256 `aaa7e6889c3c123c38895a4497e9137f5ea34afbd013b1acdd11b35a75e2768c`. Review full sides with `git show 59b0319:docs/evidence/room-browsing-refinement-verification.md`, `git show HEAD:docs/evidence/room-browsing-refinement-verification.md`, and `git diff HEAD -- docs/evidence/room-browsing-refinement-verification.md` as applicable.

#### C115. `docs/evidence/room-create-modal-refinement-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 20 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L20; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/room-create-modal-refinement-verification.md:1–20`; SHA-256 `07b2d1ff6abb8019085ebca62baa03ac18c37e54a7b4226b9da8cef151280b24`. Review full sides with `git show 59b0319:docs/evidence/room-create-modal-refinement-verification.md`, `git show HEAD:docs/evidence/room-create-modal-refinement-verification.md`, and `git diff HEAD -- docs/evidence/room-create-modal-refinement-verification.md` as applicable.

#### C116. `docs/evidence/room-eye-action-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 12 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L12; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/room-eye-action-verification.md:1–12`; SHA-256 `538c15c2c9d13cc4f602cc95871b7480510c147ffa936a6a6de6129f4b4a4d86`. Review full sides with `git show 59b0319:docs/evidence/room-eye-action-verification.md`, `git show HEAD:docs/evidence/room-eye-action-verification.md`, and `git diff HEAD -- docs/evidence/room-eye-action-verification.md` as applicable.

#### C117. `docs/evidence/room-workspace-phase-3-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 106 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L106; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/room-workspace-phase-3-verification.md:1–106`; SHA-256 `48eb9851af631d7ff256fed46c2fdc231d449030b78cd3579492da59cfce58f2`. Review full sides with `git show 59b0319:docs/evidence/room-workspace-phase-3-verification.md`, `git show HEAD:docs/evidence/room-workspace-phase-3-verification.md`, and `git diff HEAD -- docs/evidence/room-workspace-phase-3-verification.md` as applicable.

#### C118. `docs/evidence/room-workspace-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 92 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L92; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/room-workspace-verification.md:1–92`; SHA-256 `08312114d818506e0291103f921eb05e377945fd655902068581ce84f9bbca99`. Review full sides with `git show 59b0319:docs/evidence/room-workspace-verification.md`, `git show HEAD:docs/evidence/room-workspace-verification.md`, and `git diff HEAD -- docs/evidence/room-workspace-verification.md` as applicable.

#### C119. `docs/evidence/rooms-fullwidth-workspace-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 22 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L22; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/rooms-fullwidth-workspace-verification.md:1–22`; SHA-256 `c445ef8330fde16ea281aeeb9b0781ae25457132b736211be36ade0678921423`. Review full sides with `git show 59b0319:docs/evidence/rooms-fullwidth-workspace-verification.md`, `git show HEAD:docs/evidence/rooms-fullwidth-workspace-verification.md`, and `git diff HEAD -- docs/evidence/rooms-fullwidth-workspace-verification.md` as applicable.

#### C120. `docs/evidence/structure-explorer-final-polish-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 67 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L67; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/structure-explorer-final-polish-verification.md:1–67`; SHA-256 `24c02c2d556d02aad9300020643cf58e4d3387cf02ac2cbe7857e428f75477ea`. Review full sides with `git show 59b0319:docs/evidence/structure-explorer-final-polish-verification.md`, `git show HEAD:docs/evidence/structure-explorer-final-polish-verification.md`, and `git diff HEAD -- docs/evidence/structure-explorer-final-polish-verification.md` as applicable.

#### C121. `docs/evidence/structure-multiple-building-verification.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 61 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L61; no Git preimage exists.
- **Snapshot evidence:** `docs/evidence/structure-multiple-building-verification.md:1–61`; SHA-256 `441bcbc67983a6649564b72d43a9c100ae8338a312e3cff54b35ffdbeb1a838a`. Review full sides with `git show 59b0319:docs/evidence/structure-multiple-building-verification.md`, `git show HEAD:docs/evidence/structure-multiple-building-verification.md`, and `git diff HEAD -- docs/evidence/structure-multiple-building-verification.md` as applicable.

#### C122. `docs/implementation/plans/flexible-room-location-structure-explorer-plan.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Planning/support guidance; not proof of implementation. Current size: 384 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L384; no Git preimage exists.
- **Snapshot evidence:** `docs/implementation/plans/flexible-room-location-structure-explorer-plan.md:1–384`; SHA-256 `987467c749a1360ce2f6af4c89696adb8c89263ff87a5a3dca6954c61e63d580`. Review full sides with `git show 59b0319:docs/implementation/plans/flexible-room-location-structure-explorer-plan.md`, `git show HEAD:docs/implementation/plans/flexible-room-location-structure-explorer-plan.md`, and `git diff HEAD -- docs/implementation/plans/flexible-room-location-structure-explorer-plan.md` as applicable.

#### C123. `docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Planning/support guidance; not proof of implementation. Current size: 232 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L232; no Git preimage exists.
- **Snapshot evidence:** `docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md:1–232`; SHA-256 `9397baaff7370a13a9bf05cd24f7cba0fe6a5faec9f31d029d8c2e98daf39ede`. Review full sides with `git show 59b0319:docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md`, `git show HEAD:docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md`, and `git diff HEAD -- docs/implementation/plans/minimal-visual-structure-explorer-refinement-plan.md` as applicable.

#### C124. `docs/implementation/plans/room-api-integration-plan.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 366 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Planning/support guidance; not proof of implementation. Current size: 416 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,366 @@`.
- **Uncommitted diff evidence:** `@@ -1,7 +1,7 @@`; `@@ -34,7 +34,7 @@ Frontend conventions:`; `@@ -299,11 +299,61 @@ tasks, not successful R6/R7 gates.`.
- **Snapshot evidence:** `docs/implementation/plans/room-api-integration-plan.md:1–416`; SHA-256 `8c8ea898848d85fb5abeb83dfd4db911152ff504ff5c02afd9e369044e9fe369`. Review full sides with `git show 59b0319:docs/implementation/plans/room-api-integration-plan.md`, `git show HEAD:docs/implementation/plans/room-api-integration-plan.md`, and `git diff HEAD -- docs/implementation/plans/room-api-integration-plan.md` as applicable.

#### C125. `docs/implementation/plans/room-workspace-phase-3-plan.md`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** Not tracked at HEAD; this is an untracked workspace addition.
- **Implementation / responsibility now:** Planning/support guidance; not proof of implementation. Current size: 329 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Addition evidence:** untracked file, full current source L1–L329; no Git preimage exists.
- **Snapshot evidence:** `docs/implementation/plans/room-workspace-phase-3-plan.md:1–329`; SHA-256 `a069165aa689f6947de61c25f428593e063734a386766bc98379f4c0ebe6be0a`. Review full sides with `git show 59b0319:docs/implementation/plans/room-workspace-phase-3-plan.md`, `git show HEAD:docs/implementation/plans/room-workspace-phase-3-plan.md`, and `git diff HEAD -- docs/implementation/plans/room-workspace-phase-3-plan.md` as applicable.

#### C126. `docs/integration/contracts/openapi-2026-10-29.json`

- **Responsibility before baseline:** Not present in the selected baseline.
- **Committed HEAD checkpoint:** 6197 lines; introduced in the integration commit.
- **Implementation / responsibility now:** Committed OpenAPI contract snapshot; Room endpoint/DTO reference predating independentOnly. Not proof of a deployed server. Current size: 6197 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -0,0 +1,6197 @@`.
- **Snapshot evidence:** `docs/integration/contracts/openapi-2026-10-29.json:1–6197`; SHA-256 `428c29052188fd026577cd1be9ed8e19ba9b4bbfc986438e6777c2e8d2a04a88`. Review full sides with `git show 59b0319:docs/integration/contracts/openapi-2026-10-29.json`, `git show HEAD:docs/integration/contracts/openapi-2026-10-29.json`, and `git diff HEAD -- docs/integration/contracts/openapi-2026-10-29.json` as applicable.

#### C127. `docs/integration/current-api-integration.md`

- **Responsibility before baseline:** Existing F — Supporting surface; 220 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 229 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 262 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -1,5 +1,14 @@`.
- **Uncommitted diff evidence:** `@@ -1,3 +1,36 @@`.
- **Snapshot evidence:** `docs/integration/current-api-integration.md:1–262`; SHA-256 `dfb22f176e99c974c55c95a9a4df7cc5405a2038887c36d42fe043d5ad6b04aa`. Review full sides with `git show 59b0319:docs/integration/current-api-integration.md`, `git show HEAD:docs/integration/current-api-integration.md`, and `git diff HEAD -- docs/integration/current-api-integration.md` as applicable.

#### C128. `docs/ui/operational-ui-contracts.md`

- **Responsibility before baseline:** Existing F — Supporting surface; 314 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 326 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 485 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Committed diff evidence:** `@@ -87,6 +87,18 @@ Every released list screen must add a completed record before it uses`.
- **Uncommitted diff evidence:** `@@ -324,3 +324,162 @@ Reduced motion uses scroll sensitivity 100 and drag sensitivity 30 via the`.
- **Snapshot evidence:** `docs/ui/operational-ui-contracts.md:1–485`; SHA-256 `95ceace071ecfb3f5d4d57260bd8f1661cf01beed2bb86ab89bdbef2ebd377f5`. Review full sides with `git show 59b0319:docs/ui/operational-ui-contracts.md`, `git show HEAD:docs/ui/operational-ui-contracts.md`, and `git diff HEAD -- docs/ui/operational-ui-contracts.md` as applicable.

#### C129. `docs/ui/page-surface-inventory.md`

- **Responsibility before baseline:** Existing F — Supporting surface; 132 lines. Public symbols: no named exported const/function/type declarations found (see Git snapshot)..
- **Committed HEAD checkpoint:** 132 lines; already tracked at the integration checkpoint.
- **Implementation / responsibility now:** Historical verification/integration/UI documentation; compare claims with current source, not prior pass totals. Current size: 167 lines.
- **Static import consumers:** No static production/import consumer resolved in the scanned source; for tests/docs this is normally runner discovery or human reference. Absence does not rule out dynamic/browser fixture usage.
- **Uncommitted diff evidence:** `@@ -130,3 +130,38 @@ PS migration status. Role lists add local name/activity filtering; Access editor`.
- **Snapshot evidence:** `docs/ui/page-surface-inventory.md:1–167`; SHA-256 `8f17bd563cd448b5ea8380999a6a56f7000a4d4a6fbfded99cfa13a087dc3f5b`. Review full sides with `git show 59b0319:docs/ui/page-surface-inventory.md`, `git show HEAD:docs/ui/page-surface-inventory.md`, and `git diff HEAD -- docs/ui/page-surface-inventory.md` as applicable.

## D. Architecture Mapping

### D1. Before integration (`59b0319`)

```mermaid
flowchart TD
  Routes[PropertiesRoute] --> Property[PropertyDetail: facts + Building list]
  Routes --> Building[BuildingDetail + FloorList]
  Routes --> Floor[FloorDetail: configuration]
  Property --> HF[useHierarchyFilters: q/status/page]
  Building --> HF
  HF --> HierarchyAPI[Property/Building/Floor query adapters]
  Forms[Property/Building/Floor forms] --> Draft[useHierarchyDraft]
  Forms --> Command[usePropertyCommand]
  Command --> Context[PropertyContext + Session authority]
  Command --> Refresh[hierarchyRefreshPolicy + operation feedback]
  HierarchyAPI --> HTTP[Axios shared HTTP client]
```

This baseline had the existing hierarchy/authority/feedback foundation, not a Room module. The chosen integration commit added Room contracts/endpoints/forms and embedded scoped Room lists in Property/Building/Floor. At HEAD, Property already has Rooms/Structure tabs, but Structure still owns inline Building table configuration and Room details/forms are less shared. The uncommitted layer delegates that work into dedicated workspaces and Quick View. Do not confuse baseline absence with the intermediate HEAD implementation.

### D2. Current component/data hierarchy

```mermaid
flowchart TD
  Route[PropertiesRoute + propertyRouteContext] --> Provider[Existing PropertyContextProvider]
  Route --> PD[PropertyDetail]
  PD --> Tabs[URL tab: rooms / structure / info]
  Tabs --> RW[RoomWorkspace]
  RW --> RF[RoomFilters: five visible controls + chips]
  RF --> UF[useRoomFilters + useRoomLocations]
  RW --> RQ[useQuery: hierarchyKeys.rooms]
  RW --> Results[RoomResults: table/cards]
  Results --> Eye[Single eye Quick View action]
  Results --> Code[Room-code Detail link]
  Eye --> UP[useRoomPreview: roomPreviewId + provenance]
  UP --> Sheet[RoomPreviewDrawer]
  Sheet --> Facts[RoomDetailContent]
  Sheet --> Entry[useRoomEditorEntry]
  Entry --> Form[RoomForm / useRoomForm]
  RW --> Form
  Tabs --> SW[PropertyStructureWorkspace]
  SW --> Independent[StructureRoomSection: independentOnly]
  SW --> Buildings[useStructureBuildings: 20-record windows]
  Buildings --> BA[BuildingAccordion: multiple open]
  BA --> BC[BuildingContents: scoped detail + Floors]
  BC --> FS[StructureFloorSelector: Tabs/search]
  FS --> FloorRooms[StructureRoomSection: selected Floor]
  Independent --> Grid[CompactRoomGrid + Add tile]
  FloorRooms --> Grid
  SW --> Dialogs[Building/Floor/Room contextual dialogs]
  Code --> Detail[RoomDetail]
  Detail --> Facts
  Detail --> Entry
  Entry --> Authority[PropertyContext.revalidateAuthority]
  RQ --> API[roomsApi + strict Room schemas]
  FloorRooms --> API
  API --> HTTP[Shared HTTP lossless option]
```

**Reused unchanged foundations:** Button/IconHoverUnderline/Tooltip, Card/PageSection, InputField, Select, Tabs, Badge, table/card primitives, QueryState/ForbiddenState/EmptyState, existing Property context, session cache boundary, feedback ownership and dirty-form infrastructure. The six changed shared UI surfaces are enumerated in E. No shared generic Accordion primitive was added: Structure composes a Button inside a heading plus a labelled collapsible region, borrowing the existing Access permission-disclosure presentation; it does not import Access business internals.

**Responsibility transfer:** PropertyDetail delegates Buildings and selected Floor Room browsing to Structure; Building/Floor Detail become configuration with workspace navigation; RoomDetailContent and useRoomEditorEntry serve both direct Detail and Sheet; useRoomLocations delegates list paging to useHierarchyLocationPages. The old RoomScopeNavigation source remains but is not mounted by current RoomWorkspace. The tab's location sidebar is absent, not merely collapsed.

### D3. State, query and mutation ownership

```mermaid
flowchart LR
  URL[URL: filters, branch JSON, preview id] --> Parse[Strict parsers + canonical aliases]
  Parse --> UI[Controlled workspace/selection]
  Drafts[Local debounce/IME drafts] --> Commit[Atomic explicit action]
  Commit --> URL
  UI --> Keys[Actor + accessVersion + Property scoped keys]
  Keys --> Cache[TanStack Query cache]
  Cache --> Reads[API reads with AbortSignal]
  Forms[Form values + snapshot + reason + confirmation] --> Validate[Client schemas + command authority refresh]
  Validate --> Parents[Fresh active ancestor checks]
  Parents --> Write[Versioned API write]
  Write --> Committed[Committed guard + saved identity]
  Committed --> Reload[Detail read + cache seed]
  Reload --> Finish[Feedback-owned invalidation + actor refresh]
  Finish --> Close[Close / keep draft for another / direct-route completion]
  Reload --> Recovery[Read-only recovery if refresh fails]
  Finish --> Audit[Scoped Audit event invalidation]
```

State is deliberately split: URL owns selected criteria/branch/preview intent; local state owns drafts, dialogs, disclosure composition, readiness and submit locks; Context/Session owns Property/actor authority; QueryClient owns read data; form snapshots/version guard writes; WeakMaps tied to QueryClient own bounded restoration records. This is not a single shared store. Synchronization across these owners is a key review subject.

## E. Shared Infrastructure Changes

### E1. Public surfaces and blast radius

| Infrastructure | Before | Current behavior / public change | Consumers / compatibility | Evidence |
|---|---|---|---|---|
| HTTP api-client | Ordinary Axios transform/options | Optional `RequestOptions.lossless`; number lexemes become strings on opt-in requests, malformed transforms return raw data for downstream validation | All API clients share the exported get/post/put wrappers; Room adapters opt in. Default configuration remains ordinary Axios. Error/auth/cancellation parity deserves review. | `apps/src/lib/api-client.ts:27–50` |
| Query key factories/classifier | Existing actor + revision families; committed integration adds Room resources | Room filter normalization, Structure families, paged room-locations shape, expanded isAppQueryKey/queryResource | Query/refresh/cancellation consumers across Session, Access, Users, Audit and Properties; six-field legacy room-location keys still recognized. Normalization intentionally changes false/omitted Room key equivalence. | `apps/src/lib/query-keys.ts:32–70`; `apps/src/lib/query-keys.ts:324–352`; `apps/src/lib/query-keys.ts:418–447` |
| Shared URL vocabulary | No shared Room workspace validator | New property-workspace-search allowlists, strict aliases, preview rules, structured branches | Property navigation and shared Audit origin/return handling now depend on the same module. Validation admits intent, not permission. | `apps/src/lib/property-workspace-search.ts:79–127` |
| Property context/scope/catalog/routes | Hierarchy management paths | Room identity/dispatch and legacy list canonicalization exception; Property switching drops foreign Room identity | Global Property selector and route provider are affected although the domain feature is Properties. Authority algorithm is reused. | `apps/src/app/property-context-provider.tsx:107–115`; `apps/src/app/property-scope-navigation.ts:22–36` |
| Audit entry/return | Narrow origin keys, original supported surfaces | Room Detail support in committed layer; workspace params validated/copied locally | Audit feature and every configuration-page history action using auditEntry; same-origin/Property/duplicate checks must remain correct. | `apps/src/config/audit-navigation.ts:10–18`; `apps/src/config/audit-navigation.ts:99–106`; `apps/src/config/audit-entry.ts:20–37` |
| DataTable | No table element class prop | Optional tableClassName forwarded | Generic Access/Users/Audit/Property tables remain default; RoomResults opts into compact action-cell CSS. | `apps/src/components/data-display/data-table.tsx:49–79` |
| FormActionBar | One submit action | Optional secondarySubmit label/name/value | All forms share it; RoomForm opts in for another-create intent. Disabled/pending reasons also gate secondary submit. | `apps/src/components/layouts/form-action-bar.tsx:29–39`; `apps/src/components/layouts/form-action-bar.tsx:95–113` |
| PageShell | Compact/hidden h1 without accessory | Optional headingAccessory, title wrapping | Generic pages share it; three Property hierarchy Detail pages opt in for status. | `apps/src/components/layouts/page-shell.tsx:18–30`; `apps/src/components/layouts/page-shell.tsx:77–89` |
| FormDialog | Busy Escape veto only | Optional onEscapeKeyDown before busy veto | Default callers unchanged; HierarchyFormDialog forwards and RoomForm protects expanded searchable inputs. Inspect event phase/portal timing. | `apps/src/components/ui/dialog/form-dialog.tsx:58–67`; `apps/src/features/properties/components/room-form.tsx:389–402` |
| SearchableSelect | Local search/options and reserved error row | Optional remote protocol; keyboard active-index/IME changes; reserveErrorSpace defaults to reserved | Properties opt into remote/compact modes; existing Access/User pickers still execute shared keyboard paths. Shared source changed even when remote is omitted. | `apps/src/components/ui/searchable-select/searchable-select.tsx:44–58`; `apps/src/components/ui/searchable-select/searchable-select.tsx:96–110`; `apps/src/components/ui/searchable-select/searchable-select.tsx:394–398` |
| SheetContent | Close button always enabled | Optional closeDisabled=false | Room preview opts in while busy. Other Sheet consumers retain defaults, but content owners must still guard onOpenChange/Escape/outside. | `apps/src/components/ui/sheet/sheet.tsx:46–74` |
| Feature-shared hierarchy hooks | Generic Property/Building/Floor state/filter APIs | resetDraft, named key maps/projected sources, Room error localization in usePropertyCommand | Shared within Property module rather than a new global hook package. Property and configuration consumers are affected. | `apps/src/features/properties/hooks/use-hierarchy-filters.ts:14–30`; `apps/src/features/properties/hooks/use-hierarchy-draft.ts:49–57`; `apps/src/features/properties/hooks/use-property-command.ts:25–33` |
| Dependencies | Popover ^1.0.7; no lossless-json | Popover exactly 1.1.23; lossless-json ^4.3.3, matching lock entries | Committed changes only; broader Popover consumers can change behavior despite no local package diff. No dependency install/version runtime comparison performed. | `git diff 59b0319 HEAD -- apps/package.json apps/yarn.lock` |

**Unchanged owners still participating:** `apps/src/lib/react-query.ts` has one-minute staleTime, no window-focus refetch, retryTransientRead, mutation retry false and feedback-owner/silent-error handling. `apps/src/lib/operation-feedback.ts`, `apps/src/lib/property-context.tsx`, `apps/src/lib/unsaved-changes.tsx`, `apps/src/lib/session/session-cache-boundary.tsx`, shared API error/contract utilities and notifications are reused but do not appear in the selected Git delta. Reuse does not exempt their integration from review. No feature-specific gcTime or retained infinite-page cap was found in the new query hooks; this is not a claim about library defaults or performance.

### E2. Current state/query/navigation behavior ledger

| Area | Before / intermediate HEAD | Current | Source-based rationale and verification limits |
|---|---|---|---|
| Room location | Committed Room schema allowed Building without Floor; Floor required Building | Write/read models require both null or both valid IDs; omitted write parents default to null | Matches current separate Backend working-tree paired invariant, not the older snapshot. API/schema tests exist; runtime migration alignment not verified. |
| Independent list | No independentOnly in committed Room list schema | Boolean filter mutually exclusive with location; false/omitted canonicalized identically | Schemas, API adapter and query factory share normalization. UI toggle clears parents; selecting a parent clears independent-only. |
| Room criteria | Original URL hook/basic filtering | Five always-visible fields, independent toggle and applied chips; hidden legacy availableOnly still represented by chip | Same server API criteria; local search/type drafts debounce 350ms and explicit actions settle drafts. No new client-side Room filtering. |
| Ordinary Room key | HEAD passes input directly | `['actor', id, revision, 'rooms', propertyId, normalize(input)]` | Property-scope + actor revision remains identity. False/omission equivalence changes structural identity intentionally. |
| Structure query keys | No dedicated families | `structure-rooms`, `structure-buildings`, `structure-floors` separate from ordinary result shapes | queryResource maps them into Room/Building/Floor policies; separate identities avoid mixing page and infinite-query shapes. Review actual invalidation predicates. |
| Hierarchy selectors | Initial useRoomLocations fetched broad options | Server-paged 50 records, lazy open, debounced remote search, selected-detail pinning; active-only is server input | Not all pages are fetched eagerly. getNextPageParam uses raw page item count against totalCount, deduplicating returned display IDs separately. |
| Structure loading | Inline Building table / no current Explorer | 20-record fixed windows; old page/pageSize become one anchor; explicit forward/backward fetch | Appends/prepends, deduplicates IDs and identifies failed direction from query fetchMeta. No load/performance benchmark was executed. |
| Building disclosure state | HEAD inline table; earlier uncommitted iterations not Git-versioned | Multiple open Buildings, one retained Floor per branch; collapsed contents unmounted | `structureBranches` JSON + active legacy keys; default first displayed Floor after successful reads, valid selection retained, missing Floor 404 fallback. Parent errors are not empty states. |
| URL branch merge | No branch JSON | Branch helper projections and current-param ref merge sibling async defaults; automatic writes replace history | Both merge/reference behavior and history ordering require independent race review; one URL value can contain many branches. |
| Quick View | Direct Room Detail / committed standalone forms | roomPreviewId plus provenance state; Sheet shares facts and editor entry | Close Back only with matching background/origin/identity, otherwise replace without preview. Direct links cannot manufacture the in-memory origin record. |
| Position | No new workspace position maps | QueryClient-keyed WeakMaps, actor/revision owner; each cache limits 20 position entries | Room records vertical/table-horizontal position plus Room ID/quick flag; Structure records URL/focus data key. Session query removal clears maps. Local filter focus bypasses automatic restore; POP/manual return retains restore. |
| Commands | Existing command authority and versioned edits; initial Room integration | Additional in-flight/committed guards, final authoritative parent reads, detail reload/cache seed, consecutive reset and read-only recovery | Never infer backend authorization from UI can(). Recovery functions intentionally perform reads/finish rather than repeat POST. Source tests cover many races but were not run here. |
| Creation feedback | Some earlier worktrees rendered created-result links | Normal success uses notification plus scoped list invalidation; redundant saved-link state removed | Direct-create routes can still deliberately navigate to Detail; contextual modal success closes in place. Recovery and consecutive guidance are distinct paths. |
| Detail UI | Configuration facts plus embedded Room lists in the integration | Configuration cards + scoped workspace actions; Room facts shared by Detail and Sheet | Room API work is centralized in RoomWorkspace; Building/Floor still retain their own configuration queries and dialogs. |
| Compatibility | Legacy rooms directory and hierarchy aliases | legacyRoomListHref translates filters, old q/floorQ aliases canonicalize only Structure; return validators admit known workspace keys | Preserve same-origin/Property constraints, rejects duplicates/malformed state; unknown and contradictory return intent falls back. Full proxy/browser URL-length behavior unverified. |

### E3. Backend dependency cross-check (separate repository; not included in the 129-file frontend inventory)

Backend path: `D:/Work/Personal_Projects/BHMS/BHMS_Backend`; observed HEAD `0385331785c4d3dfd5fe7ea00d20241a8fc860a3`. The Backend is also dirty: relevant Room validators, domain model, endpoint/list query and migration model snapshot have local changes. Thus the following are **working-tree source observations**, not claims about the committed Backend or deployed database:

- `src/Web/Endpoints/Rooms.cs`: route `/api/v1/properties/{propertyId:guid}/rooms`, authenticated scoped reads/writes; list includes independentOnly, maximum 100 and AND-combined criteria. Create description requires paired parents and active same-Property ancestors.
- `src/Web/Contracts/RoomContracts.cs`: Guid? parents, long rental amount, decimal? area and uint version. Frontend strings preserve exact rental tokens; acceptance of quoted numeric request values must be verified against actual server serialization behavior, not just MSW.
- `src/Application/Properties/Rooms/Commands/CreateRoom/CreateRoomCommandValidator.cs` and Update counterpart: reject nil IDs and call the paired-location rule.
- `src/Domain/Properties/Room.cs`: nullable parent properties and paired-location validation.
- `src/Infrastructure/Data/Migrations/20261030032622_RequirePairedRoomLocation.cs`: replaces FloorRequiresBuilding with equality of parent nullability. The migration text has no data-backfill step. Whether existing data satisfies it, or the migration was applied, was not inspected.
- Committed frontend `docs/integration/contracts/openapi-2026-10-29.json`: Room list parameters include availableOnly but **not independentOnly**. That snapshot cannot establish the current independent filter contract by itself.

No Backend source, database or migration was changed; no API request or Backend test was executed. This is a dependency check, not a complete Backend inventory.

## F. Component, Hook and Design-System Usage Inventory

### F1. New and modified custom hooks

Layer flags come from Git, not the presence of the hook name in a plan. State names below are file-level declarations; internal helper hooks may share a file. Detailed public parameter evidence and dependency/import consumers are in C.

| Hook file / declarations | Git provenance | State/ref ownership | Fetching, URL, form and infrastructure dependencies | Review responsibility |
|---|---|---|---|---|
| [apps/src/features/properties/hooks/use-building-form.ts](apps/src/features/properties/hooks/use-building-form.ts) — `useBuildingForm` | Modified existing | No local useState/useRef/useReducer declaration | useDirtyForm, useHierarchyDraft, useLocation, useNavigate, useOptionalUnsavedChanges, usePropertyCommand, usePropertyContext, useQueryClient, useSession | Feature-local: data fetching, route intent, navigation, mutation workflow, draft/snapshot, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-floor-form.ts](apps/src/features/properties/hooks/use-floor-form.ts) — `useFloorForm` | Modified existing | No local useState/useRef/useReducer declaration | useDirtyForm, useHierarchyDraft, useLocation, useNavigate, useOptionalUnsavedChanges, usePropertyCommand, usePropertyContext, useQuery, useQueryClient, useSession | Feature-local: data fetching, route intent, navigation, mutation workflow, draft/snapshot, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-hierarchy-draft.ts](apps/src/features/properties/hooks/use-hierarchy-draft.ts) — `useHierarchyDraft` | Modified existing | [snapshot, setSnapshot]; [values, setValues]; [reason, setReason]; [confirmed, setConfirmed]; [created, setCreated]; [loading, setLoading] | useFormChanges, useState | Feature-shared: draft/snapshot |
| [apps/src/features/properties/hooks/use-hierarchy-filters.ts](apps/src/features/properties/hooks/use-hierarchy-filters.ts) — `useHierarchyFilters` | Modified existing | previousScope; [searchDraft, setSearchDraft]; draft; timer; composing; localNavigation; applySearch | useEffect, useLocation, useRef, useSearchParams, useState | Feature-shared: URL writes, route intent |
| [apps/src/features/properties/hooks/use-hierarchy-location-pages.ts](apps/src/features/properties/hooks/use-hierarchy-location-pages.ts) — `useHierarchyLocationPages` | New to baseline | No local useState/useRef/useReducer declaration | useInfiniteQuery, useSession | Feature-local: infinite paging, actor/revision |
| [apps/src/features/properties/hooks/use-property-command.ts](apps/src/features/properties/hooks/use-property-command.ts) — `usePropertyCommand` | Modified existing | [busy, setBusy]; running; [errors, setErrors] | useEffect, useOperationFeedback, usePropertyContext, useQueryClient, useRef, useSession, useState | Feature-shared: data fetching, mutation workflow, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-room-editor-entry.ts](apps/src/features/properties/hooks/use-room-editor-entry.ts) — `useRoomEditorEntry` | New to baseline | [editor, setEditor]; [opening, setOpening]; [error, setError]; generation; lastMode; currentIdentity | useEffect, usePropertyContext, useQueryClient, useRef, useSession, useState | Feature-local: data fetching, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-room-filters.ts](apps/src/features/properties/hooks/use-room-filters.ts) — `useRoomFilters` | New to baseline; local refinement after HEAD | [draft, setDraft]; currentDraft; timer; composing; localNavigation | useEffect, useLocation, useRef, useSearchParams, useState | Feature-local: URL writes, route intent |
| [apps/src/features/properties/hooks/use-room-form.ts](apps/src/features/properties/hooks/use-room-form.ts) — `useRoomForm` | New to baseline; local refinement after HEAD | [committed, setCommitted]; [savedId, setSavedId]; [finishing, setFinishing]; inFlight; completion; completed; [lastCreated, setLastCreated]; formRef; focusNextDraft | useDirtyForm, useHierarchyDraft, useLayoutEffect, useLocation, useNavigate, useOptionalUnsavedChanges, usePropertyCommand, usePropertyContext, useRef, useRoomLocations, useSession, useState | Feature-local: route intent, navigation, mutation workflow, draft/snapshot, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-room-locations.ts](apps/src/features/properties/hooks/use-room-locations.ts) — `useLocationOptions`, `useRoomLocations` | New to baseline; local refinement after HEAD | [open, setOpen]; [search, setSearch]; [applied, setApplied]; timer; composing | useEffect, useHierarchyLocationPages, useLocationOptions, usePropertyContext, useQuery, useRef, useSession, useState | Feature-local: data fetching, route intent, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-room-position.ts](apps/src/features/properties/hooks/use-room-position.ts) — `useRoomPosition` | New to baseline | root; [restoreRequest, requestRestore]; requestHandled; restored | useCallback, useLayoutEffect, useLocation, useNavigationType, useQueryClient, useReducer, useRef, useSession | Feature-local: data fetching, route intent, actor/revision, DOM restoration / per-client cache |
| [apps/src/features/properties/hooks/use-room-preview.ts](apps/src/features/properties/hooks/use-room-preview.ts) — `useRoomPreview` | New to baseline | provenance | useLocation, useNavigate, useSession | Feature-local: route intent, navigation, actor/revision |
| [apps/src/features/properties/hooks/use-structure-pages.ts](apps/src/features/properties/hooks/use-structure-pages.ts) — `useStructurePages`, `useStructureRooms`, `useStructureBuildings`, `useStructureFloors` | New to baseline | No local useState/useRef/useReducer declaration | useInfiniteQuery, usePropertyContext, useQueryClient, useSession, useStructurePages | Feature-local: data fetching, infinite paging, actor/revision, Property authority |
| [apps/src/features/properties/hooks/use-structure-position.ts](apps/src/features/properties/hooks/use-structure-position.ts) — `useStructurePosition` | New to baseline | root; restored | useCallback, useLayoutEffect, useLocation, useQueryClient, useRef, useSession | Feature-local: data fetching, route intent, actor/revision, DOM restoration / per-client cache |
| [apps/src/features/properties/hooks/use-structure-search.ts](apps/src/features/properties/hooks/use-structure-search.ts) — `useStructureSearch` | New to baseline | current | useEffect, useHierarchyFilters, useRef, useSearchParams | Feature-local: URL writes |

No changed file was found under global `apps/src/hooks`; feature-local does not mean low risk. `useRoomForm` combines form state, authority/ancestor reads, mutation orchestration, synchronization and completion navigation. `useRoomLocations` combines remote UI search/open state with paged and selected-detail data. Structure composition divides URL ownership, query pages and restoration readiness across multiple hooks. These are responsibility observations for independent review, not a decision to split them.

### F2. Component/interface/state inventory

For every changed component file, C records exports, complete exported callable parameters where statically available, state/ref declarations, hook calls and static consumers. This compact table indexes component ownership; optional props are backward-compatible by declaration only, not a guarantee of unchanged runtime behavior.

| File | Component/helper declarations | Reused hooks | Owned UI/form state | Interface / consumer evidence |
|---|---|---|---|---|
| [apps/src/components/data-display/data-table.tsx](apps/src/components/data-display/data-table.tsx) (Modified) | `DataTable` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/components/layouts/form-action-bar.tsx](apps/src/components/layouts/form-action-bar.tsx) (Modified) | `FormActionBar` | useElementSize, useId, useLayoutEffect | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/components/layouts/page-shell.tsx](apps/src/components/layouts/page-shell.tsx) (Modified) | `PageShell` | useId | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/components/ui/dialog/form-dialog.tsx](apps/src/components/ui/dialog/form-dialog.tsx) (Modified) | `FormDialog`, `FormDialogBody`, `FormDialogFooter` | useId, useRef | opener; openerForm | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/components/ui/searchable-select/searchable-select.tsx](apps/src/components/ui/searchable-select/searchable-select.tsx) (Modified) | `SearchableSelect` | useEffect, useId, useRef, useState | [open, setOpen]; [search, setSearch]; [active, setActive]; input; trigger; list | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/components/ui/sheet/sheet.tsx](apps/src/components/ui/sheet/sheet.tsx) (Modified) | `Sheet`, `SheetTrigger`, `SheetClose`, `SheetPortal`, `SheetOverlay`, `SheetContent`, `SheetHeader`, `SheetFooter`, `SheetTitle`, `SheetDescription` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/building-detail.tsx](apps/src/features/properties/components/building-detail.tsx) (Modified) | `BuildingDetail` | useLocation, usePropertyContext, useQuery, useRef, useSession, useState | [mode, setMode]; opener; [opening, setOpening] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/building-form.tsx](apps/src/features/properties/components/building-form.tsx) (Modified) | `BuildingCreate`, `BuildingCreateDialog`, `BuildingDialog`, `BuildingForm` | useBuildingForm, usePropertyContext | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/compact-room-grid.tsx](apps/src/features/properties/components/compact-room-grid.tsx) (Added) | `CompactRoomGrid` | useId | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/floor-detail.tsx](apps/src/features/properties/components/floor-detail.tsx) (Modified) | `FloorDetail` | useLocation, usePropertyContext, useQuery, useRef, useSession, useState | [mode, setMode]; opener; [opening, setOpening] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/floor-form.tsx](apps/src/features/properties/components/floor-form.tsx) (Modified) | `FloorCreate`, `FloorCreateDialog`, `FloorDialog`, `FloorForm` | useEffect, useFloorForm, useLayoutEffect, usePropertyContext, useRef | formRef | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/floor-list.tsx](apps/src/features/properties/components/floor-list.tsx) (Modified) | `FloorListContent`, `FloorList` | useHierarchyFilters, useLocation, usePropertyContext, useQuery, useRef, useSession, useState | [creating, setCreating]; opener | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/hierarchy-filters.tsx](apps/src/features/properties/components/hierarchy-filters.tsx) (Modified) | `HierarchyFilters` | useId | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/hierarchy-form-dialog.tsx](apps/src/features/properties/components/hierarchy-form-dialog.tsx) (Modified) | `HierarchyFormDialog`, `HierarchyFormBody`, `HierarchyFormFooter` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/property-detail.tsx](apps/src/features/properties/components/property-detail.tsx) (Modified) | `PropertyDetail` | useEffect, useLocation, usePropertyContext, useQueryClient, useRef, useSearchParams, useSession, useState | [snapshot, setSnapshot]; [mode, setMode]; opener; [opening, setOpening] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/property-form.tsx](apps/src/features/properties/components/property-form.tsx) (Modified) | `PropertyField`, `PropertyFields`, `PropertyCreate`, `PropertyCreateDialog`, `PropertyCreateForm`, `PropertyDialog` | useDirtyForm, useFormChanges, useLocation, useNavigate, useOptionalUnsavedChanges, usePropertyCommand, usePropertyContext, useSession, useState | [values, setValues]; [created, setCreated]; [snapshot, setSnapshot]; [values, setValues]; [reason, setReason]; [confirmed, setConfirmed] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/property-structure-workspace.tsx](apps/src/features/properties/components/property-structure-workspace.tsx) (Added) | `BuildingContents`, `BuildingAccordion`, `PropertyStructureWorkspace` | useCallback, useEffect, useHierarchyFilters, useId, useLocation, usePropertyContext, useQuery, useRef, useSession, useState, useStructureBuildings, useStructureFloors, useStructurePosition, useStructureSearch | [roomsReady, setRoomsReady]; [creating, setCreating]; opener; [branchReady, setBranchReady]; [independentReady, setIndependentReady] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-controls.tsx](apps/src/features/properties/components/room-controls.tsx) (Added) | `RoomChoice`, `RoomLocationFields` | useId | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-detail-content.tsx](apps/src/features/properties/components/room-detail-content.tsx) (Added) | `RoomDetailContent` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-filters.tsx](apps/src/features/properties/components/room-filters.tsx) (Added) | `RoomFilters` | useId, useLayoutEffect, useRef | root; pendingFocus | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-form.tsx](apps/src/features/properties/components/room-form.tsx) (Added) | `RoomForm` | useEffect, useId, useRef, useRoomForm, useState | [creatingFloor, setCreatingFloor]; childOpen; roomOpener; [createdFloor, setCreatedFloor] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-list-section.tsx](apps/src/features/properties/components/room-list-section.tsx) (Added) | `RoomWorkspace` | useEffect, useLocation, usePropertyContext, useQuery, useRef, useRoomFilters, useRoomLocations, useRoomPosition, useRoomPreview, useSession, useState | [creating, setCreating]; opener | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-pages.tsx](apps/src/features/properties/components/room-pages.tsx) (Added) | `RoomList`, `RoomDetail`, `RoomCreate` | useLocation, usePropertyContext, useQuery, useRoomEditorEntry, useSession | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-presentation.tsx](apps/src/features/properties/components/room-presentation.tsx) (Added) | `RoomStatus` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-preview-drawer.tsx](apps/src/features/properties/components/room-preview-drawer.tsx) (Added) | `RoomPreviewDrawer` | useEffect, useLocation, usePropertyContext, useQuery, useRef, useRoomEditorEntry, useSession, useState | [busy, setBusy]; [creatingFloor, setCreatingFloor]; heading | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-results.tsx](apps/src/features/properties/components/room-results.tsx) (Added) | `RoomResults` |  | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/room-scope-navigation.tsx](apps/src/features/properties/components/room-scope-navigation.tsx) (Added) | `RoomScopeNavigation` | useHierarchyLocationPages, useId, useLocation, usePropertyContext, useState | [expanded, setExpanded] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/scope-workspace-links.tsx](apps/src/features/properties/components/scope-workspace-links.tsx) (Added) | `WorkspaceRoomLink`, `ScopeWorkspaceLinks` | useLocation | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/structure-floor-selector.tsx](apps/src/features/properties/components/structure-floor-selector.tsx) (Added) | `StructureFloorSelector` | useLayoutEffect, useRef, useState | [preferSelector, setPreferSelector]; established; root; [width, setWidth] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/structure-load-more.tsx](apps/src/features/properties/components/structure-load-more.tsx) (Added) | `StructureLoadMore` | useRef, useState | lock; [announcement, setAnnouncement] | C dossier; exported types/signatures and imports, plus static consumers |
| [apps/src/features/properties/components/structure-room-section.tsx](apps/src/features/properties/components/structure-room-section.tsx) (Added) | `StructureRoomSection` | useEffect, useId, useLocation, usePropertyContext, useStructureRooms | Presentation/event handlers; no local state declaration found | C dossier; exported types/signatures and imports, plus static consumers |

### F3. Reused versus custom composition

| UI concern | Reused design-system surface | Feature-specific composition / limits |
|---|---|---|
| Action/link | `@/components/ui/button`: Button, IconHoverUnderline; `@/components/data-display`: TablePrimaryLink / TableDetailLink | Room eye uses the existing Quick View callback; code remains a Detail link. Building/Floor actions use link buttons. RoomResults has local last-column sizing. |
| Dialog/Sheet | Existing FormDialog/Dialog and SheetContent | Hierarchy wrapper forwards size/Escape options; Room Sheet owner guards busy exits and embeds the same RoomForm. Create-only width differs intentionally. |
| Form controls | Existing InputField, Select, Checkbox and SearchableSelect | Location modes and validation message mapping are domain-specific. Empty feedback reservation is opt-in disabled for toolbar only. |
| Tabs/disclosure | Existing Tabs primitives; native disclosure patterns already used by Access | Building accordion is custom feature composition rather than importing Access business components or adding a global Accordion primitive. Floor selector combines controlled Tabs and remote selector for larger/filtered collections. |
| Room grid | Button/Link, shared semantic status badge and spacing/radius tokens | CompactRoomGrid is a new domain grid/tile, not an existing generic DataTable. Code/type/status geometry differs intentionally from Rooms table/cards. |
| States/notifications | Existing QueryState, EmptyState, ForbiddenState, notify / operation feedback | Structure infinite reads use silent feedback plus local states, whereas command refresh uses operation-owned aggregate feedback. Normal success links are removed; committed recovery remains. |
| Typography/spacing | Existing text-sm, text-base, min-h-11, rounded-control/card, gap/spacing tokens | Breakpoint-specific controls, CSS grid weights, line clamps and local max widths remain feature decisions requiring visual review. No new font/palette package was found. |

Similar but separate implementations to review: Room and Structure restoration caches; Room/Hierarchy debounced filter hooks; normal and Structure pagination; room table/cards versus compact tiles; direct Detail and Sheet composition sharing facts but retaining separate page/overlay owners. Similarity is not itself evidence that consolidation is appropriate.

## G. Quality Review Candidates

**All rows are review candidates, not confirmed bugs.** Evidence establishes structure/behavior in source, not a runtime failure. Priorities direct attention and do not imply a required refactor.

| ID | Location / evidence | Technical observation | Independent review topic | Priority |
|---|---|---|---|---|
| R01 — Shared HTTP and numeric wire semantics | `apps/src/lib/api-client.ts:27`; `apps/src/features/properties/api/room-contracts.ts:36` | Opt-in transform preserves every number lexeme as a string and catches malformed JSON; adapters/schema boundaries restore selected types. Backend rental fields are long. | Error normalization, refresh/cancellation parity, Int64/decimal forms and real server acceptance of quoted numeric writes. | High |
| R02 — Frontend/Backend contract and rollout | `apps/src/features/properties/api/room-contracts.ts:62`; `docs/integration/contracts/openapi-2026-10-29.json`; Backend Rooms endpoint and paired migration | Current pair/default/independent behavior differs from the committed frontend snapshot and depends on a separate dirty Backend tree. Migration source adds a check without a backfill. | Establish a versioned cross-repository contract and migration/data/runtime evidence before release; no deployed failure asserted. | High |
| R03 — Actor/revision and authority boundaries | `apps/src/features/properties/hooks/use-room-editor-entry.ts:24`; `apps/src/features/properties/hooks/use-property-command.ts:95`; `apps/src/features/properties/hooks/use-room-form.ts:238` | Editor entry and submit revalidate authority at separate points; asynchronous snapshot loading is identity/generation gated. RoomWorkspace read relies on outer context, while Structure Rooms explicitly checks Property identity. | Cross-Property/actor/access-version switches during pending entry, reads, mutation completion and recovery; server authority remains required. | High |
| R04 — Shared cache classification and normalization | `apps/src/lib/query-keys.ts:241`; `apps/src/lib/query-keys.ts:324`; `apps/src/lib/room-query-filters.ts:14` | New resource families are recognized globally and false/omitted Room filters share an identity; paged location keys have a second accepted shape. | Read-shape separation, refresh/cancel ownership, actor revision cleanup and unintended cross-feature invalidation. | High |
| R05 — Mutation completion/recovery state machine | `apps/src/features/properties/hooks/use-room-form.ts:294`; `apps/src/features/properties/hooks/use-floor-form.ts:237` | Room form combines busy/inFlight/committed/created/savedId/completed/completion state with detail reload, finish and audit invalidation. Floor has a distinct created-read recovery. | Exactly-once writes/callbacks, failure after successful POST, authority changes during finish, stale versions and consecutive-reset defaults. | High |
| R06 — Branch URL serialization and fanout | `apps/src/lib/property-workspace-search.ts:95`; `apps/src/features/properties/lib/structure-search.ts:60`; `apps/src/features/properties/hooks/use-structure-search.ts:27` | Branch JSON is string-bounded and rejects duplicate identities but has no separate branch-count cap. URL-open branches mount independent queries; legacy active keys overlay the same branch. | URL/proxy/nested-return length, aggregate open-branch requests/memory, simultaneous updates and precedence under Back/Forward. No load optimization claimed. | High |
| R07 — Authorization loss during paged reads | `apps/src/features/properties/hooks/use-structure-pages.ts:58`; `apps/src/features/properties/hooks/use-room-locations.ts:50` | Structure suppresses cached items on 401/403/404; location choices retain existing query.data on later errors and use a different presentation rule. Session cleanup may constrain exposure. | Consistency of stale-label visibility after access loss and revision changes; inspect default query error/cache boundary interplay. A vulnerability is not established. | High |
| R08 — Shared picker/overlay compatibility | `apps/src/components/ui/searchable-select/searchable-select.tsx:44`; `apps/src/components/ui/dialog/form-dialog.tsx:59`; `apps/package.json` | Popover was pinned, remote/IME/active-index behavior added, and Room-only Escape routing crosses portalled picker/dialog layers. | Keyboard selection, IME, focus/scroll, Escape phases, touch and local/default consumers in Access and Users; declarations alone do not prove backward compatibility. | High |
| R09 — Cross-module return validation | `apps/src/config/audit-entry.ts:20`; `apps/src/config/audit-navigation.ts:9`; `apps/src/features/properties/lib/property-navigation.ts:112` | Audit and Property share an enlarged query vocabulary plus origin/Property checks; Floor return can accept an open secondary branch. | Nested/external returns, duplicate keys, malicious branch JSON, route scope contradictions and legacy-link compatibility. | High |
| R10 — Shared hierarchy filter defaults | `apps/src/features/properties/hooks/use-hierarchy-filters.ts:48` | Key maps/source projection are optional, but update/reset history defaults and pending-draft behavior change for existing Property/Floor consumers too. | Push/replace policy, pending text on pagination/status, two independent selectors and external/history synchronization. | Medium |
| R11 — Two restoration implementations | `apps/src/features/properties/hooks/use-room-position.ts:11`; `apps/src/features/properties/hooks/use-structure-position.ts:9` | Both use per-client WeakMaps and 20 entries but differ in identity keys, capture rules, restoration scheduling, focus targets and local-action bypass. | Delayed reads/scroll lock, nested overlays, client cleanup, backward navigation and overlapping animation frames. Similarity is not a consolidation decision. | Medium |
| R12 — Paging termination and inferred library internals | `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:42`; `apps/src/features/properties/hooks/use-structure-pages.ts:57` | Location paging sums raw item counts; Structure also stops on empty pages and determines failed direction from query fetchMeta. Deduplication is separate from next-page logic. | Changing totals, empty/overlapping pages, retry direction, prepend order and library-version behavior; no throughput claim. | Medium |
| R13 — Large orchestration responsibility | `apps/src/features/properties/components/property-structure-workspace.tsx:41`; `apps/src/features/properties/hooks/use-room-form.ts:44`; `apps/src/features/properties/components/room-form.tsx:23` | Structure workspace 546 lines; Room form hook 421; Room UI 410; query registry 447. These combine multiple state/data/render responsibilities. No repository-wide hard line limit was identified. | Review readability, ownership boundaries and testability against the actual repository conventions; size alone does not mandate extraction. | Medium |
| R14 — Retained, statically unconsumed surfaces | `apps/src/features/properties/components/room-scope-navigation.tsx:12`; `apps/src/features/properties/hooks/use-room-filters.ts:137`; `apps/src/features/properties/hooks/use-room-form.ts:360` | No production import of RoomScopeNavigation was found; selectLocation/clearLocation appear in hook tests after sidebar removal, and lastCreatedHref has no current production consumer found. | Intentional compatibility versus obsolete interface, test coverage relevance and potential external/dynamic consumers. Do not delete during inventory. | Low |
| R15 — Selected-detail pinning and repeated transforms | `apps/src/features/properties/hooks/use-room-locations.ts:46`; `apps/src/features/properties/components/structure-floor-selector.tsx:62`; `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts:38` | Choices merge selected detail with paged items; selectors re-map/filter options; Floor paging is typed through a Building-shaped item cast. | Identity ordering, duplicate IDs, stale selected labels, type precision and transform cost under many loaded pages. | Medium |
| R16 — Live fixture and current acceptance | `apps/e2e/live/room-location.live.spec.ts:60`; `apps/playwright.live.config.ts` | Live test is conditional and mutates an isolated dataset; the fixture now navigates using the created response ID rather than a removed success link. | Actual deployed schema/auth/cleanup/concurrency and environment readiness. Environment credentials were not read; old pass reports cannot close this gap. | High |
| R17 — Local UI/feedback contracts | `apps/src/features/properties/components/room-results.tsx:31`; `apps/src/features/properties/components/room-filters.tsx:4`; `apps/src/features/properties/components/property-structure-workspace.tsx:25` | Room eye previews while code navigates; five filters are direct, legacy available-only survives via chip, success-only links were removed, error recovery remains. | Verify user-facing distinctions, responsive affordances, accessible names, tooltip/target size and default selected-Floor behavior without broadening business scope. | Low |

## H. Tests & Verification Inventory

**Current verification status for every test: `Not executed — Inventory only`.** No test, lint, build, typecheck, accessibility scanner or live scenario was run during this reporting task. Existing report/log pass totals do not establish that these exact current files pass. This report intentionally does not repeat earlier run totals as current acceptance.

Git identifies 35 changed/new test source files, zero deleted test files and no rename entries. Counts below are **statically found title declarations**, not expanded runtime cases: `test.each`, loops and templates can produce multiple cases. Source assertion coverage is not a pass result. Untracked files have no committed preimage, so test deletions between intermediate uncommitted iterations cannot be reconstructed reliably from Git.

| Test file | Type / source assertion signals | Baseline / HEAD / current title declarations | Added / removed titles vs HEAD | Status |
|---|---|---|---|---|
| [apps/e2e/compact-property-modals.spec.ts](apps/e2e/compact-property-modals.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 1 / 1 / 1 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/form-validation-layout.spec.ts](apps/e2e/form-validation-layout.spec.ts) | Playwright mock E2E; responsive harness | 1 / 1 / 1 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/hierarchy-workflows.spec.ts](apps/e2e/hierarchy-workflows.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 3 / 3 / 3 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/live/room-location.live.spec.ts](apps/e2e/live/room-location.live.spec.ts) | Live contract/mutation fixture; conditional environment gate | 0 / 0 / 3 | +3 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/e2e/properties-ui-consistency.spec.ts](apps/e2e/properties-ui-consistency.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 1 / 1 / 1 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/property-workflows.spec.ts](apps/e2e/property-workflows.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 1 / 1 / 1 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/quiet-hierarchy-create.spec.ts](apps/e2e/quiet-hierarchy-create.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 0 / 1 | +1 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/e2e/room-browsing.spec.ts](apps/e2e/room-browsing.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 1 / 1 | +0 / -0 | Not executed — Inventory only |
| [apps/e2e/room-quick-operations.spec.ts](apps/e2e/room-quick-operations.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 0 / 3 | +3 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/e2e/room-scope-navigation.spec.ts](apps/e2e/room-scope-navigation.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 0 / 1 | +1 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/e2e/room-workspace.spec.ts](apps/e2e/room-workspace.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 0 / 1 | +1 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/e2e/structure-explorer.spec.ts](apps/e2e/structure-explorer.spec.ts) | Playwright mock E2E; keyboard/focus/semantic assertions; responsive harness | 0 / 0 / 8 | +8 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/app/__tests__/hierarchy-acceptance.test.tsx](apps/src/app/__tests__/hierarchy-acceptance.test.tsx) | App integration / MSW; keyboard/focus/semantic assertions; request/command assertions | 16 / 16 / 16 | +0 / -0 | Not executed — Inventory only |
| [apps/src/app/__tests__/property-workflows.test.tsx](apps/src/app/__tests__/property-workflows.test.tsx) | App integration / MSW; keyboard/focus/semantic assertions; request/command assertions | 9 / 9 / 9 | +0 / -0 | Not executed — Inventory only |
| [apps/src/app/__tests__/room-quick-operations.test.tsx](apps/src/app/__tests__/room-quick-operations.test.tsx) | App integration / MSW; keyboard/focus/semantic assertions; request/command assertions | 0 / 0 / 18 | +18 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/app/__tests__/room-workflows.test.tsx](apps/src/app/__tests__/room-workflows.test.tsx) | App integration / MSW; request/command assertions | 0 / 7 / 7 | +0 / -0 | Not executed — Inventory only |
| [apps/src/app/__tests__/room-workspace.test.tsx](apps/src/app/__tests__/room-workspace.test.tsx) | App integration / MSW; keyboard/focus/semantic assertions; request/command assertions | 0 / 0 / 23 | +23 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/app/__tests__/router.test.tsx](apps/src/app/__tests__/router.test.tsx) | App integration / MSW | 8 / 8 / 8 | +0 / -0 | Not executed — Inventory only |
| [apps/src/components/ui/searchable-select/searchable-select.test.tsx](apps/src/components/ui/searchable-select/searchable-select.test.tsx) | Component/utility unit; keyboard/focus/semantic assertions; request/command assertions | 4 / 5 / 5 | +0 / -0 | Not executed — Inventory only |
| [apps/src/config/audit-navigation.test.ts](apps/src/config/audit-navigation.test.ts) | Component/utility unit | 6 / 6 / 8 | +2 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/api/room-contracts.test.ts](apps/src/features/properties/api/room-contracts.test.ts) | API/schema/mock contract | 0 / 3 / 10 | +7 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/api/room-queries.test.ts](apps/src/features/properties/api/room-queries.test.ts) | API/schema/mock contract; request/command assertions | 0 / 3 / 8 | +5 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/components/compact-room-grid.test.tsx](apps/src/features/properties/components/compact-room-grid.test.tsx) | Component/utility unit | 0 / 0 / 2 | +2 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/features/properties/components/hierarchy-filters.test.tsx](apps/src/features/properties/components/hierarchy-filters.test.tsx) | Component/utility unit | 6 / 6 / 7 | +1 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/hooks/use-room-filters.test.tsx](apps/src/features/properties/hooks/use-room-filters.test.tsx) | Hook/state or cache unit; keyboard/focus/semantic assertions | 0 / 0 / 6 | +6 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/features/properties/hooks/use-room-position.test.ts](apps/src/features/properties/hooks/use-room-position.test.ts) | Hook/state or cache unit | 0 / 0 / 2 | +2 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/features/properties/lib/property-navigation.test.ts](apps/src/features/properties/lib/property-navigation.test.ts) | Component/utility unit | 9 / 9 / 13 | +4 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/lib/room-list-scope.test.ts](apps/src/features/properties/lib/room-list-scope.test.ts) | Component/utility unit | 0 / 4 / 4 | +0 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/lib/room-navigation.test.ts](apps/src/features/properties/lib/room-navigation.test.ts) | Component/utility unit | 0 / 2 / 2 | +0 / -0 | Not executed — Inventory only |
| [apps/src/features/properties/lib/room-validation.test.ts](apps/src/features/properties/lib/room-validation.test.ts) | Component/utility unit | 0 / 0 / 3 | +3 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/features/properties/lib/room-workspace-transitions.test.ts](apps/src/features/properties/lib/room-workspace-transitions.test.ts) | Component/utility unit | 0 / 0 / 3 | +3 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/features/properties/lib/structure-search.test.ts](apps/src/features/properties/lib/structure-search.test.ts) | Component/utility unit | 0 / 0 / 8 | +8 / -0 (untracked; HEAD absent) | Not executed — Inventory only |
| [apps/src/lib/api-client.test.ts](apps/src/lib/api-client.test.ts) | API/schema/mock contract; request/command assertions | 5 / 7 / 7 | +0 / -0 | Not executed — Inventory only |
| [apps/src/lib/query-keys.test.ts](apps/src/lib/query-keys.test.ts) | Component/utility unit; request/command assertions | 8 / 8 / 13 | +5 / -0 | Not executed — Inventory only |
| [apps/src/testing/mocks/room-handlers.test.ts](apps/src/testing/mocks/room-handlers.test.ts) | API/schema/mock contract | 0 / 0 / 9 | +9 / -0 (untracked; HEAD absent) | Not executed — Inventory only |

### H1. Exact source test declarations and title deltas

The following is the per-file test traceability index. A removed title is an observed naming/declaration delta, not proof that all of its behavioral assertions disappeared: a renamed/recomposed test may cover the same behavior. Conversely an unchanged title can hide substantial assertion changes; inspect the C diff hunks.

#### `apps/e2e/compact-property-modals.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/compact-property-modals.spec.ts:18` — \`compact create dialogs preserve lists, focus and dismissal at ${width}px\`
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/form-validation-layout.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/form-validation-layout.spec.ts:4` — \`Building validation keeps inputs and dialog actions in place at ${width}px\`
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/hierarchy-workflows.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/hierarchy-workflows.spec.ts:31` — \`nested Building/Floor create, edit, lifecycle and list return at ${width}px\`
- `apps/e2e/hierarchy-workflows.spec.ts:221` — read-only hierarchy has facts and navigation without commands
- `apps/e2e/hierarchy-workflows.spec.ts:235` — hierarchy keyboard editing and discard remain accessible
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/live/room-location.live.spec.ts`

Conditional/explicit skip-call locations present in source: L60. This is not an observed runtime skip result; no environment values were inspected.
Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/live/room-location.live.spec.ts:36` — Room live prerequisites and runtime contract are explicit
- `apps/e2e/live/room-location.live.spec.ts:65` — server independent filtering, pagination, paired validation and explorer reads
- `apps/e2e/live/room-location.live.spec.ts:179` — independent creation, versioned editing and lifecycle use the real backend
Title deltas versus baseline: 3 added, 0 removed.
Title deltas versus HEAD: 3 added, 0 removed.

#### `apps/e2e/properties-ui-consistency.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/properties-ui-consistency.spec.ts:6` — \`Properties controls, breadcrumbs and nonmodal actions at ${width}px\`
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/property-workflows.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/property-workflows.spec.ts:19` — \`Property creation, edit and lifecycle at ${width}px\`
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/quiet-hierarchy-create.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/quiet-hierarchy-create.spec.ts:5` — \`Structure creation stays quiet and preserves open branches at ${width}px\`
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 1 added, 0 removed.

#### `apps/e2e/room-browsing.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/room-browsing.spec.ts:15` — \`Property tabs and scoped Building/Floor rooms at ${width}px\`
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/e2e/room-quick-operations.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/room-quick-operations.spec.ts:9` — \`dirty drawer dismissal and browser history guard at ${width}px\`
- `apps/e2e/room-quick-operations.spec.ts:42` — \`preview, embedded edit, lifecycle and focus return at ${width}px\`
- `apps/e2e/room-quick-operations.spec.ts:149` — \`consecutive creation keeps one dialog and exact defaults at ${width}px\`
Title deltas versus baseline: 3 added, 0 removed.
Title deltas versus HEAD: 3 added, 0 removed.

#### `apps/e2e/room-scope-navigation.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/room-scope-navigation.spec.ts:10` — \`full-width dropdown filters, chips and history at ${width}px\`
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 1 added, 0 removed.

#### `apps/e2e/room-workspace.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/room-workspace.spec.ts:5` — \`room detail return restores list position and filters at ${width}px\`
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 1 added, 0 removed.

#### `apps/e2e/structure-explorer.spec.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/e2e/structure-explorer.spec.ts:14` — \`multiple Buildings retain independent Floors, pagination and detail return at ${width}px\`
- `apps/e2e/structure-explorer.spec.ts:191` — \`Structure lazy browsing, independent pagination, detail return and contextual create at ${width}px\`
- `apps/e2e/structure-explorer.spec.ts:377` — \`Room creation layout, validation and scrolling at ${width}px\`
- `apps/e2e/structure-explorer.spec.ts:423` — embedded Floor creation retains one Sheet and restores Room draft focus
- `apps/e2e/structure-explorer.spec.ts:452` — progressive controls keep keyboard focus and bound large hierarchy reads at 1920px
- `apps/e2e/structure-explorer.spec.ts:544` — legacy anchor loads one page and prepends without replacing or shifting its visible tiles
- `apps/e2e/structure-explorer.spec.ts:616` — final polish keeps three-field Room and Add tiles equal and Floor tabs keyboard-accessible
- `apps/e2e/structure-explorer.spec.ts:736` — empty Buildings and filtered Floor misses present distinct actionable states
Title deltas versus baseline: 8 added, 0 removed.
Title deltas versus HEAD: 8 added, 0 removed.

#### `apps/src/app/__tests__/hierarchy-acceptance.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:105` — %s filters hide failed cached reads and detail links retain list context
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:213` — pending Building write blocks duplicate submit and dismissal until authoritative completion
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:248` — permission loss during Floor editing preserves the draft with one API notification and no write
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:278` — background %s refresh never overwrites draft or accepted revision
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:305` — committed Floor save with failed refetch shows one warning and never repeats the write
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:343` — server Floor order validation maps its wire field once and focuses the field
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:397` — $noun creation opens a modal and retains the filtered list after success
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:449` — $noun committed creation stays blocked without recovery controls or repeated writes
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:502` — $noun create command is absent for read-only actors
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:515` — Floor invalid integer/range inputs produce Vietnamese errors without writes
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:544` — $noun saving blocks modal dismissal and duplicate creation
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:597` — Floor creation remains committed without recovery controls when the parent detail refresh fails
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:644` — stable scoped authorization reads the actor once and invalid/no-op submits read neither authority nor write
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:668` — pending authority rejects a Property switch without adopting the old scope error
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:705` — mismatched fresh access revision rejects authority and cannot enable a command
- `apps/src/app/__tests__/hierarchy-acceptance.test.tsx:724` — %s deep link canonicalizes scope and renders the path target
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/app/__tests__/property-workflows.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/property-workflows.test.tsx:88` — invalid creation focuses the first field without a write; valid creation navigates to committed Property
- `apps/src/app/__tests__/property-workflows.test.tsx:121` — read-only actors see facts and Building rows without administration commands
- `apps/src/app/__tests__/property-workflows.test.tsx:136` — edit preserves immutable code and sends no semantic no-op write
- `apps/src/app/__tests__/property-workflows.test.tsx:163` — stale update keeps draft visible and disables resubmission
- `apps/src/app/__tests__/property-workflows.test.tsx:191` — lifecycle requires reason and confirmation; active descendants preserve the attempted reason
- `apps/src/app/__tests__/property-workflows.test.tsx:206` — successful lifecycle merges partial response without discarding Property facts
- `apps/src/app/__tests__/property-workflows.test.tsx:229` — malformed create response blocks duplicate submission without recovery actions
- `apps/src/app/__tests__/property-workflows.test.tsx:265` — committed edit with failed refresh stays recoverable without a second write
- `apps/src/app/__tests__/property-workflows.test.tsx:312` — closing and reopening a conflicted editor loads the latest revision
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/app/__tests__/room-quick-operations.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/room-quick-operations.test.tsx:96` — preview is addressable and closes through history without changing the list query
- `apps/src/app/__tests__/room-quick-operations.test.tsx:124` — invalid preview %s is local and recoverable
- `apps/src/app/__tests__/room-quick-operations.test.tsx:155` — pending room text commits atomically with preview and remains after direct close
- `apps/src/app/__tests__/room-quick-operations.test.tsx:172` — drawer editing and lifecycle reuse the versioned form and stay on the same URL
- `apps/src/app/__tests__/room-quick-operations.test.tsx:212` — dropdown scope selection commits the pending draft without a location sidebar
- `apps/src/app/__tests__/room-quick-operations.test.tsx:257` — successive creates retain defaults and reset identity without remounting the dialog
- `apps/src/app/__tests__/room-quick-operations.test.tsx:290` — continued create read recovery starts the next draft once and never repeats POST
- `apps/src/app/__tests__/room-quick-operations.test.tsx:326` — drawer dismissal discards a draft, while browser navigation keeps the existing guard
- `apps/src/app/__tests__/room-quick-operations.test.tsx:352` — a read-only preview has no mutation actions
- `apps/src/app/__tests__/room-quick-operations.test.tsx:367` — occupied previews do not offer a generic lifecycle status change
- `apps/src/app/__tests__/room-quick-operations.test.tsx:381` — continuation retains an explicitly cleared location instead of restoring the original scope
- `apps/src/app/__tests__/room-quick-operations.test.tsx:401` — a late detail response cannot replace another preview identity
- `apps/src/app/__tests__/room-quick-operations.test.tsx:439` — a stale embedded edit preserves its draft and blocks another write
- `apps/src/app/__tests__/room-quick-operations.test.tsx:468` — an uncertain create response never enables continuation or repeats its write
- `apps/src/app/__tests__/room-quick-operations.test.tsx:490` — history opening a preview dismisses an untouched creation overlay instead of stacking forms
- `apps/src/app/__tests__/room-quick-operations.test.tsx:512` — a direct preview closes with replace and retains its committed criteria
- `apps/src/app/__tests__/room-quick-operations.test.tsx:529` — double clicking continuation cannot create the submitted Room twice
- `apps/src/app/__tests__/room-quick-operations.test.tsx:563` — embedded Floor creation uses the same Sheet and preserves the Room edit draft
Title deltas versus baseline: 18 added, 0 removed.
Title deltas versus HEAD: 18 added, 0 removed.

#### `apps/src/app/__tests__/room-workflows.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/room-workflows.test.tsx:76` — read-only users browse embedded rooms without creation commands
- `apps/src/app/__tests__/room-workflows.test.tsx:89` — Room directory displays exact rent and links to a scoped detail
- `apps/src/app/__tests__/room-workflows.test.tsx:112` — contradictory Property scope blocks Room requests
- `apps/src/app/__tests__/room-workflows.test.tsx:133` — Room create rejects invalid inputs before any write
- `apps/src/app/__tests__/room-workflows.test.tsx:157` — Room lifecycle sends the fresh version and reason once
- `apps/src/app/__tests__/room-workflows.test.tsx:190` — creates a Room with exact rent and refreshes the directory
- `apps/src/app/__tests__/room-workflows.test.tsx:247` — stale Room edits keep the draft and block another write
Title deltas versus baseline: 7 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/app/__tests__/room-workspace.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/room-workspace.test.tsx:96` — open Buildings auto-select independently, retain Floors on collapse and restore through history
- `apps/src/app/__tests__/room-workspace.test.tsx:201` — a valid deep-linked Floor is preserved while a missing Floor recovers to the first displayed Floor
- `apps/src/app/__tests__/room-workspace.test.tsx:230` — simultaneously restored branches merge automatic selections and isolate server Floor filters
- `apps/src/app/__tests__/room-workspace.test.tsx:305` — Building-context creation rejects a missing Floor without losing the draft or sending POST
- `apps/src/app/__tests__/room-workspace.test.tsx:345` — Structure selections and searches use isolated URL state and browser history
- `apps/src/app/__tests__/room-workspace.test.tsx:405` — workspace creation uses applied location and retains URL after a filtered-out create
- `apps/src/app/__tests__/room-workspace.test.tsx:446` — Structure opens Floor Detail for versioned edit/lifecycle and preserves its return context
- `apps/src/app/__tests__/room-workspace.test.tsx:494` — committed create recovery retries reads without replaying its POST
- `apps/src/app/__tests__/room-workspace.test.tsx:533` — configuration pages open the scoped workspace instead of mounting room queries
- `apps/src/app/__tests__/room-workspace.test.tsx:562` — Structure keeps malformed legacy state local without changing Rooms criteria
- `apps/src/app/__tests__/room-workspace.test.tsx:577` — location choices load bounded pages on demand and retain options after a later-page failure
- `apps/src/app/__tests__/room-workspace.test.tsx:660` — explicit location modes preserve unrelated fields and require both selections
- `apps/src/app/__tests__/room-workspace.test.tsx:717` — a Building without Floors preserves the Room draft and offers no nested creation
- `apps/src/app/__tests__/room-workspace.test.tsx:737` — Structure hydrates a selected Building outside its filtered page and selects its first Floor
- `apps/src/app/__tests__/room-workspace.test.tsx:761` — Independent and Floor Rooms append independently without changing URL or replacing old tiles
- `apps/src/app/__tests__/room-workspace.test.tsx:806` — eligible Floor lookup filters on the server before paging past inactive Floors
- `apps/src/app/__tests__/room-workspace.test.tsx:835` — a late Floor Room response cannot appear under a newer selected Floor
- `apps/src/app/__tests__/room-workspace.test.tsx:906` — Structure incremental errors retain tiles, retry the same page and deduplicate overlapping pages
- `apps/src/app/__tests__/room-workspace.test.tsx:963` — legacy Structure pages map to one bounded anchor and explicitly load earlier records
- `apps/src/app/__tests__/room-workspace.test.tsx:1007` — Structure hides previously loaded tiles when a later page loses authorization
- `apps/src/app/__tests__/room-workspace.test.tsx:1042` — an actually empty Building hides Floor controls and Room grids for %s
- `apps/src/app/__tests__/room-workspace.test.tsx:1070` — a filtered Floor miss keeps reset available and is distinct from no Floors
- `apps/src/app/__tests__/room-workspace.test.tsx:1086` — pending and failed Floor reads never report an empty Building and recover in place
Title deltas versus baseline: 23 added, 0 removed.
Title deltas versus HEAD: 23 added, 0 removed.

#### `apps/src/app/__tests__/router.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/app/__tests__/router.test.tsx:12` — registers all P1 module entries from the route catalogue
- `apps/src/app/__tests__/router.test.tsx:58` — derives sidebar, mobile navigation, and breadcrumbs from one catalogue
- `apps/src/app/__tests__/router.test.tsx:71` — keeps Audit terminals under one lazy layout with their catalog metadata
- `apps/src/app/__tests__/router.test.tsx:94` — covers each navigation entry with one base page and keeps deferred entries unavailable
- `apps/src/app/__tests__/router.test.tsx:115` — declares the target page contract for %s without changing routing
- `apps/src/app/__tests__/router.test.tsx:150` — declares dedicated auth/recovery shells and the redirect exemption
- `apps/src/app/__tests__/router.test.tsx:170` — derives base titles and child URL prefixes from a renamed module
- `apps/src/app/__tests__/router.test.tsx:202` — lazy-loads the registered module for %s
Title deltas versus baseline: 0 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/components/ui/searchable-select/searchable-select.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/components/ui/searchable-select/searchable-select.test.tsx:15` — Escape closes a nested picker before its containing form dialog
- `apps/src/components/ui/searchable-select/searchable-select.test.tsx:38` — searches labels and keywords, selects by keyboard, and restores trigger focus
- `apps/src/components/ui/searchable-select/searchable-select.test.tsx:63` — multi-select preserves hidden choices, remains open, and skips disabled options
- `apps/src/components/ui/searchable-select/searchable-select.test.tsx:107` — shows distinct loading, empty and retry states without exposing an unresolved ID
- `apps/src/components/ui/searchable-select/searchable-select.test.tsx:131` — connects validation help and disables the trigger
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/config/audit-navigation.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/config/audit-navigation.test.ts:11` — workspace Audit returns retain validated state and reject unsafe or malformed intent
- `apps/src/config/audit-navigation.test.ts:25` — recent exact-resource intent supplies paired dates instead of requesting all history
- `apps/src/config/audit-navigation.test.ts:44` — round-trips an exact-resource history link and event with a safe contextual return
- `apps/src/config/audit-navigation.test.ts:62` — global links preserve exact workflow references without changing case
- `apps/src/config/audit-navigation.test.ts:73` — rejects invalid or ambiguous URL %s
- `apps/src/config/audit-navigation.test.ts:89` — discards unsafe return destination %s
- `apps/src/config/audit-navigation.test.ts:100` — return links and builder reject contradictory scope instead of repairing it
- `apps/src/config/audit-navigation.test.ts:113` — Audit returns preserve validated explorer state and reject mixed independent filters
Title deltas versus baseline: 2 added, 0 removed.
Title deltas versus HEAD: 2 added, 0 removed.

#### `apps/src/features/properties/api/room-contracts.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/api/room-contracts.test.ts:31` — preserves exact Int64 and rejects unsafe or out-of-range values
- `apps/src/features/properties/api/room-contracts.test.ts:40` — enforces exact area precision and hierarchy
- `apps/src/features/properties/api/room-contracts.test.ts:51` — validates scoped identities and requires enriched fields for reads
- `apps/src/features/properties/api/room-contracts.test.ts:89` — accepts paired locations across write/read boundaries: %j
- `apps/src/features/properties/api/room-contracts.test.ts:100` — rejects either unpaired location and focuses Floor: %j
- `apps/src/features/properties/api/room-contracts.test.ts:120` — rejects invalid IDs without clearing them: %s
- `apps/src/features/properties/api/room-contracts.test.ts:152` — omitted write locations clear both IDs, while response fields remain required
- `apps/src/features/properties/api/room-contracts.test.ts:176` — read filters stay independent and false canonicalizes to omission
- `apps/src/features/properties/api/room-contracts.test.ts:194` — independent-only rejects location filters on its own field: %j
- `apps/src/features/properties/api/room-contracts.test.ts:209` — API input requires a boolean, not %j
Title deltas versus baseline: 10 added, 0 removed.
Title deltas versus HEAD: 7 added, 0 removed.

#### `apps/src/features/properties/api/room-queries.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/api/room-queries.test.ts:37` — all Room adapters use scoped routes, exact amounts and expected payloads
- `apps/src/features/properties/api/room-queries.test.ts:83` — Room query keys participate in property cancellation and remain actor-scoped
- `apps/src/features/properties/api/room-queries.test.ts:96` — rejects a Room read from a different Property without leaking the payload
- `apps/src/features/properties/api/room-queries.test.ts:112` — serializes true and omits false using the same normalization as Room keys
- `apps/src/features/properties/api/room-queries.test.ts:142` — invalid list inputs never reach the transport: %j
- `apps/src/features/properties/api/room-queries.test.ts:161` — invalid writes never reach the transport: %j
- `apps/src/features/properties/api/room-queries.test.ts:187` — nil route identifiers cannot reach any Room transport
- `apps/src/features/properties/api/room-queries.test.ts:214` — invalid response locations reject the entire read, list and mutation: %j
Title deltas versus baseline: 8 added, 0 removed.
Title deltas versus HEAD: 5 added, 0 removed.

#### `apps/src/features/properties/components/compact-room-grid.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/components/compact-room-grid.test.tsx:29` — Structure tiles expose code, type and textual status without changing Detail navigation
- `apps/src/features/properties/components/compact-room-grid.test.tsx:62` — missing or whitespace type uses the existing neutral no-data convention
Title deltas versus baseline: 2 added, 0 removed.
Title deltas versus HEAD: 2 added, 0 removed.

#### `apps/src/features/properties/components/hierarchy-filters.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:37` — search drafts apply after 350ms of idle time and reset pagination
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:52` — IME composition never applies unfinished text
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:69` — status is immediate and preserves the pending search draft
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:81` — another hierarchy list cannot cancel an uncommitted search draft
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:112` — reset clears pending and applied filters and cancels stale work
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:123` — external navigation synchronizes the input and cancels a stale timer
- `apps/src/features/properties/components/hierarchy-filters.test.tsx:134` — Back and Forward synchronize drafts and cancel pending edits
Title deltas versus baseline: 1 added, 0 removed.
Title deltas versus HEAD: 1 added, 0 removed.

#### `apps/src/features/properties/hooks/use-room-filters.test.tsx`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:53` — a late composition end cannot overwrite %s
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:73` — pending valid text commits atomically and does not later close preview
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:87` — history navigation cancels an old composition without overwriting committed text
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:99` — a normal completed composition still applies after the existing debounce
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:114` — independent, hierarchy and clear-location changes commit atomically
- `apps/src/features/properties/hooks/use-room-filters.test.tsx:141` — clear all cancels drafts and removes criteria and location while retaining unrelated URL state
Title deltas versus baseline: 6 added, 0 removed.
Title deltas versus HEAD: 6 added, 0 removed.

#### `apps/src/features/properties/hooks/use-room-position.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/hooks/use-room-position.test.ts:5` — clears saved positions when the old session cache is removed outside the workspace
- `apps/src/features/properties/hooks/use-room-position.test.ts:18` — isolates query clients and ignores delayed removal of an earlier revision
Title deltas versus baseline: 2 added, 0 removed.
Title deltas versus HEAD: 2 added, 0 removed.

#### `apps/src/features/properties/lib/property-navigation.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/property-navigation.test.ts:12` — directory and creation are independent of remembered scope
- `apps/src/features/properties/lib/property-navigation.test.ts:20` — canonicalize missing scope but reject explicit mismatches before requests
- `apps/src/features/properties/lib/property-navigation.test.ts:36` — retain list return filters and reject external or cross-scope returns
- `apps/src/features/properties/lib/property-navigation.test.ts:50` — nested returns preserve only the immediate parent list and its query state
- `apps/src/features/properties/lib/property-navigation.test.ts:70` — nested identity comes only from the path; legacy query branch markers are rejected
- `apps/src/features/properties/lib/property-navigation.test.ts:89` — workspace modes and Structure parameters stay on the property route
- `apps/src/features/properties/lib/property-navigation.test.ts:113` — configuration room links retain criteria but reject conflicting scope
- `apps/src/features/properties/lib/property-navigation.test.ts:131` — Floor details and forms can return to their containing inline Structure list only
- `apps/src/features/properties/lib/property-navigation.test.ts:157` — Floor return accepts its open secondary branch while rejecting closed or malformed branch state
- `apps/src/features/properties/lib/property-navigation.test.ts:216` — parses $target with named identity and canonical scope
- `apps/src/features/properties/lib/property-navigation.test.ts:241` — rejects contradictory scope on $target
- `apps/src/features/properties/lib/property-navigation.test.ts:257` — rejects unsupported or malformed nested identity: %s
- `apps/src/features/properties/lib/property-navigation.test.ts:270` — keeps unrelated routes outside Property interpretation: %s
Title deltas versus baseline: 4 added, 0 removed.
Title deltas versus HEAD: 4 added, 0 removed.

#### `apps/src/features/properties/lib/room-list-scope.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/room-list-scope.test.ts:9` — Room filtering is independent from hierarchy filtering
- `apps/src/features/properties/lib/room-list-scope.test.ts:26` — route scope cannot be broadened by optional filters
- `apps/src/features/properties/lib/room-list-scope.test.ts:51` — duplicate and malformed criteria stay invalid; contradictory availability remains an AND query
- `apps/src/features/properties/lib/room-list-scope.test.ts:71` — legacy lists translate to Property tabs while preserving safe return destinations
Title deltas versus baseline: 4 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/features/properties/lib/room-navigation.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/room-navigation.test.ts:14` — Room routes preserve Property scope and filters while rejecting conflicting scope
- `apps/src/features/properties/lib/room-navigation.test.ts:43` — Audit returns only to the scoped Room detail
Title deltas versus baseline: 2 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/features/properties/lib/room-validation.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/room-validation.test.ts:3` — backend pair validation maps to an actionable Floor error
- `apps/src/features/properties/lib/room-validation.test.ts:11` — backend independent filter conflict keeps its filter identity
- `apps/src/features/properties/lib/room-validation.test.ts:23` — empty-ID errors keep their corresponding field instead of becoming pair errors
Title deltas versus baseline: 3 added, 0 removed.
Title deltas versus HEAD: 3 added, 0 removed.

#### `apps/src/features/properties/lib/room-workspace-transitions.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/room-workspace-transitions.test.ts:20` — retains a validated preview on an Audit round trip without allowing return chains
- `apps/src/features/properties/lib/room-workspace-transitions.test.ts:33` — preserves pagination for unchanged drafts and excludes preview from list identity
- `apps/src/features/properties/lib/room-workspace-transitions.test.ts:44` — allows validated previews only on the property Rooms workspace and safe returns
Title deltas versus baseline: 3 added, 0 removed.
Title deltas versus HEAD: 3 added, 0 removed.

#### `apps/src/features/properties/lib/structure-search.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/features/properties/lib/structure-search.test.ts:26` — multiple branches retain independent selections, filters and legacy return URLs
- `apps/src/features/properties/lib/structure-search.test.ts:70` — branch URL validation rejects malformed state: %s
- `apps/src/features/properties/lib/structure-search.test.ts:86` — old Structure aliases canonicalize without touching Room criteria or pagination
- `apps/src/features/properties/lib/structure-search.test.ts:106` — invalid Structure state is never silently repaired: %s
- `apps/src/features/properties/lib/structure-search.test.ts:119` — Building and Floor selections clear only dependent state
- `apps/src/features/properties/lib/structure-search.test.ts:139` — independent Room URL input is strict and cannot broaden fixed hierarchy scope
- `apps/src/features/properties/lib/structure-search.test.ts:164` — Structure return/Audit validation supports all new state and rejects contradictions
- `apps/src/features/properties/lib/structure-search.test.ts:180` — explicit explorer handoffs replace valid location filters but preserve other criteria
Title deltas versus baseline: 8 added, 0 removed.
Title deltas versus HEAD: 8 added, 0 removed.

#### `apps/src/lib/api-client.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/lib/api-client.test.ts:8` — lossless responses preserve numeric tokens and normalize error responses
- `apps/src/lib/api-client.test.ts:33` — lossless requests retain exact rent and retry with the same parser after authentication recovery
- `apps/src/lib/api-client.test.ts:60` — preserves rate-limit timing without retrying a command or refreshing the session
- `apps/src/lib/api-client.test.ts:83` — refreshes once and retries a protected request after a 401 response
- `apps/src/lib/api-client.test.ts:115` — notifies the session once when refresh cannot recover a 401 response
- `apps/src/lib/api-client.test.ts:140` — does not refresh a second time when the retried request is still unauthorized
- `apps/src/lib/api-client.test.ts:160` — does not attempt token recovery for %s
Title deltas versus baseline: 2 added, 0 removed.
Title deltas versus HEAD: 0 added, 0 removed.

#### `apps/src/lib/query-keys.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/lib/query-keys.test.ts:24` — Room false/omitted independent filters share a key without mutating input
- `apps/src/lib/query-keys.test.ts:38` — independent Room pages remain decoded, scoped, and refreshable across actor revisions
- `apps/src/lib/query-keys.test.ts:72` — Property cancellation aborts independent queries and hierarchy refresh invalidates their cache
- `apps/src/lib/query-keys.test.ts:112` — paged location caches remain scoped and participate in hierarchy refresh
- `apps/src/lib/query-keys.test.ts:144` — factories preserve released tuple ordering without caching command inputs
- `apps/src/lib/query-keys.test.ts:178` — ordinary refresh policies match revision and parents while authority refresh excludes other actors
- `apps/src/lib/query-keys.test.ts:292` — $name retains its exact tuple and matches only its actor/revision
- `apps/src/lib/query-keys.test.ts:310` — resource matching safely rejects malformed/unrelated key %#
- `apps/src/lib/query-keys.test.ts:338` — authority refresh includes old and unknown resources but rejects other actor identities
- `apps/src/lib/query-keys.test.ts:361` — profile refresh includes account lists and target user access across scopes, never member/roles/hierarchy
- `apps/src/lib/query-keys.test.ts:377` — hierarchy refresh preserves its Property/Building dependency sets and Header options
- `apps/src/lib/query-keys.test.ts:413` — Property cancellation and member-removal skip checks use named resource identities
- `apps/src/lib/query-keys.test.ts:433` — Structure infinite families isolate cache shapes and participate in actual cancellation and refresh
Title deltas versus baseline: 5 added, 0 removed.
Title deltas versus HEAD: 5 added, 0 removed.

#### `apps/src/testing/mocks/room-handlers.test.ts`

Current declarations (all **Not executed — Inventory only**):
- `apps/src/testing/mocks/room-handlers.test.ts:82` — independent filtering precedes totalCount and pagination within the Property
- `apps/src/testing/mocks/room-handlers.test.ts:104` — false and omission return all scoped Rooms, including located Rooms
- `apps/src/testing/mocks/room-handlers.test.ts:120` — Building-only and Floor-only list filters remain valid and combine with AND
- `apps/src/testing/mocks/room-handlers.test.ts:141` — contradictory independent filter reports the backend field: %s
- `apps/src/testing/mocks/room-handlers.test.ts:159` — malformed boolean binding returns safe generic validation: %s
- `apps/src/testing/mocks/room-handlers.test.ts:176` — invalid raw create/update does not mutate fixtures: $location
- `apps/src/testing/mocks/room-handlers.test.ts:203` — raw creation accepts both valid locations, including omitted independent IDs: %j
- `apps/src/testing/mocks/room-handlers.test.ts:219` — omitted update locations clear a valid pair
- `apps/src/testing/mocks/room-handlers.test.ts:229` — paired writes still validate ancestor membership and activity
Title deltas versus baseline: 9 added, 0 removed.
Title deltas versus HEAD: 9 added, 0 removed.

### H2. What source tests do and do not establish

- Contract tests exercise paired/null/default location schemas, nil identity rejection, response identity mismatch, rental precision and independent-filter normalization. They are substantive source tests, not evidence of deployed server/serializer/database behavior.
- Query-key tests exercise resource validation/refresh isolation and separate Structure shapes. Position tests exercise per-client/revision cache isolation. App/browser tests exercise late responses, revision/permission changes, scoped navigation, query read recovery and duplicate-write guards. Read their exact declarations above; coverage completeness is not inferred from file names.
- New responsive cases assert five always-visible fields, chip sizing/removal, server-paged dropdowns, history, independent/location exclusion and filter focus. Icon-action cases assert one eye button/tooltip and existing Quick View behavior; quiet-create cases assert data refresh, retained Detail actions and unchanged selection/URL.
- Modified legacy cases use updated labels/roles, visible Room-type filter disambiguation, per-item navigation after removal of success links, new first-Floor defaults and multiple-open expectations. These updates need review for accidental weakening of behavioral assertions.
- Accessibility evidence found is keyboard/focus/role/label/target/overflow assertions and simulated responsive layouts. No screen-reader certification or physical-device validation was performed. No fresh axe/accessibility result is claimed.
- No current live-backend, migration, database cleanup, production build, performance benchmark, native zoom or cross-browser execution result is established by this inventory. The source live test has an isolated-dataset/credential gate; those variables and credentials were not inspected.

### H3. Future verification commands (not executed here)

```text
yarn --cwd apps check-types
yarn --cwd apps lint
yarn --cwd apps check-boundaries
yarn --cwd apps build
yarn --cwd apps test:ci
yarn --cwd apps playwright test room-browsing room-workspace room-quick-operations room-scope-navigation structure-explorer quiet-hierarchy-create hierarchy-workflows compact-property-modals property-workflows --workers=2
```

Run live acceptance separately only with the intended isolated dataset and configured credentials; this report neither supplies credentials nor authorizes mutation of another environment. Historical evidence files remain useful as scenario/history pointers, not fresh pass claims.

## I. Change Impact & Review Priority Matrix

**Priority semantics:** High = shared infrastructure/contracts/authority/state-cache architecture/cross-module behavior; Medium = feature orchestration/forms/navigation with multiple dependencies; Low = local presentation or compatibility housekeeping. This is not defect severity.

| ID | Area / main change | Consumers | Review topic | Priority |
|---|---|---|---|---|
| R01 | Shared HTTP and numeric wire semantics; evidence and exact observation in G | All HTTP clients; Room adapter/schema consumers | Error normalization, refresh/cancellation parity, Int64/decimal forms and real server acceptance of quoted numeric writes. | High |
| R02 | Frontend/Backend contract and rollout; evidence and exact observation in G | Frontend Room reads/writes; separate Backend API/migration operators | Establish a versioned cross-repository contract and migration/data/runtime evidence before release; no deployed failure asserted. | High |
| R03 | Actor/revision and authority boundaries; evidence and exact observation in G | RoomWorkspace, Structure queries, direct Detail, Sheet and command forms | Cross-Property/actor/access-version switches during pending entry, reads, mutation completion and recovery; server authority remains required. | High |
| R04 | Shared cache classification and normalization; evidence and exact observation in G | Session cache boundary; Access/Users/Audit/Properties query consumers | Read-shape separation, refresh/cancel ownership, actor revision cleanup and unintended cross-feature invalidation. | High |
| R05 | Mutation completion/recovery state machine; evidence and exact observation in G | Room/Floor create/edit/lifecycle, consecutive creation, nested Edit Floor creation | Exactly-once writes/callbacks, failure after successful POST, authority changes during finish, stale versions and consecutive-reset defaults. | High |
| R06 | Branch URL serialization and fanout; evidence and exact observation in G | Structure branches, contextual return links, Audit workspace origins | URL/proxy/nested-return length, aggregate open-branch requests/memory, simultaneous updates and precedence under Back/Forward. No load optimization claimed. | High |
| R07 | Authorization loss during paged reads; evidence and exact observation in G | Location pickers, Structure grids, Session/Property context | Consistency of stale-label visibility after access loss and revision changes; inspect default query error/cache boundary interplay. A vulnerability is not established. | High |
| R08 | Shared picker/overlay compatibility; evidence and exact observation in G | All shared picker/dialog consumers, especially Access/Users/Room forms | Keyboard selection, IME, focus/scroll, Escape phases, touch and local/default consumers in Access and Users; declarations alone do not prove backward compatibility. | High |
| R09 | Cross-module return validation; evidence and exact observation in G | Audit origins and Property/Building/Floor/Room return links | Nested/external returns, duplicate keys, malicious branch JSON, route scope contradictions and legacy-link compatibility. | High |
| R16 | Live fixture and current acceptance; evidence and exact observation in G | Live fixture/operator; no environment execution in this inventory | Actual deployed schema/auth/cleanup/concurrency and environment readiness. Environment credentials were not read; old pass reports cannot close this gap. | High |
| R10 | Shared hierarchy filter defaults; evidence and exact observation in G | Property directory, Building/Floor configuration, Structure projections | Push/replace policy, pending text on pagination/status, two independent selectors and external/history synchronization. | Medium |
| R11 | Two restoration implementations; evidence and exact observation in G | Rooms/Structure workspaces, Quick View and Detail returns | Delayed reads/scroll lock, nested overlays, client cleanup, backward navigation and overlapping animation frames. Similarity is not a consolidation decision. | Medium |
| R12 | Paging termination and inferred library internals; evidence and exact observation in G | Hierarchy selectors and Structure Load More | Changing totals, empty/overlapping pages, retry direction, prepend order and library-version behavior; no throughput claim. | Medium |
| R13 | Large orchestration responsibility; evidence and exact observation in G | Property structure orchestration, Room forms and global key registry | Review readability, ownership boundaries and testability against the actual repository conventions; size alone does not mandate extraction. | Medium |
| R15 | Selected-detail pinning and repeated transforms; evidence and exact observation in G | Location controls, Floor selector and scoped option models | Identity ordering, duplicate IDs, stale selected labels, type precision and transform cost under many loaded pages. | Medium |
| R14 | Retained, statically unconsumed surfaces; evidence and exact observation in G | Dormant navigation and retained hook APIs/tests | Intentional compatibility versus obsolete interface, test coverage relevance and potential external/dynamic consumers. Do not delete during inventory. | Low |
| R17 | Local UI/feedback contracts; evidence and exact observation in G | Room table/cards, Structure tiles/creation, Detail UI | Verify user-facing distinctions, responsive affordances, accessible names, tooltip/target size and default selected-Floor behavior without broadening business scope. | Low |

## J. Open Questions & Evidence Gaps

1. **Feature ownership:** the selected integration commit is verifiable, but uncommitted change authorship/iteration boundaries are not. Confirm with the owner whether all current additions belong in the eventual review/PR. No unrelated earlier Audit/Access history is silently included.
2. **Authoritative release contract:** is the release target the committed snapshot, the current Backend working tree, or another deployed version? The snapshot omits independentOnly; current frontend paired schemas can reject Building-only records accepted by the earlier contract.
3. **Backend migration/data:** has the paired-location migration been applied, and do existing Building-only rows require a deliberate data policy? No database, migration execution or data cleanup was inspected.
4. **Wire numeric serialization:** frontend lossless parsing and quoted rental writes are source-confirmed; real server serializer acceptance, malformed/problem response handling and all decimal formats remain an acceptance question. No explicit Web NumberHandling configuration was located by the targeted source search; framework defaults were not treated as runtime proof.
5. **Authentication/authority races:** UI can() is a presentation gate, not server authority. Independently review pending actor/revision/Property switches through entry, query cancellation, commit and recovery. The source Backend has its own authorization pipeline, outside this report's full scope.
6. **URL/branch limits:** what maximum open-branch count and encoded/nested return length is supported by the actual browser/proxy/hosting stack? A 64k raw branch JSON bound is not a deployment-size guarantee or a request-fanout cap.
7. **Query/cache lifecycle:** validate the expanded shared resource recognition against real session/access revision invalidation and authorization-loss behavior, including later pages and stale cached labels. No memory or latency profile was collected.
8. **Restoration timing:** multiple requestAnimationFrame schedules, portal focus, scroll locks, POP versus local filter actions and provenance-based Close need fresh browser verification on the supported devices/browsers. Source tests do not certify assistive technology.
9. **Dormant interfaces:** are RoomScopeNavigation, selectLocation/clearLocation and lastCreatedHref retained intentionally for compatibility? Static absence of a consumer is not authorization to remove them.
10. **Historical documentation:** older plans and verification notes describe intermediate UI (single-selected Building, optional tree navigation, hidden filters, success links). Current source is the implementation authority; identify any current product contract that still needs its own documentation update during a later authorized task.
11. **Coverage:** no current test execution was performed. The source titles/assertions do not prove coverage of every concurrency, malformed-URL, cross-browser, screen-reader, high-volume or live-contract scenario. Missing targeted cases mentioned in G mean not identified by this inspection, not a categorical proof of absence.
12. **Dependency behavior:** the Popover pin and lossless-json addition are committed. Installed-package behavior, licensing/security assessment and compatibility across all existing shared consumers were not evaluated through a fresh install or runtime comparison.

### Implemented versus planned/unestablished scope

The changed production source establishes the workspace, independent/paired model, Structure, contextual forms, query pages, URL state and Quick View described in A–F. Plans are only supporting inputs. Bulk Room operations, saved views, tenant/occupancy integration, alternative Board/Grid browsing and server aggregates are **not established by this inspected change set**. This is not a claim that no such functionality exists elsewhere. Current Room response occupancy is nullable and the Backend endpoint description explicitly defers it.

## K. Independent Reviewer Handoff

### Start here

1. Read A/B and the source-hash manifest. Inspect both `59b0319 → 18a49ba` and `HEAD → workspace`, including all untracked files. A patch of only HEAD's tracked modifications omits most new workspaces/hooks and misses committed HTTP/dependency/context work.
2. Establish the frontend/backend release contract first (R01/R02): Room schemas/adapters, shared lossless HTTP, Backend endpoint/domain/validators and paired migration. Do not use the old OpenAPI snapshot alone.
3. Review shared key recognition and refresh ownership (R03–R05/R07): `query-keys.ts`, `room-query-filters.ts`, unchanged SessionCacheBoundary/react-query/operation-feedback integration, `usePropertyCommand`, `useRoomEditorEntry` and `useRoomForm`.
4. Review URL state/returns/restoration (R06/R09–R12): shared workspace schema, Structure projections/merge, Room text transitions, preview provenance, two restoration hooks and Audit allowlists. Trace one local filter action, one browser Back, one explicit Detail return and one stale async response end to end.
5. Review rendering/composition next: PropertyDetail delegation; multiple Building branches and Floor default selection; Room form completion/recovery; scoped configuration links; shared select/dialog/sheet APIs; table/card/tile actions. The C dossiers provide actual symbols, interfaces, imports and consumer paths.
6. Inspect H's full test source inventory and title deltas. Run fresh checks only in the intended review environment and label actual outcomes separately. Use an authorized isolated dataset for live mutation acceptance; no credentials or deployment approval are conveyed by this report.
7. Keep G/I as a review agenda, not a pre-approved refactor backlog. Validate hypotheses, record confirmed findings with source evidence, and propose any edits separately.

### Scope and handling guardrails

- Repository has substantial existing uncommitted and untracked work. Preserve it; do not reset/clean/checkout to obtain a baseline. Use `git show`/read-only diffs or a separately authorized review checkout.
- Only `BHMS_CODE_CHANGE_INVENTORY.md` was created/updated by this inventory task. It is intentionally not included in the 129 implementation/support paths or implementation hashes.
- Hashes bind the report to current source bytes; Git commits bind the baseline and intermediate checkpoint. If the workspace changes, regenerate/validate evidence rather than relying on stale line references.
- Do not infer deployability, current test success, optimized performance or server permission guarantees from source layout or historical pass notes. No source fix, architecture change, dependency install, Git rewrite or live request was performed.
