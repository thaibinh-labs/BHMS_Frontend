# Page-system shared foundations

Implemented: 2026-10-10. Shared APIs are available and all current production surfaces are migrated.
Synthetic future-pattern examples and adoption enforcement are implemented. See the [handbook](page-pattern-handbook.md)
for the design contract and [verification](../evidence/page-system-foundations-verification.md)
for evidence and limits.

## Composition and ownership

Import public components/types from `@/components/layouts`. `AppShell` owns main;
`PageShell` owns the page h1, document title, breadcrumbs, actions and content width.
`PageSection` adds h2/h3 sections, `EntitySummary` accepts identity/status/metadata
slots, and `PageContent` composes toolbar/results/pagination without fetching data.
Use `ContentActionBar` for feature-owned search/filter controls and resolved actions.
No shared component imports a feature adapter or establishes authorization.

```tsx
<PageShell
  title="Người dùng"
  breadcrumbs={[{ label: "BHMS", href: "/app" }, { label: "Người dùng" }]}
  contentWidth="fluid"
  actions={[
    {
      id: "create",
      kind: "link",
      label: "Tạo người dùng",
      to: "/app/users/new?scope=all",
      priority: "primary",
    },
  ]}
>
  <PageContent
    toolbar={<ContentActionBar controls={searchControls} />}
    pagination={pagination}
  >
    {results}
  </PageContent>
</PageShell>
```

`title` must be nonempty. Default h1 presentation is visually hidden; pass
`headingPresentation="compact"` for meaningful entity/task identity. Children
must not add another h1. Native div attributes are forwarded. Breadcrumbs preserve
every ancestor as a plain link and the current page as text. Long trails wrap
complete labels instead of collapsing into a button/menu or truncating the only name.
The `/app` root uses a Home icon with accessible name `Trang chủ` in both the
shared breadcrumb and its legacy compatibility counterpart.

`PagePattern`/`PageWidth` live in shared `page-types.ts`; the app page catalogue
imports those types. Module base paths/default titles still derive from the route
catalogue. Migration IDs remain documentation-only.

## Actions and measured overflow

`PageAction` is a discriminated link/command union with stable `id`, `label`,
optional `shortLabel`, `icon`, `priority`, `tone`, `placement`, `visible`, `disabledReason` and
`pending`. Features resolve these fields before rendering. A group may have no
primary; duplicate IDs or multiple visible primaries throw a contract error.
`shortLabel` affects direct visual text and its measurement only; full `label`
remains the accessible name and overflow text. Keep visible words in the full
name for voice-control matching. Shared `backToListAction(to)` and
`createPageAction({ id, label, to })` provide short text plus decorative icons.

`PageActionBar` measures its container and noninteractive label samples with
ResizeObserver. The measurement nodes are aria-hidden, unfocusable and clipped
to zero-sized bounds. The primary (or first eligible action) remains direct and
wraps when needed; one secondary can remain direct when measured widths plus the
overflow trigger fit. Explicit overflow placement is respected, declared order is
retained, and destructive menu runs have separators. Native links remain links.

Relocation renders one interactive action copy and moves focus to its new direct
control or the overflow trigger. Disabled menu commands remain keyboard-readable
with a visible reason and guard their selection handler. Disabled direct controls
have a separately focusable explanation. Pending names remain stable.

## Forms and sticky geometry

```tsx
<form id="profile-form" onSubmit={handleSubmit}>...</form>
<FormActionBar
  form="profile-form"
  unchanged={!changes.changed}
  pending={pending}
  disabledReason={blockedReason}
  onCancel={requestGuardedCancel}
/>
```

Omit `form` when the bar is inside its form. The bar is sticky by default, so
every create and edit page keeps Save in view; a sticky bar on a form that fits
the screen sits at its end like an inline one. Pass `placement="inline"` only
when the bar is inside a dialog footer, which is already pinned.
Use one action bar per active form; the component does not decide cancel/discard
policy. `submitLabel`, `cancelLabel` and `leading` support task-specific labels or
step navigation. Pending state disables both submit and cancel; unchanged updates
expose `Không có thay đổi`. Feature submit handlers still own pending/authority
guards and validation.

