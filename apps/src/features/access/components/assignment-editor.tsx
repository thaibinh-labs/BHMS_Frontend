import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { type UseFormReturn } from 'react-hook-form';

import { Button, IconHoverUnderline } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SELECT_EMPTY_VALUE,
} from '@/components/ui/select';
import { accessKeys } from '@/features/access/api/access-keys';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';

import { accessApi } from '../api/access';
import type { Capability, UserAccessWrite } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { canAssignRole } from '../lib/access-policy';

import { AssignmentPermissions } from './assignment-permissions';
import { PropertyPicker } from './property-picker';

export const AssignmentEditor = ({
  form,
  index,
  disabled,
  metadata,
  onRemove,
}: {
  form: UseFormReturn<UserAccessWrite>;
  index: number;
  disabled: boolean;
  metadata: Capability[];
  onRemove: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useAccessScope();

  const assignment = form.watch(`assignments.${index}`);

  const roles = useQuery({
    queryKey: accessKeys.roles(actor, assignment.propertyId),
    queryFn: ({ signal }) => accessApi.roles(assignment.propertyId, signal),
    enabled: uuidSchema.safeParse(assignment.propertyId).success,
  });

  const role = roles.data?.find((item) => item.id === assignment.roleId);

  const setRole = (roleId: string) =>
    form.setValue(`assignments.${index}.roleId`, roleId, {
      shouldDirty: true,
      shouldValidate: true,
    });

  const fieldError = form.formState.errors.assignments?.[index];

  return (
    <fieldset
      disabled={disabled}
      className="relative min-w-0 rounded-card border p-card"
    >
      <legend className="max-w-full px-1 text-sm font-medium [overflow-wrap:anywhere]">
        {t('common:propertyValue', { v0: index + 1 })}
      </legend>
      <div className="absolute right-4 top-0">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="group text-destructive hover:bg-transparent hover:text-destructive active:text-destructive"
          aria-label={t('common:removePropertyValue', { v0: index + 1 })}
          disabled={disabled}
          onClick={onRemove}
        >
          <IconHoverUnderline>
            <Trash2 aria-hidden="true" className="size-4" />
          </IconHoverUnderline>
        </Button>
      </div>
      <div className="mt-3 grid min-w-0 gap-toolbar md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`field-assignments.${index}.propertyId`}
            className="block text-sm"
          >
            {t('common:property')}
          </label>
          <PropertyPicker
            id={`field-assignments.${index}.propertyId`}
            disabled={disabled}
            invalid={Boolean(fieldError?.propertyId)}
            describedBy={`assignment-property-error-${index}`}
            value={assignment.propertyId}
            onChange={(propertyId) => {
              form.setValue(
                `assignments.${index}`,
                { propertyId, roleId: '', extraCapabilities: [] },
                { shouldDirty: true },
              );
            }}
          />
          <FieldError
            id={`assignment-property-error-${index}`}
            message={fieldError?.propertyId?.message}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`field-assignments.${index}.roleId`}
            className="block text-sm"
          >
            {t('common:role')}
          </label>
          <Select
            value={assignment.roleId || SELECT_EMPTY_VALUE}
            onValueChange={(value) =>
              setRole(value === SELECT_EMPTY_VALUE ? '' : value)
            }
            disabled={disabled || !roles.data}
          >
            <SelectTrigger
              id={`field-assignments.${index}.roleId`}
              className="w-full"
              aria-describedby={`assignment-role-error-${index}`}
              aria-invalid={Boolean(fieldError?.roleId)}
            >
              <SelectValue placeholder={t('common:selectRole')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>
                {t('common:selectRole')}
              </SelectItem>
              {roles.data
                ?.filter(
                  (item) =>
                    canAssignRole(item, assignment.propertyId) ||
                    item.id === assignment.roleId,
                )
                .map((item) => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    disabled={!canAssignRole(item, assignment.propertyId)}
                  >
                    {item.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {roles.isError && (
            <p role="alert">
              {t('access:couldNotLoadRoles')}{' '}
              <Button
                type="button"
                variant="outline"
                onClick={() => void roles.refetch()}
              >
                {t('common:tryAgain')}
              </Button>
            </p>
          )}
          <FieldError
            id={`assignment-role-error-${index}`}
            message={fieldError?.roleId?.message}
          />
        </div>
      </div>
      <div className="mt-form">
        <AssignmentPermissions
          inherited={role?.capabilities ?? []}
          additional={assignment.extraCapabilities}
          metadata={metadata}
          ready={Boolean(role) && !roles.isError && !roles.isFetching}
          disabled={disabled}
          ceiling={metadata
            .filter((item) => item.propertyEligible)
            .map((item) => item.key)}
          fieldId={`field-assignments.${index}.extraCapabilities`}
          errorId={`assignment-grants-error-${index}`}
          error={fieldError?.extraCapabilities?.message}
          onChange={(keys) =>
            form.setValue(`assignments.${index}.extraCapabilities`, keys, {
              shouldDirty: true,
            })
          }
        />
      </div>
    </fieldset>
  );
};
