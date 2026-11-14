# BHMS state ownership

Keep state with its owner; do not duplicate authoritative data in global stores.

| State | Owner and adoption rule |
| --- | --- |
| Actor/global capabilities | SessionProvider; fresh session responses |
| Tokens | Token store; excluded from caches/feedback |
| Selected Property/effective access | PropertyContext; URL selection plus fresh actor/access validation |
| Records/directories | TanStack Query; actor/revision/descriptor keys. Global Users and Access directory views share the A01 directory key; Property-member lists stay scoped under Access. |
| Filters/paging/tab/return target | URL adapters/router; preserve debounce/IME and history |
| Drafts/accepted snapshots | Local editors, useFormChanges/useHierarchyDraft; committed writes or a newly opened editor |
| Unsaved/busy guards | UnsavedChangesProvider; coordinate sibling writes and dirty navigation |
| Command recovery | useOperationFeedback plus feature policy |
| Notifications | Shared Zustand store scoped to actor/revision |

## Cache and authority

Keys are `['actor', actorId, revision, descriptor, ...params]`; the descriptor names
module, resource and parents (`{ module: 'properties', resource: 'room', propertyId,
roomId }`). `lib/query-keys.ts` holds the shape and actor/revision/Property policies;
features own factories and resource policies in `api/<name>-keys.ts`. Ordinary
profile/hierarchy changes target affected resources; authorization changes retain
actor-wide refresh, excluding other actors. SessionCacheBoundary cancels/removes
old actor/revision data. Revisions are opaque: compare directly, never split or increment.

The Users list and global Access user tab share one A01 query identity built from
the acting actor, opaque access revision, and list input. Access's Property-member
query uses a distinct Property-scoped key and adapter. Profile refresh matching
targets the shared global directory identity; actor-wide Access and account
lifecycle refreshes include it through the same actor scope.

An explicit Property authority pass rejects pending actor changes, scope switches,
and mismatched revisions. It is not a persistent permission snapshot.

## Draft and command invariants

Background refetch never overwrites a draft. Compare semantic projections;
`acceptCommitted` follows authoritative success; `acceptReload` remains a local
baseline reset/adoption primitive. Keep account/Access drafts mounted across URL tabs;
stale siblings remain blocked until the editor is reopened or the page is refreshed.
Forms have no inline recovery/reload panels. Invalid/no-op submissions stay local and focus invalid fields.
Pending commands block duplicate submit/unsafe dismissal. Unknown outcomes block
replay; committed saves with failed refresh warn once and block further writes.
Reopen the editor or refresh the page to obtain current data. Credentials remain
transient local input and are cleared per workflow, never cached or included in feedback.

Idle modal dismissal is immediate through Cancel, X, Escape or outside click;
it does not invoke the unsaved-changes guard. Modal forms unmount/reset on close,
including secrets and visibility state. The shared FormDialog blocks exits while
saving and restores focus. Full-page editor navigation and context switches still
use UnsavedChangesProvider; explicit business confirmations remain separate.

`OperationalFilters` is a presentation primitive currently shown only in its
Storybook example. Its URL keys are not an Audit API or URL contract. Audit A2
owns separate draft/applied filters, actor lookup, and transient cursor traversal
against its released contract. Scope/revision changes discard that investigation;
results and cursors are not persisted or put into shareable URLs.

Lazy password loading can cancel and restore account-menu focus. Failed downloads
retry through page reload after the draft guard. See [ownership](module-boundaries.md),
[API coordination](api-layer.md), and [form contracts](../ui/operational-ui-contracts.md).

### Audit event inspection (A3/A4)

Event selection is path state (`/app/audit/:eventId`) and is excluded from the history
query fingerprint. A shared Audit route layout owns the transient investigation
above the list and detail pages through `AuditInvestigationProvider`. This is
feature workflow state; authentication remains in SessionProvider and current
Property authority remains in PropertyContext. Detail navigation retains visited
cursor batches, resolved actor names, list scroll, and the initiating link. Direct detail entry
loads detail and metadata without starting a list request; refreshing creates a new
transient investigation. Legacy `?eventId=` links redirect with replacement
navigation.
The detail page's validated list URL is separate from the originating resource's
validated `returnTo`. Scope switches from either page return to a clean Audit list.
Details fetch on open with actor/revision/Property/event keys, zero retention,
and no displayed cached snapshot during revalidation. Detail 401/403 hides the
whole investigation; 404 uses one neutral missing/inaccessible message.
Explicit recovery keeps evidence hidden while awaiting fresh actor/Property
authority, then reloads metadata and restarts traversal. Failed authority or
metadata recovery leaves the investigation blocked. Recovery results from an
unmounted investigation cannot restart its reads.
Resource/workflow drilldowns use all recorded history; actor activity uses seven
days. Contextual PageAction links retain the router's existing dirty/busy blocker.
Return destinations pass the shared Audit route validator.
