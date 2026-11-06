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
import { messageText } from '@/lib/i18n/controlled-errors';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import {
  assignmentField,
  type AssignmentState,
  type DraftAssignment,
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
  errors: Record<string, string>;
  excludedIds: string[];
  change: (row: DraftAssignment) => void;
  remove: () => void;
  retry: () => void;
}) => {
  const t = useTranslate();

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
            {row.propertyLabel ||
              t('users:propertyAccessValue', { v0: index + 1 })}
          </h3>
          {state.problem && (
            <p className="text-sm text-muted-foreground">
              {messageText(state.problem, t)}
            </p>
          )}
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="group text-primary hover:bg-transparent active:text-primary-active"
          aria-label={t('common:removePropertyValue', { v0: index + 1 })}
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
            {t('common:property') + ' '}
            {index + 1}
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
            {t('users:roleAtProperty') + ' '}
            {index + 1}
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
              <SelectValue placeholder={t('common:selectRole')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>
                {t('common:selectRole')}
              </SelectItem>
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
          aria-label={t('users:propertyRoleStatusValue', { v0: index + 1 })}
          tabIndex={-1}
          aria-describedby={
            errors[availabilityField]
              ? `${uniqueId}-availability-error`
              : undefined
          }
        >
          {row.propertyId && state.loading && (
            <p role="status" className="text-sm text-muted-foreground">
              {t('users:loadingRoles')}
            </p>
          )}
          {state.failed && (
            <Button type="button" variant="outline" onClick={retry}>
              {t('users:reloadRoles')}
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
              {t('users:noSuitableRolesYetPrepareRolesBeforeAssigningAccess')}
            </p>
            {actor?.globalCapabilities.includes('access.roles.manage') && (
              <Button asChild variant="link">
                <Link
                  to={`/app/access?propertyId=${row.propertyId}&tab=roles`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('users:manageRolesNewTab')}
                </Link>
              </Button>
            )}
          </div>
        )}
      {state.changed && state.currentRole && (
        <Alert variant="warning">
          <AlertDescription>
            <p className="mb-3">
              {t(
                'users:theRoleHasChangedSinceSelectionReviewTheNewPermissions',
              )}
            </p>
            <PermissionDetails
              keys={state.currentRole.capabilities}
              title={t('users:viewNewRolePermissions')}
            />
            <Button
              className="mt-3"
              type="button"
              variant="outline"
              onClick={() => change({ ...row, role: state.currentRole })}
            >
              {t('users:confirmNewRolePermissions')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {row.role && (
        <div className="space-y-4 border-t pt-4">
          <p className="text-sm font-medium">
            {t('users:capabilitiesGrantedByRole') + ' '}
            {row.role.name}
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
        title={t('users:changeAssignedProperty')}
        description={t('users:thisRowSRoleAndExtraCapabilitiesWillBeCleared')}
        open={Boolean(nextProperty)}
        close={() => setNextProperty(undefined)}
      >
        <FormDialogFooter className={confirmationFooterClassName}>
          <Button
            type="button"
            variant="outline"
            onClick={() => setNextProperty(undefined)}
          >
            {t('users:keepCurrentProperty')}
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
            {t('users:changeProperty')}
          </Button>
        </FormDialogFooter>
      </FormDialog>
    </section>
  );
};
