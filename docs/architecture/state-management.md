# BHMS state ownership

Keep state with its owner; do not duplicate authoritative data in global stores.

| State | Owner and adoption rule |
| --- | --- |
| Actor/global capabilities | SessionProvider; fresh session responses |
| Tokens | Token store; excluded from caches/feedback |
| Selected Property/effective access | PropertyContext; URL selection plus fresh actor/access validation |
| Records/directories | TanStack Query; actor/revision/resource/parent keys |
| Filters/paging/tab/return target | URL adapters/router; preserve debounce/IME and history |
| Drafts/accepted snapshots | Local editors, useFormChanges/useHierarchyDraft; explicit commit/reload |
| Unsaved/busy guards | UnsavedChangesProvider; coordinate sibling writes and dirty navigation |
| Command recovery | useOperationFeedback plus feature policy |
| Notifications | Shared Zustand store scoped to actor/revision |

## Cache and authority

`lib/query-keys.ts` supplies tuple factories and named refresh policies. Ordinary
profile/hierarchy changes target affected resources; authorization changes retain
actor-wide refresh, excluding other actors. SessionCacheBoundary cancels/removes
old actor/revision data. Revisions are opaque: compare directly, never split or increment.

An explicit Property authority pass rejects pending actor changes, scope switches,
and mismatched revisions. It is not a persistent permission snapshot.

## Draft and command invariants

Background refetch never overwrites a draft. Compare semantic projections;
`acceptCommitted` follows authoritative success and `acceptReload` follows explicit
reload. Keep account/Access drafts mounted across URL tabs; stale siblings require
explicit recovery. Invalid/no-op submissions stay local and focus invalid fields.
Pending commands block duplicate submit/unsafe dismissal. Unknown outcomes block
replay; committed saves with failed refresh offer reads only. Credentials remain
transient local input and are cleared per workflow, never cached or included in feedback.

Lazy password loading can cancel and restore account-menu focus. Failed downloads
retry through page reload after the draft guard. See [ownership](module-boundaries.md),
[API coordination](api-layer.md), and [form contracts](../ui/operational-ui-contracts.md).