Sticky footers stay in normal document flow, reserving their measured full height.
ResizeObserver publishes the largest mounted sticky footer height to the shared
scroll inset, including wrapped rows and safe-area padding. Header/footer tokens
also drive scroll margins; the page frame brings an obscured focused control back
into view. Render only the active tab's footer; do not mount overlapping sticky
actions in hidden editors. Layering is form 30, shell 40, overlay 50, notifications 70.

## Semantic change comparison

`useFormChanges({ values, initialValues, project })` supports controlled forms.
`useRHFFormChanges(form, project)` subscribes to RHF values using the same baseline
contract. The feature projects editable values into plain serializable semantic
data: trim strings, sort/deduplicate arrays or ignore revisions only when those
transformations represent business equivalence. Generic comparison stabilizes
object keys and preserves array order. Unsupported/nonfinite values must be
normalized explicitly; they are not silently compared as equal.

```tsx
const changes = useRHFFormChanges(form, (values) => ({
  name: values.name.trim(),
}));
const submit = form.handleSubmit(
  changes.guardSubmit(async (values) => {
    const committed = await save(values);
    changes.acceptCommitted(committed);
    // Feature-owned reset is safe only if no newer draft was entered while pending.
  }),
);
```

`changed` controls update Save; `guardSubmit` checks the actual submitted values
against the current baseline so unchanged/reverted data performs zero writes.
Neither background props/refetch nor RHF `isDirty` replaces the baseline.
`acceptCommitted` and `acceptReload` accept authoritative values explicitly; these
operations never reset inputs or adopt revisions themselves. Features retain
draft/revision ownership, pending-edit preservation and stale-write recovery.
Create/status/password/removal commands use their own eligibility rules.

Mount a distinct editor identity when entity/scope changes, after the existing
navigation guard permits it. Do not reuse one baseline across unrelated entities.
The shared global `UserAccessPanel` now uses semantic comparison in both Users
detail and the legacy global editor. Member/Role editors use the feature-owned
`useAccessFormState` revision baseline with semantic permission-set comparison,
zero-write update guards, authoritative commit acceptance and explicit recovery.
Only pristine forms follow a newer read; dirty forms retain their accepted revision.
See [Users verification](../evidence/page-system-users-verification.md) and
[Access verification](../evidence/page-system-access-verification.md).

## Compatibility and examples

PageShell and PageBreadcrumb are the supported page composition primitives.
The PageContainer, Breadcrumb4, and SectionCard adapters have been removed after
migrating their final stories and tests. ESLint prohibits their imports without
compatibility exceptions. Route/generator/adoption enforcement is implemented.

Canonical Storybook: `Layouts/Page system` → Reference, NoPrimary, EmptyActions,
Pending, WidthModes. A Vite-only HTML fixture under `e2e/fixtures` mounts the same
synthetic example inside AppShell. It adds no product route, API or business data.
Settings/content/dashboard/bulk stories are synthetic future-pattern references; they do not enable unavailable business modules.

## Dedicated shells and dialogs

`RecoveryLayout` owns one main, a focused h1 and browser title for startup,
protected-session loading, 404 and full render/provider/router failures. It uses
no session, Property, Query or router context, so it works before providers exist.
Ordinary administration states stay inside AppShell and use one PageShell;
authorized children own their own shell. Root/authenticated-login redirects
render no content. AuthLayout keeps its existing 28rem login form width within
the narrow policy, its dedicated branding and one main/h1.

Security dialogs use DialogFooter, stable pending action labels and disabled
close controls. Actual dismissal/submit handlers retain pending and revision
guards; disabling the close icon is presentation only. Account dialogs identify
the target UUID and restore focus to the initiating control. ConfirmChange keeps
the safe Cancel focus; discard uses AlertDialogCancel for initial Stay focus.
Checking the lifecycle confirmation counts as a draft. No dialog owns a page
shell or adds a main/h1. See [verification](../evidence/page-system-remaining-verification.md).

Dialog and AlertDialog are pinned to the same Radix version, with one compatible
`aria-hidden` resolution, so nested focus scopes and hiding counters remain
shared across menu/dialog/discard transitions. See the dependency correction and
regression evidence in the remaining-surface verification record.
