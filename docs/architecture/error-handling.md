# Error handling

Errors cross explicit boundaries: the HTTP client normalizes transport failures,
feature adapters validate successful response documents, and UI surfaces render
safe feedback with workflow-owned recovery.

## API failures

- `lib/api-client.ts` converts HTTP failures through `lib/api-error.ts` into the
  `ApiError` shape. Stable backend codes and status determine the error kind;
  correlation IDs and valid `Retry-After` values are retained when present.
- `components/states/ApiErrorState` and `components/ui/notifications` map the
  normalized kind to local copy. Notifications do not display raw Problem Details
  title/detail. Validation may show bounded field messages; response-validation
  failures use `invalid_response` without attaching the response body.
- API adapters use `parseContract` and feature-owned Zod schemas. A malformed
  response is an unexpected error; private response payloads are not copied into
  the error.
- Axios cancellation is ignored as a user-facing failure. Reads pass their
  AbortSignal through the adapter to the transport.

## Recovery and writes

Query surfaces provide retry where the owning screen supports it. Mutation
feedback is reported at the command boundary, not during render. Invalid/no-op
forms stay local. A committed write remains committed if refresh fails: report
the refresh failure and block further writes; never replay the write automatically.
Forms use notifications and field errors without inline recovery panels, reload buttons,
structure-inspection actions or manual retry-unlock controls. Conflicts preserve drafts;
reopen the editor or refresh the page to start with current data. Credential forms
clear secret fields at their workflow's defined completion or dismissal points.

Render and route error boundaries show a local fallback and reload/retry actions;
they do not render exception data. Keep business authorization and recovery policy
in the feature, with shared feedback mechanics in the UI/infrastructure layer.

See [API coordination](api-layer.md), [state ownership](state-management.md),
and the [testing strategy](../development/testing-strategy.md). Backend and specification
contracts remain authoritative for error codes and business outcomes.

## Localized presentation

Frontend copy follows the selected UI language. Server field errors retain their
response-language wording; client validation uses structured issues/message references.
Do not interpret message sentences to infer meaning. Generic guidance still uses stable
kind/code and never arbitrary Problem Details text. Language changes preserve drafts,
server errors and existing notifications, and do not replay requests. See
[frontend localization](frontend-localization.md).
