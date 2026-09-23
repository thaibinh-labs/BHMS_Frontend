# Foundation B / Gate B1 verification

## Scope

- Added the `apps/components.json` shadcn manifest using the existing Vite and `@/*` aliases.
- Added the missing shadcn-compatible operational primitives: Alert Dialog, Badge, Card, Checkbox, Input, Popover, Select, Separator, Sheet, Skeleton, Tabs, Textarea, and Tooltip.
- Retained the existing project-owned Button, Label, Dialog, Dropdown Menu, Table, and notification primitive while their active callers and B4/B5 migrations remain bounded to their owning gates.
- Added semantic CSS tokens for success, warning, information, focus ring, radius, operational spacing, typography, and elevation; the established canvas, surface, border, foreground, muted, primary, and destructive tokens remain the source of truth.
- Added a Storybook operational-state story with Vietnamese labels, destructive, disabled, and loading-adjacent state coverage.

## Verification

- `yarn check-types`
- `yarn lint`
- Focused Vitest dialog, drawer, and confirmation-dialog checks
- `yarn build-storybook`

## Deferred boundaries

- Form field wrappers and typed React Hook Form integration remain Gate B4 work.
- Feature-owned data table, filters, pagination, and status mapping remain Gate B5 work.
- Shell migration remains Gate B2 work.
