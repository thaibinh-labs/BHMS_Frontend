# Page-system surface coverage manifest

Baseline refreshed: 2026-10-11 · Users checkpoint: `c0238ae` · Access checkpoint: `6deb486` · Scope: `apps/src`.

This reconciles section 8 of the [rollout plan](../archive/plans/page-system-plan.md) against the
current router, guards, editor modes and dialogs. Coverage is complete for PS-0;
SF-01 through SF-04 are **Done** with [Users verification](../evidence/page-system-users-verification.md);
SF-05 through SF-11 are **Done** with [Access verification](../evidence/page-system-access-verification.md).
SF-12 through SF-26 are **Done** with [remaining-surface verification](../evidence/page-system-remaining-verification.md).
All current surfaces are migrated; future examples and final cleanup remain pending. A group ID covers related branches; branch names below make
those destinations explicit without treating each confirmation as a new page.

## Routed surfaces

Every terminal `/app` path is registered once in
[page-catalog.ts](../../apps/src/app/page-catalog.ts) and passed through to
`handle.page` by the [router](../../apps/src/app/router.tsx). Navigation,
availability and authorization remain in
[route-catalog.ts](../../apps/src/app/route-catalog.ts). Current app routes consume PageShell at their declared widths. Users/Access also
consume the shared action/form foundations.
AccessPage composes the shared shell with validated back actions and scope metadata;
AccessFrame and EditorActions have no remaining consumers and were removed.
Audit, module entries and administration guard states use PageShell. Auth/recovery
retain their dedicated shells; legacy PageContainer stories/tests have migrated to PageShell.
See [foundation verification](../evidence/page-system-foundations-verification.md).

Base-page paths/default titles derive from the module route catalogue; child
segments and task titles are declared in the page catalogue, using the same owned
module prefix. SF/FP IDs below provide documentation traceability only and are
absent from runtime handles. The `sidebar`/`mobile` navigation placement parameter
is a separate concern and is unchanged.

