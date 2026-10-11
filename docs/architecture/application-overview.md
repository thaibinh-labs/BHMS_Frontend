# BHMS frontend overview

The runnable frontend is `apps`: React, Vite, TypeScript, React Router,
TanStack Query, React Hook Form, Tailwind, and Radix primitives.

Current administration surfaces provide Users and Access workflows, including
global and Property-scoped access. Audit and other unavailable modules retain
explicit placeholder states. A route registration does not imply that its
business module is implemented.

Business rules and authorization follow the existing backend APIs and
BHMS specifications, including DEC-074. Page-system changes standardize
presentation and editing behavior without adding backend capabilities.

- [Application setup](../../apps/README.md)
- [Current API integration](../integration/current-api-integration.md)
- [Page-pattern handbook](../ui/page-pattern-handbook.md)
- [Implementation strategy](../implementation/plans/frontend-implementation-strategy.md)
- [Documentation index](../README.md)
