import type { UseQueryResult } from '@tanstack/react-query';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';

import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { useTranslate } from '@/lib/i18n/instance';

import type { Role } from '../api/users';
import type { useUserCreateDraft } from '../hooks/use-user-create-draft';
import {
  assignmentField,
  type DraftAssignment,
} from '../lib/user-create-model';

import { AssignmentFields } from './assignment-fields';

export const UserCreateAccess = ({
  draft,
  roles,
}: {
  draft: ReturnType<typeof useUserCreateDraft>;
  roles: UseQueryResult<Role[]>;
}) => {
  const t = useTranslate();

  const id = useId();
  const [removed, setRemoved] = useState<{
    row: DraftAssignment;
    index: number;
  }>();

  return (
    <PageSection title={t('users:accessPermissions')}>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-medium">
          {t('users:accessType')}
        </legend>
        {[
          {
            owner: false,
            title: t('users:byProperty'),
            description: t(
              'users:accessOnlySelectedPropertiesAccordingToRoles',
            ),
          },
          {
            owner: true,
            title: t('common:systemWideOwner'),
            description: t(
              'users:systemAdministrationAccessUnrestrictedByIndividualProperties',
            ),
          },
        ].map((option) => (
          <label
            key={String(option.owner)}
            htmlFor={`${id}-${option.owner}`}
            className={`flex cursor-pointer items-start gap-3 rounded-control border p-4 text-sm ${draft.owner === option.owner ? 'border-primary bg-accent/20' : 'border-border'}`}
          >
            <input
              id={`${id}-${option.owner}`}
              type="radio"
              name="accessMode"
              aria-label={option.title}
              checked={draft.owner === option.owner}
              onChange={() => {
                draft.setOwner(option.owner);
                draft.setErrors({});
              }}
              className="mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
            <span className="space-y-1">
              <span className="block font-medium">{option.title}</span>
              <span className="block text-muted-foreground">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {draft.owner ? (
        <Alert role="note" variant="warning" size="compact">
          <ShieldCheck aria-hidden="true" />
          <AlertDescription>
            {t(
              'users:ownerHasSystemWidePermissionsEnteredPropertyAssignmentsRemainIn',
            )}
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4 border-t pt-5">
          <h3 className="text-section-title">
            {t('users:assignedProperties')}
          </h3>
          <fieldset
            id="field-access.assignments"
            tabIndex={-1}
            aria-describedby={
              draft.errors['access.assignments'] ? `${id}-error` : undefined
            }
            aria-invalid={Boolean(draft.errors['access.assignments'])}
            className="min-w-0 space-y-4"
          >
            <legend className="sr-only">
              {t('users:propertyBasedAccess')}
            </legend>
            {roles.isError && (
              <QueryState
                pending={false}
                error={roles.error}
                retry={() => void roles.refetch()}
              />
            )}
            {draft.assignments.length === 0 && (
              <div className="flex items-start gap-3 rounded-control border border-dashed bg-muted/30 p-5">
                <Building2
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground"
                />
                <div className="space-y-1 text-sm">
                  <p className="font-medium">
                    {t('common:noAssignedProperties')}
                  </p>
                  <p className="text-muted-foreground">
                    {t('users:addAPropertySelectARoleThenReviewTheGranted')}
                  </p>
                </div>
              </div>
            )}
            {draft.assignments.map((row, index) => (
              <AssignmentFields
                key={row.draftId}
                index={index}
                value={row}
                roles={roles.data}
                field={(name) => assignmentField(row.draftId, name)}
                errors={draft.errors}
                excludedIds={draft.assignments
                  .filter((other) => other.draftId !== row.draftId)
                  .map((other) => other.propertyId)}
                disabled={false}
                onChange={(next) =>
                  draft.updateAssignment({ ...next, draftId: row.draftId })
                }
                onRemove={() => {
                  setRemoved({ row, index });
                  draft.setAssignments((old) =>
                    old.filter((item) => item.draftId !== row.draftId),
                  );
                  draft.setErrors({});
                }}
              />
            ))}
            <FieldError
              id={`${id}-error`}
              message={draft.errors['access.assignments']}
            />
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              icon={<Plus aria-hidden="true" className="size-4" />}
              onClick={() => {
                draft.setAssignments((old) => [
                  ...old,
                  {
                    draftId: crypto.randomUUID(),
                    propertyId: '',
                    role: '',
                  },
                ]);
                draft.setErrors({});
              }}
            >
              {t('common:addProperty')}
            </Button>
            {removed && (
              <div
                role="status"
                className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
              >
                <span>
                  {t('users:removedValue', {
                    v0: removed.row.propertyLabel ?? t('common:property2'),
                  })}
                </span>
                <Button
                  type="button"
                  variant="link"
                  disabled={Boolean(
                    removed.row.propertyId &&
                      draft.assignments.some(
                        (row) => row.propertyId === removed.row.propertyId,
                      ),
                  )}
                  onClick={() => {
                    draft.setAssignments((old) => [
                      ...old.slice(0, removed.index),
                      removed.row,
                      ...old.slice(removed.index),
                    ]);
                    setRemoved(undefined);
                  }}
                >
                  {t('users:undo')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </PageSection>
  );
};