| ID    | Current route / variant                                                          | Runtime owner and availability                                                                                                                                  | Target pattern / shell / width                                      | Migration |
| ----- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------- |
| SF-01 | `/app/users?scope=all`                                                           | [Users route](../../apps/src/app/routes/app/users.tsx), [UserList](../../apps/src/features/users/components/user-list.tsx); available, global account authority | list / app / fluid                                                  | PS-2 Done |
| SF-02 | `/app/users/new?scope=all`                                                       | [UserCreate](../../apps/src/features/users/components/user-create.tsx); available, three-stage atomic onboarding                                                  | wizard / app / wide                                               | PS-2 Done |
| SF-03 | `/app/users/:userId?scope=all`                                                   | [UserWorkspace](../../apps/src/app/users/user-workspace.tsx); read-first Account tab, bounded profile editing and security dialogs                    | detail / app / wide; default Account tab                            | PS-2 Done |
| SF-04 | `/app/users/:userId?scope=all&tab=access`                                        | [UserAccessPanel](../../apps/src/features/access/components/user-editor.tsx); mounted independent Access form, shared revision coordination                     | detail containing independent complex Access form / app / wide      | PS-2 Done |
| SF-05 | `/app/access?scope=all`, effective users tab                                     | [AccessList](../../apps/src/features/access/components/access-list.tsx); available, global access targets                                                       | list / app / fluid                                                  | PS-3 Done |
| SF-06 | `/app/access?propertyId=P`, effective users tab                                  | Same AccessList; available, P members                                                                                                                           | list / app / fluid                                                  | PS-3 Done |
| SF-07 | `/app/access` with `tab=roles` or capability-selected default; global or P scope | Same AccessList; available, shared or P role list                                                                                                               | list / app / fluid                                                  | PS-3 Done |
| SF-08 | `/app/access/users/:userId?scope=all`                                            | [UserEditor](../../apps/src/features/access/components/user-editor.tsx); available, global Access workflow                                                      | form / app / wide; shared SF-04 panel and sticky footer            | PS-3 Done |
| SF-09 | `/app/access/members/:userId?propertyId=P`                                       | [MemberEditor](../../apps/src/features/access/components/member-editor.tsx); available, delegated P workflow                                                    | form / app / wide                                                   | PS-3 Done |
| SF-10 | `/app/access/roles/new?propertyId=P`                                             | [RoleEditor](../../apps/src/features/access/components/role-editor.tsx); `roleId === 'new'` mode; route remains `access/roles/:roleId`                          | form / app / wide                                                   | PS-3 Done |
| SF-11 | `/app/access/roles/:roleId` with explicit scope                                  | Same RoleEditor; update/read-only modes; semantic revision baseline                                                                                             | form / app / wide; common sticky footer                             | PS-3 Done |
| SF-12 | `/app/audit` with global/P context                                               | [Audit route](../../apps/src/app/routes/app/audit.tsx); authorized history, explicit filters, actors, cursor navigation; canonical detail links and contextual history links                                         | list / app / fluid                                                  | A0-A5 frontend verified; A6 live acceptance blocked |
| SF-27 | `/app/audit/:eventId` with global/P context | Shared Audit layout and dedicated event detail; historical facts, changes, related history and validated list return | detail / app / wide | UI redesign; see current Audit evidence |
| SF-13 | `/app`                                                                           | [ModuleEntryRoute](../../apps/src/app/routes/app/module-entry.tsx); dashboard placeholder, unavailable                                                          | state / app / fluid; no dashboard activation                        | PS-4 Done |
| SF-14 | `/app/properties` | [PropertyList](../../apps/src/features/properties/property/components/property-list.tsx); available authenticated collection, independent of selected P | list / app / fluid | Property frontend done; live pending |
| SF-15 | `/app/tenants?propertyId=P` | [TenantList](../../apps/src/features/tenants/components/tenant-list.tsx); search by name, phone and (with `tenant.sensitive.read`) document number; criteria stay out of the URL | list / app / fluid | Checkpoint 3.1 mock verified; live pending |
| SF-28 | `/app/tenants/new?propertyId=P` | [TenantCreate](../../apps/src/features/tenants/components/tenant-create.tsx); RHF form, sensitive inputs only with `tenant.sensitive.read`, locked on an unknown outcome | form / app / narrow | Checkpoint 3.1 mock verified; live pending |
| SF-29 | `/app/tenants/:tenantId?propertyId=P` | [TenantDetail](../../apps/src/features/tenants/components/tenant-detail.tsx); profile only, unreadable fields left out | detail / app / wide | Checkpoint 3.1 mock verified; live pending |
| SF-30 | `/app/contracts?propertyId=P` | [ContractList](../../apps/src/features/contracts/components/contract-list.tsx); search by code, Room, status and start dates in the URL; the holder name filter (with `contract.manage`) stays out of the URL | list / app / fluid | Draft slice mock verified; live pending |
| SF-31 | `/app/contracts/new?propertyId=P` | [ContractCreate](../../apps/src/features/contracts/components/contract-create.tsx); RHF form with Room and Tenant pickers, locked on an unknown outcome | form / app / narrow | Draft slice mock verified; live pending |
| SF-32 | `/app/contracts/:contractId?propertyId=P` | [ContractDetail](../../apps/src/features/contracts/components/contract-detail.tsx); overview and terms tabs, submit for signature and back to draft | detail / app / wide | Draft slice mock verified; live pending |
| SF-33 | `/app/billing?propertyId=P` | [PeriodList](../../apps/src/features/billing/components/period-list.tsx); periods newest first, current work card, first-run steps, open dialog ([billing UI design](billing-ui-design.md)) | list / app / fluid | Periods slice mock verified; live pending |
| SF-34 | `/app/billing/periods/:periodId?propertyId=P` | [PeriodDetail](../../apps/src/features/billing/components/period-detail.tsx); period facts; tabs `chi-so` (reading sheet with batch save and correction) and `phi` (charges, blockers, quantities, finalizing a Contract or the period) | detail / app / wide | Charges slice mock verified; live pending |
| SF-37 | `/app/billing/services?propertyId=P` | [ServiceList](../../apps/src/features/billing/components/service-list.tsx); services with the price in effect this month, create dialog | list / app / fluid | Services slice mock verified; live pending |
| SF-35 | `/app/billing/meters?propertyId=P` | [MeterList](../../apps/src/features/billing/components/meter-list.tsx); Meters with their latest reading, URL filters, consecutive create dialog | list / app / fluid | Meters slice mock verified; live pending |
| SF-36 | `/app/billing/meters/:meterId?propertyId=P` | [MeterDetail](../../apps/src/features/billing/components/meter-detail.tsx); facts, replacement chain, reading history, edit, replace and stop dialogs | detail / app / wide | Meters slice mock verified; live pending |
| SF-38 | `/app/billing/services/:serviceId?propertyId=P` | [ServiceDetail](../../apps/src/features/billing/components/service-detail.tsx); price series and versions with their dialogs | detail / app / wide | Services slice mock verified; live pending |
| SF-18 | `/app/invoices`                                                                  | Same ModuleEntryRoute; invoice/payment/debt placeholder, unavailable                                                                                            | state / app / fluid                                                 | PS-4 Done |
| SF-19 | `/login`, including password-change/return query states                          | [Login route](../../apps/src/app/routes/auth/login.tsx), auth layout; login or authenticated redirect                                                           | form / dedicated auth / narrow; redirect branch has no page content | PS-4 Done |
| SF-21 | `*` catch-all, including unmatched `/app/...`                                    | [NotFoundRoute](../../apps/src/app/routes/not-found.tsx); standalone 404 outside AppRoot                                                                        | state / dedicated recovery / narrow                                 | PS-4 Done |
| SF-25 | `/`                                                                              | [LandingRoute](../../apps/src/app/routes/landing.tsx); redirect to login                                                                                        | no shell; explicit redirect exemption                               | PS-4 Done |

