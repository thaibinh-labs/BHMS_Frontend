import { Check, Plus, Save } from 'lucide-react';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import {
  ConfirmationFieldGroup,
  confirmationFieldsClassName,
  confirmationLabelClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField as PropertyField } from '@/components/ui/form/input-field';
import type { Building } from '@/features/properties/api/hierarchy-contracts';
import { useBuildingForm } from '@/features/properties/hierarchy/hooks/use-building-form';
import { propertyHref } from '@/features/properties/navigation/property-links';
import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

export const BuildingCreate = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const context = usePropertyContext();

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={t('common:createBuilding')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms'), href: '/app/properties' },
        {
          label: context.property?.name ?? t('common:property'),
          href: propertyHref(propertyId),
        },
        { label: t('common:createBuilding') },
      ]}
      contentWidth="narrow"
      actions={[backToListAction(propertyHref(propertyId), t)]}
    >
      {!context.property ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <BuildingForm propertyId={propertyId} mode="create" />
      )}
    </PageShell>
  );
};

export const BuildingCreateDialog = ({
  propertyId,
  close,
  restoreFocus,
  onCreated,
}: {
  propertyId: string;
  close: () => void;
  restoreFocus: () => void;
  onCreated?: (item: Building) => void;
}) => (
  <BuildingForm
    propertyId={propertyId}
    mode="create"
    onCreated={onCreated}
    close={close}
    restoreFocus={restoreFocus}
  />
);

export const BuildingDialog = ({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Building;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) => (
  <BuildingForm
    propertyId={initial.propertyId}
    initial={initial}
    mode={mode}
    close={close}
    restoreFocus={restoreFocus}
  />
);

const BuildingForm = ({
  propertyId,
  initial,
  mode,
  close,
  restoreFocus,
  onCreated,
}: {
  propertyId: string;
  initial?: Building;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  restoreFocus?: () => void;
  onCreated?: (item: Building) => void;
}) => {
  const t = useTranslate();
  const {
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    busy,
    allowed,
    stale,
    title,
    leave,
    cancel,
    command,
    submit,
  } = useBuildingForm({ propertyId, initial, mode, close, onCreated });

  const form = (
    <form
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={submit}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <fieldset
          disabled={busy || Boolean(created)}
          className={
            mode === 'lifecycle'
              ? confirmationFieldsClassName
              : 'grid gap-4 sm:grid-cols-2'
          }
        >
          {mode === 'lifecycle' ? (
            <>
              <p className="text-sm">
                {t(
                  'properties:deactivateRoomsAndActiveFloorsWithinThisBuildingBeforeDeactivating',
                )}
              </p>
              <PropertyField
                label={t('common:reason')}
                name="reason"
                reserveErrorSpace={false}
                value={reason}
                maxLength={500}
                error={command.errors.reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <ConfirmationFieldGroup>
                <label
                  className={confirmationLabelClassName}
                  htmlFor="field-confirmation"
                >
                  <input
                    id="field-confirmation"
                    name="confirmation"
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                    aria-invalid={Boolean(command.errors.confirmation)}
                    aria-describedby={
                      command.errors.confirmation
                        ? 'error-confirmation'
                        : undefined
                    }
                  />
                  {t('properties:iConfirmThisActionOnThisBuilding')}
                </label>
                {command.errors.confirmation && (
                  <FieldError
                    id="error-confirmation"
                    message={command.errors.confirmation}
                  />
                )}
              </ConfirmationFieldGroup>
            </>
          ) : (
            <>
              <PropertyField
                label={t('properties:buildingCode')}
                name="code"
                readOnly={mode !== 'create'}
                maxLength={32}
                value={values.code}
                error={command.errors.code}
                onChange={(event) =>
                  setValues({ ...values, code: event.target.value })
                }
              />
              <PropertyField
                label={t('properties:buildingName')}
                name="name"
                maxLength={200}
                value={values.name}
                error={command.errors.name}
                onChange={(event) =>
                  setValues({ ...values, name: event.target.value })
                }
              />
            </>
          )}
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        <FormActionBar
          placement={close ? 'inline' : 'sticky'}
          pending={busy}
          unchanged={mode === 'edit' && !changes.changed}
          disabledReason={
            command.blocked || !allowed || stale || created
              ? t('properties:recheckDataAndPermissions')
              : undefined
          }
          submitLabel={
            mode === 'create'
              ? t('common:createBuilding')
              : mode === 'edit'
                ? t('common:saveChanges')
                : t('common:confirm')
          }
          submitIcon={
            mode === 'create' ? (
              <Plus aria-hidden="true" className="size-4" />
            ) : mode === 'edit' ? (
              <Save aria-hidden="true" className="size-4" />
            ) : (
              <Check aria-hidden="true" className="size-4" />
            )
          }
          onCancel={cancel}
        />
      </HierarchyFormFooter>
    </form>
  );
  if (mode === 'create' && !close) return form;

  return (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      close={() => leave()}
      restoreFocus={restoreFocus}
      size={mode === 'lifecycle' ? 'sm' : undefined}
    >
      {form}
    </HierarchyFormDialog>
  );
};
