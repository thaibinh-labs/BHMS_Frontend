import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link } from 'react-router';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SELECT_EMPTY_VALUE,
} from '@/components/ui/select';
import {
  PermissionPicker,
  PropertyPicker,
  getOnboardingRoles,
  localCapabilityMetadata,
} from '@/features/access/onboarding';
import type {
  AccessRole,
  Assignment,
} from '@/features/access/onboarding-contracts';
import { usersKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

export type DraftAssignment = Assignment & {
  propertyLabel?: string;
  roleLabel?: string;
};
export const eligible = (role: AccessRole, propertyId: string) =>
  role.isActive &&
  !role.isProtected &&
  (role.propertyId === null || role.propertyId === propertyId);
export const AssignmentRow = ({
  row,
  index,
  disabled,
  change,
  remove,
}: {
  row: DraftAssignment;
  index: number;
  disabled: boolean;
  change: (row: DraftAssignment) => void;
  remove: () => void;
}) => {
  const roleInputId = React.useId();
  const { actor } = useSession();
  const roles = useQuery({
    queryKey: usersKeys.onboardingRoles(actor, row.propertyId),
    queryFn: ({ signal }) => getOnboardingRoles(row.propertyId, signal),
    enabled: Boolean(row.propertyId),
  });
  const options =
    roles.data?.filter((role) => eligible(role, row.propertyId)) ?? [];
  const selected = options.find((role) => role.id === row.roleId);
  return (
    <div className="min-w-0 space-y-3 rounded-card border p-4">
      <label
        htmlFor={`onboarding-property-${index}`}
        className="block text-sm font-medium"
      >
        Khu trọ {index + 1}
      </label>
      <PropertyPicker
        id={`onboarding-property-${index}`}
        value={row.propertyId}
        disabled={disabled}
        onChange={(propertyId, propertyLabel) =>
          change({
            propertyId,
            propertyLabel,
            roleId: '',
            extraCapabilities: [],
          })
        }
      />
      {row.propertyId && (
        <>
          <QueryState
            pending={roles.isPending}
            error={roles.error}
            retry={() => void roles.refetch()}
          />
          <div className="grid gap-2 text-sm">
            <label htmlFor={roleInputId}>Vai trò tại khu trọ {index + 1}</label>
            <Select
              value={row.roleId || SELECT_EMPTY_VALUE}
              disabled={disabled || roles.isFetching || roles.isError}
              onValueChange={(value) => {
                const roleId = value === SELECT_EMPTY_VALUE ? '' : value;
                const role = options.find((item) => item.id === roleId);
                change({
                  ...row,
                  roleId,
                  roleLabel: role?.name,
                });
              }}
            >
              <SelectTrigger id={roleInputId}>
                <SelectValue placeholder="Chọn vai trò" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY_VALUE}>Chọn vai trò</SelectItem>
                {options.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {roles.isSuccess && options.length === 0 && (
            <div className="text-sm">
              <p>
                Không có vai trò hoạt động phù hợp. Cần chuẩn bị vai trò trước
                khi tạo tài khoản.
              </p>
              {actor?.globalCapabilities.includes('access.roles.manage') && (
                <Button asChild variant="link">
                  <Link
                    to={`/app/access?propertyId=${row.propertyId}&tab=roles`}
                  >
                    Quản lý vai trò
                  </Link>
                </Button>
              )}
            </div>
          )}
          {selected && (
            <>
              <PermissionPicker
                metadata={localCapabilityMetadata.filter(
                  (item) => item.propertyEligible,
                )}
                value={row.extraCapabilities}
                baseline={selected.capabilities}
                ceiling={localCapabilityMetadata
                  .filter((item) => item.propertyEligible)
                  .map((item) => item.key)}
                disabled={disabled}
                onChange={(extraCapabilities) =>
                  change({ ...row, extraCapabilities })
                }
              />
              {![...selected.capabilities, ...row.extraCapabilities].includes(
                'property.read',
              ) && (
                <p role="alert" className="text-sm text-destructive-text">
                  Cần bổ sung property.read để tài khoản có quyền đọc khu trọ.
                </p>
              )}
            </>
          )}
        </>
      )}
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        onClick={remove}
      >
        Gỡ khu trọ {index + 1}
      </Button>
    </div>
  );
};