| ID | Current route / variant | Runtime owner and availability | Target pattern / shell / width | Migration |
| --- | --- | --- | --- | --- |
| SF-27 | `/app/properties/new` | PropertyCreate; global property.create, isolated creation with uncertain-result recovery | form / app / narrow | Frontend done; live pending |
| SF-28 | `/app/properties/:propertyId` | PropertyDetail; read-first facts, scoped Building list/create navigation, bounded edit and lifecycle dialogs | detail / app / wide | Frontend done; live pending |
| SF-29 | `/app/properties/:propertyId/buildings/new` and `.../buildings/:buildingId` | BuildingCreate/BuildingDetail; fixed P, immutable code, revisioned edit/lifecycle and scoped Floor list | form/detail / app / narrow/wide | Frontend verified; live pending |
| SF-30 | `/app/properties/:propertyId/buildings/:buildingId/floors/new` and `.../floors/:floorId` | FloorCreate/FloorDetail; fixed P/B, nullable order, revisioned edit/lifecycle and authorized ancestors | form/detail / app / narrow/wide | Frontend verified; live pending |

Property and hierarchy surfaces supersede SF-14's historical unavailable placeholder. See
[Property verification](../evidence/property-management-verification.md) and
[hierarchy acceptance](../evidence/hierarchy-frontend-acceptance.md).

There are 20 terminal app registrations and three standalone terminal routes.
`/app` also owns the AppRoot layout/protected parent; that parent is not a second
terminal page. The four placeholders remain unavailable; Tenant pages (SF-15, SF-28, SF-29) need a selected Property. Audit now provides
authorized history and event inspection; A0-A5 frontend acceptance passes; authenticated A6 is blocked on isolated fixtures. Users, Access and Property catalogue
entries are available, including Building/Floor workflows. Viewing an unavailable operational placeholder as an active
account does not establish effective Property access or release business features.

## Non-route states, branches and dialogs

