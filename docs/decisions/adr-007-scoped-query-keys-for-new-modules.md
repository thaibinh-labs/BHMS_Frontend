# ADR-007 — Scoped Query Keys for New Modules

**Status:** Superseded on 2026-11-14 by the descriptor key scheme (see Update)
**Date:** 2026-11-07

## Context

Query keys are actor-scoped through `actorQueryKey` and `actorRefreshPolicy` in
`lib/query-keys.ts`. Property switches cancel and refresh queries by reading the Property
from known key shapes, which only covers the existing Users, Access and hierarchy keys. New
modules need their queries to join the same Property policies. The options were a scoped key
helper or a decoder each feature registers.

## Decision

Add `scopedQueryKey(actor, domain, { propertyId }, ...parts)`, which puts a scope object at a
fixed slot, and `moduleRefreshPolicy(actor, domain, propertyId?)`. `queryResource` reads the
Property from that slot for any domain it doesn't already know.

## Consequences

- New modules join Property policies without a registry.
- Existing keys and policies don't change.
- Tokens never go in query keys.

## Update (2026-11-14)

Every module, existing and new, now uses one key shape:
`['actor', actorId, revision, descriptor, ...params]`, where the descriptor is
`{ module, resource, propertyId?, ...parentIds }` and each module owns its factory in
`features/<name>/api/<name>-keys.ts`. `scopedQueryKey`, `queryResource` and `isAppQueryKey`
are removed. `moduleRefreshPolicy(actor, module, propertyId?)` and `propertyQueryPolicy` read
the descriptor, so new modules still join Property policies without a registry.
