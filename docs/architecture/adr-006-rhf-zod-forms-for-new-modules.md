# ADR-006 — React Hook Form and Zod for New Module Forms

**Status:** Accepted
**Date:** 2026-11-07

## Context

The documented form standard is React Hook Form with Zod through `components/ui/form`. Only
Access and login use it. Properties and Users use `useState` with hand-written error
records. New modules need one standard.

## Decision

New module forms use React Hook Form with Zod through `components/ui/form`, submitted through
the module's command hook (ADR-004). Server field errors are mapped to form fields with an
explicit field map, never a regular expression. Existing `useState` forms stay as they are.

## Consequences

- A short recipe in `docs/architecture/forms.md` shows how a form joins its command hook.
- Existing forms change only when they are next reworked for another reason.