| ID          | Source / entry                                                                                                           | Exhaustive branch or mode coverage                                                                                                                                                                                             | Destination / migration                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| SF-20       | [AppStartup](../../apps/src/app/startup.tsx)                                                                             | Initial/retry loading; initializer failure with retry/reload; ready renders children                                                                                                                                           | Dedicated recovery state; ready has no additional shell / PS-4                           |
| SF-20       | [ProtectedRoute](../../apps/src/lib/auth.tsx)                                                                            | Session loading before AppRoot; missing actor → login with return location; password-changed → login notice; actor → children                                                                                                  | Recovery loading; redirects exempt; authenticated branch uses app shell / PS-4           |
| SF-21       | [MainErrorFallback / RouteErrorFallback](../../apps/src/components/errors/main.tsx)                                      | Provider/render failure; AppRoot router failure; retry/reload controls                                                                                                                                                         | Dedicated recovery state because AppShell may not exist / PS-4                           |
| SF-22       | [AdministrationRoute](../../apps/src/app/routes/app/administration-route.tsx)                                            | Session loading; inactive/missing actor forbidden; contextual discovery error/retry; empty Property discovery; context not ready; capability denied; authorized children                                                       | One app page shell for guard states; authorized children own the sole page shell / PS-4  |
| SF-22       | [AppRouteGuard / ModuleEntryRoute](../../apps/src/app/routes/app/module-entry.tsx)                                       | Denied first; authorized unavailable; allowed available child; optional/required scope message                                                                                                                                 | State in enclosing app page; no duplicate heading/frame / PS-4                           |
| SF-01–SF-11 | Users/Access route and feature sources above                                                                             | Invalid target UUID; loading; missing record; denied or read-only editor; query/read failure and retry; successful result; empty/no-match/out-of-range list; mutation feedback, conflict and explicit reload where implemented | State within the owning pattern, not another page shell / PS-2 or PS-3                   |
| SF-23       | [OwnPasswordDialog](../../apps/src/features/users/components/own-password-dialog.tsx), entered from AppRoot account menu | Self-password form; confirmation mismatch/field errors; submitting; failure; success clears session/secrets; dirty close delegates to SF-24                                                                                    | Bounded dialog/form; independent of Property scope / PS-2 and PS-4                       |
| SF-23       | [AccountAction dialog](../../apps/src/features/users/components/account-action.tsx)                                      | Activate; deactivate; administrative password reset; reason/confirmation; pending lock; conflict/repair; dismiss with dirty draft                                                                                              | Bounded dialog/form; target revision and existing security rules / PS-2                  |
| SF-24       | MemberEditor + [ConfirmChange](../../apps/src/features/access/components/access-common.tsx)                              | Explicit membership removal; target/P identity; cancel/confirm; busy/denied                                                                                                                                                    | Confirmation dialog, separate from normal Save / PS-3                                    |
| SF-24       | RoleEditor + ConfirmChange                                                                                               | Active → inactive role confirmation and actual membership/grant effect; cancel/confirm; busy/denied; create/update/reactivate remain ordinary form modes                                                                       | Confirmation dialog + shared form footer / PS-3                                          |
| SF-24       | [UnsavedChangesProvider](../../apps/src/lib/unsaved-changes.tsx)                                                         | Route blocker; explicit guarded action; cancel/discard; after-dialog-close focus handoff; busy guards; native beforeunload path                                                                                                | Shared discard dialog; native browser leave warning remains browser-owned / PS-2 to PS-4 |

### Shell overlay coverage

| ID    | Sources                                                                                                                                                                                  | Branches                                                                                                                                           | Destination / migration                                                                                            |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| SF-26 | [AppShell](../../apps/src/app/shell/app-shell.tsx), [MobileNav](../../apps/src/app/shell/mobile-nav.tsx), [PropertySwitcher](../../apps/src/app/property-switcher.tsx) | Expanded/collapsed rail; mobile navigation sheet; account dropdown; Property select popup and fixed global Users scope; overlay close/focus return | Shell composition, not a terminal page; preserve one main and context policy / PS-1 foundations, PS-4 verified (EV-008) |

States in the SF-01–SF-11 row are the reconciliation categories across the group;
they are not a claim that every editor currently implements every recovery state.
Per-screen gaps remain implementation tasks. SF-26 explicitly adds the shell's
navigation sheet/menu/picker coverage, which was missing from the original table.
The protected-session loader and provider error fallback are now explicitly
included under SF-20/SF-21 rather than being implicit exceptions. There are 26 SF
destinations plus four future examples; PS-0 established coverage only; EV-006–EV-008 now record current migration evidence.

