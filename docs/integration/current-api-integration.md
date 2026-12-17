# API integration

How the app talks to [BHMS_Backend](https://github.com/thaibinh-labs/BHMS_Backend). The backend
owns business rules and authorisation; its contracts are in that repository under
`docs/integration/`.

## Contract

- Calls go through `lib/api-client.ts`, and each feature parses responses with Zod in its `api/`
  folder.
- [openapi-2026-12-10.json](contracts/openapi-2026-12-10.json) is the OpenAPI snapshot that the
  adapter drift tests read, through `testing/openapi-contract.ts`. When the backend contract
  changes, replace the snapshot and update the import.
- Clients branch on the stable `code` of an error, never on its title or message.
- Invalid responses are rejected without copying their contents into errors.

## Session and Property context

The signed-in user supplies identity, the Owner flag and an access revision. The selected Property
supplies the role and its capabilities. Owners default to all Properties (`scope=all`); other
users work in one (`propertyId`). An explicit Property the user cannot access stays denied.

## Requests

- Reads retry one transient failure. Authorisation errors, business errors, invalid responses and
  cancellations do not retry.
- Writes never retry on their own, apart from one re-send after a session refresh on a 401.
- Changing Property cancels its pending requests. Signing out clears that user's cache.
- On a conflict, the draft stays until the user reloads and confirms discarding it.

## Verification

Mock-based tests check the app against the snapshot and the mock API. They say nothing about the
running backend. For that, see [live integration testing](live-integration-testing.md).
