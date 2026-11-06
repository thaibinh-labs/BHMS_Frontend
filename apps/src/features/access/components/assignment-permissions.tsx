import { ChevronDown } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

import { FieldError } from '@/components/ui/form/field-error';
import { useTranslate } from '@/lib/i18n/instance';

import type { Capability } from '../api/access-contracts';

import { PermissionPicker } from './access-common';
import { PermissionDetails } from './permission-details';

/** Controlled presentation shared by assignment flows; authority stays with the caller. */
export const AssignmentPermissions = ({
  inherited,
  additional,
  metadata,
  ready,
  disabled = false,
  ceiling,
  fieldId,
  errorId,
  error,
  onChange,
}: {
  inherited: readonly string[];
  additional: readonly string[];
  metadata: readonly Capability[];
  ready: boolean;
  disabled?: boolean;
  ceiling: readonly string[];
  fieldId: string;
  errorId: string;
  error?: string;
  onChange: (keys: string[]) => void;
}) => {
  const t = useTranslate();

  const permissions = useRef<HTMLDetailsElement>(null);

  useLayoutEffect(() => {
    if (error && permissions.current) permissions.current.open = true;
  }, [error]);

  const roleKeys = [...new Set(inherited)];
  const additionalKeys = [...new Set(additional)];
  const effective = new Set([...roleKeys, ...additionalKeys]);
  const overlaps = additionalKeys.filter((key) => roleKeys.includes(key));

  return (
    <div className="min-w-0 space-y-3">
      <p className="text-metadata text-muted-foreground">
        {ready
          ? t('access:fromRoleValueExtraValueEffectiveValue', {
              v0: roleKeys.length,
              v1: additionalKeys.length,
              v2: effective.size,
            })
          : t('access:selectAValidRoleToViewPermissions')}
      </p>
      <PermissionDetails
        title={t('access:roleCapabilities')}
        keys={roleKeys}
        metadata={metadata}
      />
      <details
        ref={permissions}
        className="group min-w-0 rounded-control border"
      >
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-primary-active">
          <span>
            {t('access:extraCapabilities')}
            {additionalKeys.length})
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 group-open:rotate-180"
          />
        </summary>
        <div className="space-y-3 border-t p-3">
          <p className="text-sm text-muted-foreground">
            {t('access:addOnlyNecessaryCapabilitiesNotAlreadyGrantedByTheRole')}
          </p>
          {overlaps.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {overlaps.length}
              {' ' +
                t(
                  'access:extraCapabilitiesAlreadyGrantedByTheRoleRemovingAnExtra',
                )}
            </p>
          )}
          <div
            id={fieldId}
            tabIndex={-1}
            role="group"
            aria-label={t('common:extraCapabilities')}
            aria-describedby={errorId}
          >
            <PermissionPicker
              metadata={metadata.filter((item) => item.propertyEligible)}
              value={additionalKeys}
              baseline={roleKeys}
              additionalOnly
              ceiling={ceiling}
              disabled={disabled || !ready}
              invalid={Boolean(error)}
              describedBy={errorId}
              onChange={onChange}
            />
          </div>
          <FieldError id={errorId} message={error} />
        </div>
      </details>
    </div>
  );
};