## Future pattern coverage

| ID    | Contract example only                                                             | Target                       | Owner / phase   |
| ----- | --------------------------------------------------------------------------------- | ---------------------------- | --------------- |
| FP-01 | Settings groups with independent saves/drafts/recovery                            | settings / app / wide        | Platform / PS-5 |
| FP-02 | Static content with safe rendering, semantic headings and long-document anchors   | content / app / prose        | Platform / PS-5 |
| FP-03 | Dashboard with scope/period slots, section states and accessible data alternative | dashboard / app / fluid      | Platform / PS-5 |
| FP-04 | Current-page bulk selection/configure/review/result, including partial outcome    | list extension / app / fluid | Platform / PS-5 |

These examples do not add routes, business APIs, aggregation logic or production
bulk writes. In particular, FP-03 does not change SF-13's unavailable status.

## Maintaining coverage

1. Add or update the SF/FP destination here and the plan's migration tracker.
2. For a terminal route, declare its target metadata in the page catalogue or the
   dedicated contracts. Preserve its module authorization owner and URL semantics.
3. For an internal branch/dialog, record the entry, shell owner and parent SF ID.
4. Track actual migration separately from coverage. Add evidence before changing
   a surface or phase to Done; see [PS-0 verification](../evidence/page-system-ps0-verification.md).


D3 follow-up, 2026-10-11: SF-04–SF-11 retain their existing page contracts and
PS migration status. Role lists add local name/activity filtering; Access editors
add inline feedback, unknown-key blocking and change previews. Protected Owner
is wholly read-only. No destination, runtime migration ID or authorization policy
is added. See [D3 verification](../evidence/administration-access-verification.md).

## Operational Room workspace update — 2026-10-29

Property detail now composes Rooms/Structure/Information modes using one PageShell.
RoomWorkspace owns the single Room list/query/create dialog. Structure provides Building
selection and Floor lists/forms inline in the original increment. The 2026-10-30 explorer
below supersedes that Structure implementation. Building/Floor detail
routes remain configuration destinations and expose scoped Room/Structure links instead
of embedded Room lists. Dedicated Room detail/create routes remain unchanged.

See [workspace verification](../evidence/room-workspace-verification.md) for executed checks.

Phase 3 adds optional disclosure navigation and a URL-addressable Room Sheet to this same
surface. Read/edit/lifecycle reuse one form/query pipeline; dedicated Room pages remain
destinations. Consecutive creation extends the existing workspace dialog. No new route,
business permission or downstream module is added. See [Phase 3 evidence](../evidence/room-workspace-phase-3-verification.md).

Flexible location, 2026-10-30: the existing Property Structure surface now composes Independent
Rooms, one expanded Building, an adaptive Floor selector and compact Room Detail links, with
separate server pagination. Existing create dialogs complete in place. Structure edit/lifecycle
actions move to existing Detail destinations; Rooms Quick View commands remain. Room forms add
explicit location modes and a draft-preserving Floor-create handoff within one modal surface.
There is no new route, permission or global store. See [P2–P6 evidence](../evidence/flexible-room-location-p2-p6-verification.md);
authenticated runtime release acceptance remains separate.

Minimal Structure refinement, 2026-10-30: the same Property Structure surface now uses
compact Room/Add tiles, underlined Floor navigation, quiet Building sections and explicit
progressive loading at every collection level. Existing paginated APIs back distinct
infinite-query families; no route or permission is added. Structure alone uses fluid width.
See [refinement evidence](../evidence/minimal-structure-refinement-verification.md).

Structure final polish, 2026-10-30: the same surface uses code/type/status tiles with
matching Add geometry, shared manual Floor Tabs, correct empty-versus-filtered states and
an opt-in compact Building filter toolbar. No new destination, permission or API is added.
See [final-polish evidence](../evidence/structure-explorer-final-polish-verification.md).
