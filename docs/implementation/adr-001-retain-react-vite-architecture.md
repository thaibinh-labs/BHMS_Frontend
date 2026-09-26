# ADR-001 — Retain Existing React/Vite Architecture

**Status:** Accepted
**Date:** 2026-09-26

## Context

BHMS already has one runnable React 18, TypeScript, Vite application in
`apps`. It uses Yarn, React Router, TanStack Query, React Hook Form, Zod,
Tailwind, Radix-compatible primitives, MSW, Vitest, Storybook, and Playwright.
The immediate goal is a capability-aware operational UI foundation, validated
by the source-grounded MG-01 Create Property workflow.

Creating another application, adding a package manager, or extracting a shared
workspace would duplicate ownership before there is a confirmed consumer.

## Decision

Retain and evolve the existing `apps` React/Vite application and its Yarn
workflow. Keep foundation code in the current in-app layers: shared UI
primitives, operational composites, feature-owned UI, and application
composition. Do not introduce Next.js, SSR, a monorepo, or a versioned shared
UI package as Foundation v1 work.

## Consequences

- UI work must preserve the existing provider, router, test, Storybook, and
  mock infrastructure unless a named migration proves a replacement is needed.
- Shared components remain repository source, not a separately versioned
  package.
- The approved stack is recorded here; dependency additions still need a named
  workflow and adoption rationale.
- Reconsider this decision only when two independently deployable consumers
  require the same versioned package, or an approved platform migration changes
  that constraint.
