import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Trash2 } from 'lucide-react';
import * as React from 'react';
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
import { uuidSchema } from '@/lib/api-contracts';
import { accessKeys } from '@/lib/query-keys';

import { accessApi } from '../api/access';
import type { Capability, UserAccessWrite } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { canAssignRole, resultingPermissions } from '../lib/access-policy';

import { PermissionPicker } from './access-common';
import { PermissionDetails } from './permission-details';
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
  const permissions = React.useRef<HTMLDetailsElement>(null);
  React.useLayoutEffect(() => {
    if (fieldError?.extraCapabilities && permissions.current)
      permissions.current.open = true;
  }, [fieldError?.extraCapabilities]);
  const effective = resultingPermissions(role, assignment.extraCapabilities);
  return (
    <fieldset
      disabled={disabled}
      className="relative min-w-0 rounded-card border p-card"
    >
      <legend className="max-w-full px-1 text-sm font-medium [overflow-wrap:anywhere]">
        Khu trọ {index + 1}
      </legend>
      <div className="absolute right-4 top-0">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="group text-destructive hover:bg-transparent hover:text-destructive active:text-destructive"
          aria-label={`Gỡ khu trọ ${index + 1}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <IconHoverUnderline>
            <Trash2 aria-hidden="true" className="size-4" />
          </IconHoverUnderline>
        </Button>
      </div>
      <div className="grid min-w-0 gap-toolbar md:grid-cols-2 mt-3">
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`field-assignments.${index}.propertyId`}
            className="block text-sm"
          >
            Khu trọ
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
            Vai trò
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
              <SelectValue placeholder="Chọn vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>Chọn vai trò</SelectItem>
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
              Không thể tải vai trò.{' '}
              <Button
                type="button"
                variant="outline"
                onClick={() => void roles.refetch()}
              >
                Thử lại
              </Button>
            </p>
          )}
          <FieldError
            id={`assignment-role-error-${index}`}
            message={fieldError?.roleId?.message}
          />
        </div>
      </div>
      <div className="mt-form space-y-3">
        <p className="text-right text-metadata text-muted-foreground">
          {role
            ? `Từ vai trò: ${new Set(role.capabilities).size} · Bổ sung: ${new Set(assignment.extraCapabilities).size} · Hiệu lực: ${effective.length}`
            : roles.isFetching
              ? 'Đang tải vai trò…'
              : 'Chọn vai trò hợp lệ để xem quyền'}
        </p>
        <PermissionDetails
          title="Quyền từ vai trò"
          keys={role?.capabilities ?? []}
          metadata={metadata}
        />
        <details
          ref={permissions}
          className="group min-w-0 rounded-control border"
        >
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-primary-active">
            <span>
              Quyền bổ sung ({new Set(assignment.extraCapabilities).size})
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 group-open:rotate-180"
            />
          </summary>
          <div className="border-t p-3">
            <div
              id={`field-assignments.${index}.extraCapabilities`}
              tabIndex={-1}
              role="group"
              aria-label="Quyền bổ sung"
              aria-describedby={`assignment-grants-error-${index}`}
            >
              <PermissionPicker
                invalid={Boolean(fieldError?.extraCapabilities)}
                describedBy={`assignment-grants-error-${index}`}
                metadata={metadata.filter((item) => item.propertyEligible)}
                value={assignment.extraCapabilities}
                baseline={role?.capabilities}
                additionalOnly
                ceiling={metadata
                  .filter((item) => item.propertyEligible)
                  .map((item) => item.key)}
                disabled={disabled || !role}
                onChange={(keys) =>
                  form.setValue(
                    `assignments.${index}.extraCapabilities`,
                    keys,
                    {
                      shouldDirty: true,
                    },
                  )
                }
              />
            </div>
            <FieldError
              id={`assignment-grants-error-${index}`}
              message={fieldError?.extraCapabilities?.message}
            />
          </div>
        </details>
      </div>
    </fieldset>
  );
};
