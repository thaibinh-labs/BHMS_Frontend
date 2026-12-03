# Frontend localization

## Ownership

BHMS uses i18next and react-i18next with eight bundled JSON namespaces: common,
app, auth, validation, properties, users, access, and audit. Vietnamese is the
fallback/source catalog; English is complete. `lib/i18n/resources.ts` defines
namespace/key types and `i18next.d.ts` augments the library. No translation fetch,
backend-language database field, or additional language store is used.

One production instance owns language. `createAppI18n` provides isolated instances
for tests and Storybook; creating one does not replace the React default instance.
React consumers use `useTranslate`; non-React presentation helpers accept a typed
translator and default to the production translator. Catalog factories resolve
presentation at the call site instead of capturing a language during module import.
Shared localization cannot import feature implementations or HTTP/session adapters.

## Preference and requests

Selection uses valid explicit `bhms.ui.language` browser storage, then Vietnamese.
The browser language is not used. Regional variants normalize to `vi` or `en`. Formatting locales are `vi-VN` and `en-US`. Explicit choices persist across
logout. Storage failure does not prevent switching. Cross-tab synchronization and
account-level preferences are deferred. The login page and application header expose
an accessible language selector; `html.lang` is updated before initial rendering.

The shared HTTP factory reads a language getter for every dispatch, covering anonymous
login/refresh, authenticated calls, and existing authentication retries. Changing
language does not replay writes, invalidate authorization, alter business query keys,
or refetch all data. Existing server errors remain response-language snapshots until
corrected or replaced; in-flight responses are not reinterpreted.

The backend must support its documented header negotiation before frontend release.
Its default remains English when no supported header preference is available.

## Validation and feedback

Client schemas keep predicates, transforms, defaults, paths, and ordering. Standard
rules omit explicit prose. Custom refinements use typed `validationIssue` metadata;
this leaf helper imports no React, HTTP client, or initialized i18n instance.
`validation.ts` formats structured issues through a scoped Zod error map. RHF resolves
messages before issue metadata is discarded. Existing client errors reword on language
changes without submit/reset/focus; errors marked `server` remain unchanged. Manual
Access policy errors use semantic message keys as their RHF error type.

Controlled editors keep small message descriptors for client errors and string
snapshots for server errors. Descriptors contain message keys/constraint arguments,
not submitted values or credentials. Rendering resolves descriptors; error events
own first-invalid focus. Users onboarding preserves its draft-row field mapping.
Server fields are normalized and displayed as returned, without prose matching.
Generic API guidance still branches on kind/code, never arbitrary server title/detail.
Invalid response diagnostics stay invariant behind `invalid_response`.

Notifications translate when emitted and retain their original wording/lifetimes.
Actor scope, existing code/resource deduplication, retry handling, and ownership stay
with the current feedback layer. Do not re-emit notifications on language changes.

## Metadata, identity, and formatting

Route/page definitions store typed label/title keys. Render-time accessors supply
resolved strings to PageShell; router handles contain reference metadata. Neither the
router nor QueryClient is recreated for language changes. Audit return focus uses
stable event/action identity plus href; accessible text is presentation only.
TimeWheel passes its intended label directly to the picker.

Intl formats display values. Integer VND rent uses BigInt, never Number. Currency
remains VND; editable numeric strings and payload serialization remain canonical.
Audit stays in Asia/Ho_Chi_Minh and its UTC/offset/filter boundary behavior is unchanged.
Dates are shown as `dd/MM/yyyy` and instants as `dd/MM/yyyy HH:mm` (owner decision,
2026-12-02) in every language, through `formatDay` and `formatInstant` in
`lib/i18n/format.ts`; features do not build their own date formats.
Calendar week layout, technical numeric clock extraction, and date selection mechanics
are preserved. Search normalization and stored names are not translated.

Known Audit codes have client labels. Backend neutral fallback labels and recorded,
masked evidence stay intact. No audit payload or user-authored text is translated.

## Adding copy or languages

Add complete contextual messages to the owning namespace in both language catalogs.
Use typed keys and preserve interpolation names. Translate complete sentences instead
of deriving grammar from lowercased labels. Add locale-specific plural forms as needed;
English requires one/other while Vietnamese requires other. Run catalog integrity,
form switching, HTTP, precision, workflow, type/lint/boundary, build, and browser checks.
Keep test defaults deterministic and use explicit instances for localized presentation.
Development-only demo credentials remain in compile-time development branches, outside
bundled catalogs. Catalog loading/extraction services and namespace splitting are deferred.

See [verification](../evidence/frontend-localization-verification.md) for executed checks
and the separation between local/mock acceptance and live/deployment evidence.
