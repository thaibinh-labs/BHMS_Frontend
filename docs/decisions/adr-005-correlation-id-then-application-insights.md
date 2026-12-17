# ADR-005 — Show the Correlation ID Now, Add Application Insights Later

**Status:** Accepted
**Date:** 2026-11-07

## Context

The app reports no errors anywhere. The error boundaries ignore the error, and the
`correlationId` that the API returns is never shown, so support can't trace a failure a user
reports. The candidates were Application Insights, Sentry, or showing only the correlation ID.

## Decision

Show the correlation ID in error states now. Add Application Insights once the app is hosted
on Azure and the resource exists, reading its connection string from an optional environment
value so nothing is sent when it is unset.

## Consequences

- Users can quote the correlation ID and support can find the backend logs for it.
- Reports carry the correlation ID, route and actor id, never tokens or form values.
- Adding Application Insights also adds its origin to the CSP `connect-src`.
