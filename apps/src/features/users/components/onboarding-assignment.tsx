import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, IconHoverUnderline } from '@/components/ui/button';
import {
  FormDialog,
  FormDialogFooter,
  confirmationFooterClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SELECT_EMPTY_VALUE,
} from '@/components/ui/select';
import {
  AssignmentPermissions,
  localCapabilityMetadata,
  PropertyPicker,
} from '@/features/access/onboarding';
import { useSession } from '@/lib/session/session-provider';

import {
  assignmentField,
  type AssignmentState,
  type DraftAssignment,
  type FormErrors,
} from '../lib/user-create-model';

import { PermissionDetails } from './user-create-permissions';

export const AssignmentRow = ({
  state,
  index,
  errors,
  excludedIds,
  change,
  remove,
  retry,
}: {
  state: AssignmentState;
  index: number;
  errors: FormErrors;
  excludedIds: string[];
  change: (row: DraftAssignment) => void;
  remove: () => void;
  retry: () => void;
}) => {
  const { row } = state;
  const { actor } = useSession();
  const uniqueId = useId();
  const [nextProperty, setNextProperty] = useState<{
    propertyId: string;
    propertyLabel?: string;
  }>();
  const propertyField = assignmentField(row.draftId, 'propertyId');
  const roleField = assignmentField(row.draftId, 'roleId');
  const propertyError = errors[propertyField];
  const roleError = errors[roleField];
  const availabilityField = assignmentField(row.draftId, 'availability');
  const replaceProperty = (propertyId: string, propertyLabel?: string) =>
    change({
      ...row,
      propertyId,
      propertyLabel,
      roleId: '',
      role: undefined,
      extraCapabilities: [],
    });

  return (
    <section
      aria-labelledby={`${uniqueId}-title`}
      className="min-w-0 space-y-5 rounded-card border p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3
            id={`${uniqueId}-title`}
            className="text-section-title [overflow-wrap:anywhere]"
          >
            {row.propertyLabel || `Phân quyền khu trọ ${index + 1}`}
          </h3>
          {state.problem && (
            <p className="text-sm text-muted-foreground">{state.problem}</p>
          )}
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="group text-primary hover:bg-transparent active:text-primary-active"
          aria-label={`Gỡ khu trọ ${index + 1}`}
          onClick={remove}
        >
          <IconHoverUnderline>
            <Trash2 aria-hidden="true" className="size-4" />
          </IconHoverUnderline>
        </Button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label
            className="block text-sm font-medium"
            htmlFor={`field-${propertyField}`}
          >
            Khu trọ {index + 1}
          </label>
          <PropertyPicker
            id={`field-${propertyField}`}
            value={row.propertyId}
            disabled={false}
            excludedIds={excludedIds}
            invalid={Boolean(propertyError)}
            describedBy={
              propertyError ? `${uniqueId}-property-error` : undefined
            }
            onChange={(propertyId, propertyLabel) => {
              if (propertyId === row.propertyId) return;
              if (row.roleId || row.extraCapabilities.length)
                setNextProperty({ propertyId, propertyLabel });
              else replaceProperty(propertyId, propertyLabel);
            }}
          />
          <FieldError
            id={`${uniqueId}-property-error`}
            message={propertyError}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <label
            className="block text-sm font-medium"
            htmlFor={`field-${roleField}`}
          >
            Vai trò tại khu trọ {index + 1}
          </label>
          <Select
            value={row.roleId || SELECT_EMPTY_VALUE}
            disabled={!row.propertyId || state.loading || state.failed}
            onValueChange={(value) => {
              const roleId = value === SELECT_EMPTY_VALUE ? '' : value;
              change({
                ...row,
                roleId,
                role: state.options.find((role) => role.id === roleId),
              });
            }}
          >
            <SelectTrigger
              id={`field-${roleField}`}
              aria-invalid={Boolean(roleError)}
              aria-describedby={
                roleError ? `${uniqueId}-role-error` : undefined
              }
            >
              <SelectValue placeholder="Chọn vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>Chọn vai trò</SelectItem>
              {state.options.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${uniqueId}-role-error`} message={roleError} />
        </div>
      </div>
      {row.propertyId && (state.loading || state.failed) && (
        <div
          id={`field-${availabilityField}`}
          role="group"
          aria-label={`Trạng thái vai trò khu trọ ${index + 1}`}
          tabIndex={-1}
          aria-describedby={
            errors[availabilityField]
              ? `${uniqueId}-availability-error`
              : undefined
          }
        >
          {row.propertyId && state.loading && (
            <p role="status" className="text-sm text-muted-foreground">
              Đang tải vai trò…
            </p>
          )}
          {state.failed && (
            <Button type="button" variant="outline" onClick={retry}>
              Tải lại vai trò
            </Button>
          )}
          {(state.loading || state.failed) && (
            <FieldError
              id={`${uniqueId}-availability-error`}
              message={errors[availabilityField]}
            />
          )}
        </div>
      )}
      {row.propertyId &&
        !state.loading &&
        !state.failed &&
        state.options.length === 0 && (
          <div className="space-y-2 text-sm">
            <p>
              Chưa có vai trò phù hợp. Cần chuẩn bị vai trò trước khi phân
              quyền.
            </p>
            {actor?.globalCapabilities.includes('access.roles.manage') && (
              <Button asChild variant="link">
                <Link
                  to={`/app/access?propertyId=${row.propertyId}&tab=roles`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Quản lý vai trò (tab mới)
                </Link>
              </Button>
            )}
          </div>
        )}
      {state.changed && state.currentRole && (
        <Alert variant="warning">
          <AlertDescription>
            <p className="mb-3">
              Vai trò đã thay đổi từ khi được chọn. Kiểm tra quyền mới trước khi
              xác nhận.
            </p>
            <PermissionDetails
              keys={state.currentRole.capabilities}
              title="Xem quyền vai trò mới"
            />
            <Button
              className="mt-3"
              type="button"
              variant="outline"
              onClick={() => change({ ...row, role: state.currentRole })}
            >
              Xác nhận quyền vai trò mới
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {row.role && (
        <div className="space-y-4 border-t pt-4">
          <p className="text-sm font-medium">
            Quyền được cấp từ vai trò {row.role.name}
          </p>
          <AssignmentPermissions
            inherited={state.inherited}
            additional={state.additional}
            metadata={localCapabilityMetadata}
            ready={
              Boolean(state.currentRole) &&
              !state.loading &&
              !state.failed &&
              !state.changed
            }
            ceiling={localCapabilityMetadata
              .filter((item) => item.propertyEligible)
              .map((item) => item.key)}
            fieldId={`field-${assignmentField(row.draftId, 'extraCapabilities')}`}
            errorId={`${uniqueId}-grants-error`}
            error={errors[assignmentField(row.draftId, 'extraCapabilities')]}
            onChange={(extraCapabilities) =>
              change({ ...row, extraCapabilities })
            }
          />
        </div>
      )}
      <FormDialog
        role="alertdialog"
        title="Đổi khu trọ được phân quyền?"
        description="Vai trò và quyền bổ sung của dòng này sẽ được xóa để chọn lại cho khu trọ mới. Các khu trọ khác được giữ nguyên."
        open={Boolean(nextProperty)}
        close={() => setNextProperty(undefined)}
      >
        <FormDialogFooter className={confirmationFooterClassName}>
          <Button
            type="button"
            variant="outline"
            onClick={() => setNextProperty(undefined)}
          >
            Giữ khu trọ hiện tại
          </Button>
          <Button
            type="button"
            onClick={() => {
              if (nextProperty)
                replaceProperty(
                  nextProperty.propertyId,
                  nextProperty.propertyLabel,
                );
              setNextProperty(undefined);
            }}
          >
            Đổi khu trọ
          </Button>
        </FormDialogFooter>
      </FormDialog>
    </section>
  );
};
