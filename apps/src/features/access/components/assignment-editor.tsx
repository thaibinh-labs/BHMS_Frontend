import { useQuery } from '@tanstack/react-query';
import { type UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { uuidSchema } from '@/lib/api-contracts';
import { accessKeys } from '@/lib/query-keys';

import type {
  Capability,
  UserAccessWrite,
} from '../api/access-contracts';

import { accessApi } from '../api/access';
import { useAccessScope } from '../hooks/use-access-scope';
import { canAssignRole, resultingPermissions } from '../lib/access-policy';

import { PermissionPicker, PermissionPreview } from './access-common';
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
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-3 rounded-card border p-4"
    >
      <legend className="px-1 text-sm font-medium">Khu trọ {index + 1}</legend>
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
      <label
        htmlFor={`field-assignments.${index}.roleId`}
        className="block text-sm"
      >
        Vai trò
      </label>
      <select
        id={`field-assignments.${index}.roleId`}
        disabled={disabled || !roles.data}
        className="min-h-11 w-full min-w-0 max-w-xl rounded-control border border-input bg-input-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        value={assignment.roleId}
        onChange={(event) => setRole(event.target.value)}
        aria-describedby={`assignment-role-error-${index}`}
        aria-invalid={Boolean(fieldError?.roleId)}
      >
        <option value="">Chọn vai trò</option>
        {roles.data
          ?.filter(
            (item) =>
              canAssignRole(item, assignment.propertyId) ||
              item.id === assignment.roleId,
          )
          .map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={!canAssignRole(item, assignment.propertyId)}
            >
              {item.name}
            </option>
          ))}
      </select>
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
      <h3 className="text-sm font-medium">Quyền bổ sung</h3>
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
          ceiling={metadata
            .filter((item) => item.propertyEligible)
            .map((item) => item.key)}
          disabled={disabled || !role}
          onChange={(keys) =>
            form.setValue(`assignments.${index}.extraCapabilities`, keys, {
              shouldDirty: true,
            })
          }
        />
      </div>
      <FieldError
        id={`assignment-grants-error-${index}`}
        message={fieldError?.extraCapabilities?.message}
      />
      <PermissionPreview
        keys={resultingPermissions(role, assignment.extraCapabilities)}
        inherited={role?.capabilities}
        additional={assignment.extraCapabilities}
      />
      <Button
        type="button"
        variant="destructive"
        disabled={disabled}
        onClick={onRemove}
      >
        Gỡ phân quyền khu trọ {index + 1}
      </Button>
    </fieldset>
  );
};
