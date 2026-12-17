// @vitest-environment node
// A ratchet: these files still hold a text button without an icon or an `action`, mostly
// comboboxes, chips and pickers. The counts may only go down. A new button picks an `action`
// from `button-actions.tsx` or passes its own `icon`.
const sources = import.meta.glob<string>('/src/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const production = Object.entries(sources).filter(
  ([path]) => !/\.(test|stories)\.tsx$/.test(path),
);

const withoutIcon: Record<string, number> = {
  'app/shell/app-shell.tsx': 2,
  'components/layouts/page-action-bar.tsx': 1,
  'components/ui/date-time-picker/date-time-picker.tsx': 2,
  'components/ui/searchable-select/searchable-select.tsx': 2,
  'features/audit/components/audit-actor-picker.tsx': 3,
  'features/audit/components/audit-workspace.tsx': 4,
  'features/auth/components/login-form.tsx': 1,
  'features/billing/components/period-list.tsx': 1,
  'features/billing/components/service-detail.tsx': 3,
  'features/contracts/components/contract-create.tsx': 1,
  'features/contracts/components/contract-deposit.tsx': 1,
  'features/contracts/components/contract-files.tsx': 3,
  'features/contracts/components/contract-participants.tsx': 1,
  'features/contracts/components/contract-progress.tsx': 1,
  'features/contracts/components/contract-terms.tsx': 1,
  'features/contracts/components/participant-dialogs.tsx': 1,
  'components/data-display/record-picker-dialog.tsx': 2,
  'features/properties/rooms/components/room-filters.tsx': 1,
  'features/properties/rooms/components/room-preview-drawer.tsx': 2,
  'features/properties/rooms/components/room-scope-navigation.tsx': 1,
  'features/properties/shared/components/hierarchy-filters.tsx': 1,
  'features/properties/structure/components/property-structure-workspace.tsx': 1,
  'features/tenants/components/tenant-attachments.tsx': 3,
  'features/tenants/components/tenant-create.tsx': 1,
  'features/tenants/components/tenant-status-dialog.tsx': 1,
  'features/users/components/account-panel.tsx': 2,
  'features/users/components/property-picker.tsx': 4,
  'features/users/components/user-list.tsx': 1,
  'lib/auth.tsx': 1,
  'lib/unsaved-changes.tsx': 1,
  'testing/page-system-example.tsx': 1,
};

const rawButtons: Record<string, number> = {
  'components/data-display/table-action-button.tsx': 1,
  'components/ui/date-time-picker/date-time-picker.tsx': 1,
  'components/ui/notifications/notification.tsx': 1,
  'features/audit/components/audit-filters.tsx': 2,
  'features/audit/components/audit-resource-identity.tsx': 1,
  'features/contracts/components/contract-term-fields.tsx': 1,
  'components/data-display/picker-field.tsx': 1,
  'features/contracts/components/tenant-contracts-tab.tsx': 1,
  'features/tenants/components/tenant-detail.tsx': 1,
};

const countBy = (pattern: RegExp, skip?: RegExp) =>
  Object.fromEntries(
    production
      .map(
        ([path, source]) =>
          [
            path.replace('/src/', ''),
            [...source.matchAll(pattern)].filter(
              (match) => !skip || !skip.test(match[1] ?? ''),
            ).length,
          ] as const,
      )
      .filter(([, count]) => count > 0),
  );

const grown = (
  found: Record<string, number>,
  allowed: Record<string, number>,
) =>
  Object.entries(found).filter(([path, count]) => count > (allowed[path] ?? 0));

test('a text button carries an icon or an action from the shared list', () => {
  const found = countBy(
    /<Button\b([^>]*?(?:=>[^>]*?)*?)\/?>/g,
    /\baction=|\bicon=|asChild|size="icon"|variant="link"|variant="tertiary"/,
  );

  expect(grown(found, withoutIcon)).toEqual([]);
});

test('screens use Button, not a bare button element', () => {
  expect(grown(countBy(/<button\b/g), rawButtons)).toEqual([]);
});
