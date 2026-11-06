import * as React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslate } from '@/lib/i18n/instance';

import type { Capability } from '../api/access-contracts';
import { capabilityGroup, capabilityLabel } from '../lib/access-policy';
import {
  permissionGroupLabel,
  permissionGroups,
  permissionsInGroup,
  permissionModuleLabel,
} from '../lib/permission-groups';

export const RolePermissionMatrix = ({
  metadata,
  value,
  ceiling,
  locked = [],
  disabled = false,
  invalid,
  onChange,
}: {
  metadata: readonly Capability[];
  value: readonly string[];
  ceiling: readonly string[];
  locked?: readonly string[];
  disabled?: boolean;
  invalid?: boolean;
  onChange: (keys: string[]) => void;
}) => {
  const t = useTranslate();
  const groups = React.useMemo(() => permissionGroups(metadata), [metadata]);

  const [statusFilter, setStatusFilter] = React.useState<
    'all' | 'granted' | 'ungranted'
  >('all');
  const [query, setQuery] = React.useState('');
  const [showCodes, setShowCodes] = React.useState(false);
  const [collapsedMatches, setCollapsedMatches] = React.useState<Set<string>>(
    new Set(),
  );

  React.useEffect(() => {
    setCollapsedMatches(new Set());
  }, [query, statusFilter]);

  const initiallyOpen = React.useMemo(
    () =>
      new Set(
        groups.filter(
          (group, index) =>
            index === 0 ||
            metadata.some(
              (item) =>
                capabilityGroup(item.module) === group &&
                value.includes(item.key),
            ),
        ),
      ),
    [groups, metadata, value],
  );

  const [openGroups, setOpenGroups] =
    React.useState<Set<string>>(initiallyOpen);

  const groupSignature = groups.join('|');

  const initializedGroups = React.useRef('');

  React.useEffect(() => {
    if (groupSignature && initializedGroups.current !== groupSignature) {
      initializedGroups.current = groupSignature;
      setOpenGroups(initiallyOpen);
    }
  }, [groupSignature, initiallyOpen]);

  const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN');
  const isFiltering = Boolean(normalizedQuery) || statusFilter !== 'all';
  const filteredGroups = groups
    .map((group) => {
      const groupLabel = permissionGroupLabel(group, t);
      const modulesInGroup = [
        ...new Set(
          metadata
            .filter((item) => capabilityGroup(item.module) === group)
            .map((item) => item.module),
        ),
      ];
      const modules = modulesInGroup
        .map((module) => {
          const moduleLabel = permissionModuleLabel(module, t);
          const items = metadata.filter((item) => {
            if (item.module !== module) return false;
            const granted = value.includes(item.key);
            const statusMatches =
              statusFilter === 'all' ||
              (statusFilter === 'granted' ? granted : !granted);
            const permissionText = [capabilityLabel(item, t), item.key]
              .join(' ')
              .toLocaleLowerCase('vi-VN');
            const textMatches =
              !normalizedQuery ||
              groupLabel.toLocaleLowerCase('vi-VN').includes(normalizedQuery) ||
              moduleLabel
                .toLocaleLowerCase('vi-VN')
                .includes(normalizedQuery) ||
              permissionText.includes(normalizedQuery);

            return statusMatches && textMatches;
          });

          return { module, items };
        })
        .filter(({ items }) => items.length > 0);

      return { group, modules };
    })
    .filter(({ modules }) => modules.length > 0);
  const filteredCount = filteredGroups.reduce(
    (count, group) =>
      count +
      group.modules.reduce(
        (moduleCount, module) => moduleCount + module.items.length,
        0,
      ),
    0,
  );

  const toggle = (item: Capability, checked: boolean) =>
    onChange(
      checked
        ? [...new Set([...value, item.key])]
        : value.filter((key) => key !== item.key),
    );

  return (
    <section
      className="min-w-0 space-y-3"
      aria-label={t('access:roleCapabilities2')}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {filteredCount}
            {' ' + t('access:capabilities')}
          </span>
          <label
            htmlFor="role-show-codes"
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id="role-show-codes"
              checked={showCodes}
              onCheckedChange={(checked) => setShowCodes(checked === true)}
            />
            {t('access:showCapabilityCodes')}
          </label>
        </div>
        <div className="flex w-full flex-wrap items-end justify-end gap-2 sm:w-auto">
          <label
            htmlFor="role-permission-query"
            className="grid w-full gap-1.5 text-sm sm:w-72"
          >
            {t('access:searchByCapabilityNameOrCode')}
            <Input
              id="role-permission-query"
              className="w-full"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('access:exampleManageOrTenantManage')}
              aria-label={t('access:searchByCapabilityNameOrCode')}
            />
          </label>
          <label
            htmlFor="role-permission-status"
            className="grid w-full gap-1.5 text-sm sm:w-44"
          >
            {t('access:grantStatus')}
            <Select
              value={statusFilter}
              onValueChange={(next) =>
                setStatusFilter(next as typeof statusFilter)
              }
            >
              <SelectTrigger
                id="role-permission-status"
                className="w-full"
                aria-label={t('access:filterByGrantStatus')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t('access:allCapabilities')}
                </SelectItem>
                <SelectItem value="granted">{t('access:granted')}</SelectItem>
                <SelectItem value="ungranted">
                  {t('access:notGranted')}
                </SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
      </div>
      <div className="min-w-0 divide-y divide-border rounded-card border border-border bg-card">
        {filteredGroups.map(({ group, modules: filteredModules }) => {
          const selected = metadata.filter(
            (item) =>
              capabilityGroup(item.module) === group &&
              value.includes(item.key),
          ).length;
          const total = permissionsInGroup(metadata, group).length;

          return (
            <details
              key={group}
              open={
                isFiltering
                  ? !collapsedMatches.has(group)
                  : openGroups.has(group)
              }
              className="group min-w-0 px-4 first:rounded-t-card last:rounded-b-card"
            >
              <summary
                role="button"
                tabIndex={0}
                aria-expanded={
                  isFiltering
                    ? !collapsedMatches.has(group)
                    : openGroups.has(group)
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.currentTarget.click();
                  }
                }}
                onClick={(event) => {
                  event.preventDefault();
                  const update = isFiltering
                    ? setCollapsedMatches
                    : setOpenGroups;
                  update((previous) => {
                    const next = new Set(previous);
                    if (next.has(group)) next.delete(group);
                    else next.add(group);

                    return next;
                  });
                }}
                className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <svg
                    aria-hidden="true"
                    className="size-4 shrink-0 transition-transform group-open:rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m6 9 6 6 6-6"
                    />
                  </svg>
                  <h3 className="min-w-0 truncate font-semibold underline-offset-4 group-hover:underline">
                    {permissionGroupLabel(group, t)}
                  </h3>
                </span>
                <span className="shrink-0 rounded-supporting bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                  {selected}/{total}
                </span>
              </summary>
              <div className="divide-y divide-border pb-2">
                {filteredModules.map(({ module, items }) => (
                  <div
                    key={module}
                    role="group"
                    aria-labelledby={`role-module-${module}`}
                    className="grid min-w-0 gap-1 py-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3"
                  >
                    <span
                      id={`role-module-${module}`}
                      className="py-2 text-sm font-medium"
                    >
                      {permissionModuleLabel(module, t)}
                    </span>
                    <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1">
                      {items.map((item) => {
                        const granted = value.includes(item.key);
                        const blocked =
                          disabled ||
                          locked.includes(item.key) ||
                          (!ceiling.includes(item.key) && !granted);
                        const constraint = locked.includes(item.key)
                          ? t('access:protectedCapability')
                          : !ceiling.includes(item.key)
                            ? t('access:outsideEffectivePermissions')
                            : undefined;
                        const labelId = `role-capability-${item.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                        const keyId = `${labelId}-key`;

                        return (
                          <label
                            key={item.key}
                            className="flex min-h-11 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-control border border-transparent p-2 text-sm transition-colors hover:bg-secondary/60 has-[:disabled]:cursor-not-allowed"
                          >
                            <Checkbox
                              aria-invalid={invalid}
                              aria-labelledby={`role-module-${module} ${labelId} ${keyId}`}
                              aria-describedby={
                                [
                                  invalid
                                    ? 'role-capabilities-error'
                                    : undefined,
                                  constraint
                                    ? `${labelId}-constraint`
                                    : undefined,
                                ]
                                  .filter(Boolean)
                                  .join(' ') || undefined
                              }
                              checked={granted}
                              disabled={blocked}
                              onCheckedChange={(checked) =>
                                toggle(item, checked === true)
                              }
                            />
                            <span className="min-w-0 break-words">
                              <span id={labelId} className="block font-medium">
                                {capabilityLabel(item, t)}
                              </span>
                              <code
                                id={keyId}
                                className={
                                  showCodes
                                    ? 'block break-all text-xs text-muted-foreground'
                                    : 'sr-only'
                                }
                              >
                                {item.key}
                              </code>
                              {constraint && (
                                <span
                                  id={`${labelId}-constraint`}
                                  className="block text-xs text-muted-foreground"
                                >
                                  {constraint}
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
        {filteredCount === 0 && (
          <p className="rounded-card border border-border px-4 py-8 text-center text-sm text-muted-foreground">
            {t('access:noMatchingCapabilities')}
          </p>
        )}
      </div>
    </section>
  );
};
