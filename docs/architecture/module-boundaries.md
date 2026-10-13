# Frontend module boundaries

The application owns route composition and workflows that combine features.
Shared components present data supplied by their consumers. Features own business
workflows, API adapters, validation, and feature-specific controls.

| Owner | Responsibility | Source |
| --- | --- | --- |
| Application shell | Connected navigation, session actions, and shell presentation | [`app/shell`](../../apps/src/app/shell/app-shell.tsx) |
| Application Users workspace | Compose Account and Access panels; coordinate target revision, mounted drafts, tab navigation, and sibling busy state | [`user-workspace.tsx`](../../apps/src/app/users/user-workspace.tsx) |
| Shared states | Render pending/error/retry state without querying data or owning authority | [`QueryState`](../../apps/src/components/states/query-state.tsx) |
| Users | Global account directory and account commands | [`usersApi`](../../apps/src/features/users/api/users.ts) |
| Access | Roles, permissions, assignments, and delegated member editing | [`accessApi`](../../apps/src/features/access/api/access.ts) |
| Properties | Property hierarchy reads and commands | [`properties API`](../../apps/src/features/properties/api/properties.ts) |

Only these cross-feature directions are permitted:

| Consumer | Provider interface | Available operations |
| --- | --- | --- |
| Access | [`properties/access-reads.ts`](../../apps/src/features/properties/access-reads.ts) | `getProperties`, `getProperty`, `getPropertyAccess` |
| Users onboarding | [`access/onboarding.ts`](../../apps/src/features/access/onboarding.ts) | `getOnboardingRoles`, `PermissionPicker`, `PropertyPicker`, `localCapabilityMetadata` |

Do not export mutation adapters or an entire feature barrel through a collaboration
interface. Additions require a concrete workflow need and boundary-check coverage.
Properties cannot import Access. Users must not import Access implementation files.
The global Users list uses `usersApi.list`; Access retains its existing directory
adapter for standalone and delegated Access routes.

Application composition may import feature implementations. Features must not
import application code. Production shared `components`, `config`, `hooks`, `lib`,
and `utils` must not import application or feature code. Presentation components
must not import the API client or query coordinator. These restrictions apply to
relative paths, aliases, re-exports, and literal dynamic imports.

Tests, stories, and `src/testing` explicitly compose layers for verification and
are exempt from restricted-path zones. They still use the regular parsing,
resolution, cycle, and other applicable lint checks. Avoid using those files as
production collaboration interfaces. Production features and shared folders cannot
import `src/testing`; development startup and application test hosts remain explicit.

Run from the repository root:

```powershell
yarn lint
yarn --cwd apps check-boundaries
yarn check-types
yarn test:ci
```

[`architecture-boundaries.cjs`](../../apps/architecture-boundaries.cjs) generates
closed-by-default feature-pair zones from the current feature directories.
[`ESLint`](../../apps/.eslintrc.cjs) applies them during normal lint and retains
cycle detection. The separate Node check exercises both rejected and legal imports;
it is deliberately named `.check.cjs` to avoid Vitest collection. CI runs the
boundary check explicitly after lint.

The shell story is now `application-shell--contextual-shell`; shared page-frame
stories retain their existing IDs. Route URLs and route/page catalog responsibilities
are unchanged. Legacy Access entry points remain supported.


## Form and editor ownership

- Properties command and URL-filter behavior lives in `features/properties/hooks`.
  `useHierarchyDraft` owns accepted snapshots, semantic changes, lifecycle input,
  and committed creation state. Building/Floor forms supply projections and retain
  their own schema parsing, parent checks, activity rules, endpoints, and versions.
  Only explicit reload and authoritative commit adopt values; background reads do not.
- Access controllers live in `features/access/hooks`; the role permission matrix
  and user assignment editor remain Access presentation. `lib/permission-groups`
  supplies common grouping and labels without owning grant/ceiling policy.
- Users owns onboarding command coordination and secret clearing. Step and assignment
  components render the existing atomic account-creation workflow.
- Shared `components/ui/form/input-field` connects unique label/input/error/description
  IDs and forwards the input ref for RHF. Domain adapters supply error wording.
  `lib/form-feedback` owns field-path normalization and first-invalid focus; callers
  retain their inline-only versus API notification policy.

The extraction preserves feature policy; current authority/cache coordination is documented below.

## Authority and cache ownership

Shared `lib/query-keys.ts` owns actor keys and Users/Access/hierarchy factories.
Ordinary profile/hierarchy refresh policies match actor, revision, and affected
resources/parents. Access, onboarding, and account lifecycle retain conservative
actor-wide refresh. Old actor/revision reads are cancelled/removed; revisions are
opaque, not parsed strings. `PropertyContext.revalidateAuthority()` returns one
fresh actor/access pair and rejects obsolete scope/revision results. See the [API guide](api-layer.md).

## New-module checklist

- [ ] Identify released routes, schemas, capabilities, scope, and evidence; record
      missing contracts explicitly rather than creating speculative endpoints.
- [ ] Choose the owning feature and reuse current page/form/state primitives;
      keep presentation, workflow policy, and transport responsibilities clear.
- [ ] Compose cross-feature workflows in `app`; use only documented narrow
      collaboration interfaces. Run lint and boundary checks for the new folder.
- [ ] Register navigation/authorization in route-catalog and terminal presentation
      in page-catalog; use lazy routes with recovery and a semantic PageShell title.
- [ ] Add scoped query factories/policies; pass cancellation signals and preserve
      actor, opaque revision, resource, and parent identity in reads/refreshes.
- [ ] Select global versus scoped authority explicitly; verify it freshly before
      writes without duplicate reads or persistent permission snapshots.
- [ ] Reuse semantic draft snapshots, no-op/inline validation/focus, busy dismissal
      guards, explicit conflict reload, and committed-success/read-only recovery.
- [ ] Use shared feedback once; exclude secrets from keys/caches/notifications and
      retain workflow-specific credential clearing.
- [ ] Cover invalid/no-op/duplicate writes, scope/revision races, parent identity,
      refresh failure, draft preservation, keyboard/focus, and responsive layout.
- [ ] Run local gates, affected browser/Storybook checks, and production-artifact
      checks; record actual CI/live/hosting evidence separately.
- [ ] Update guidance/contracts/traceability and dated evidence. Preserve unrelated
      edits; keep commits concrete and implementation-focused.
