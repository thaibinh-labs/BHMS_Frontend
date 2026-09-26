# Shadcn UI Kit source inventory

## Policy

- Registry: `@shadcnuikit` → `https://shadcnuikit.com/r/{name}.json`.
- Only free registry items are eligible. Pro blocks and components are excluded.
- Registry code is copied project source, not a runtime dependency. Every item is reviewed for React 18, Tailwind CSS 3, existing Radix versions, semantic tokens, accessibility, and current public contracts before use.

## Adopted references

| Registry item | BHMS usage | Project-owned implementation |
| --- | --- | --- |
| `@shadcnuikit/avatar1` | Actor affordance in the authenticated shell | `src/components/ui/avatar.tsx` |
| `@shadcnuikit/alert1` | Mock-environment notice and safe login failure feedback | `src/components/ui/alert.tsx` |
| `@shadcnuikit/button1` | Existing shared button baseline | `src/components/ui/button/button.tsx` |
| `@shadcnuikit/input1` | Existing shared form input baseline | `src/components/ui/input.tsx` |
| `@shadcnuikit/spinner1` | Existing pending-state baseline | `src/components/ui/spinner/spinner.tsx` |
| `@shadcnuikit/breadcrumb4` | Route-aware page breadcrumb | `src/components/breadcrumb4.tsx` composed with `src/components/ui/breadcrumb.tsx` |

## Boundaries

The UI kit provides component references, not BHMS business policy. Session handling, capability-based navigation, PropertyScope availability, routes, redirect validation, API contracts, and feature-owned data display behavior remain outside `components/ui`.
