import { Check, Plus, Save } from 'lucide-react';
import * as React from 'react';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  ConfirmationFieldGroup,
  confirmationFieldsClassName,
  confirmationLabelClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField as PropertyField } from '@/components/ui/form/input-field';
import type { Floor } from '@/features/properties/api/hierarchy-contracts';
import { useFloorForm } from '@/features/properties/hierarchy/hooks/use-floor-form';
import {
  buildingHref,
  propertyHref,
} from '@/features/properties/navigation/property-links';
import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

export const FloorCreate = ({
  propertyId,
  buildingId,
}: {
  propertyId: string;
  buildingId: string;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={t('common:createFloor')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms'), href: '/app/properties' },
        {
          label: context.property?.name ?? t('common:property'),
          href: propertyHref(propertyId),
        },
        {
          label: t('common:building'),
          href: buildingHref(propertyId, buildingId),
        },
        { label: t('common:createFloor') },
      ]}
      contentWidth="narrow"
      actions={[backToListAction(buildingHref(propertyId, buildingId), t)]}
    >
      {!context.property ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <FloorForm
          propertyId={propertyId}
          buildingId={buildingId}
          mode="create"
        />
      )}
    </PageShell>
  );
};

export const FloorCreateDialog = ({
  propertyId,
  buildingId,
  close,
  restoreFocus,
  onCreated,
  embedded,
  onBusyChange,
}: {
  propertyId: string;
  buildingId: string;
  close: () => void;
  restoreFocus: () => void;
  onCreated?: (item: Floor) => void;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) => (
  <FloorForm
    propertyId={propertyId}
    buildingId={buildingId}
    mode="create"
    onCreated={onCreated}
    close={close}
    restoreFocus={restoreFocus}
    embedded={embedded}
    onBusyChange={onBusyChange}
  />
);

export const FloorDialog = ({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Floor;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) => (
  <FloorForm
    propertyId={initial.propertyId}
    buildingId={initial.buildingId}
    initial={initial}
    mode={mode}
    close={close}
    restoreFocus={restoreFocus}
  />
);

const FloorForm = ({
  propertyId,
  buildingId,
  initial,
  mode,
  close,
  restoreFocus,
  onCreated,
  embedded,
  onBusyChange,
}: {
  propertyId: string;
  buildingId: string;
  initial?: Floor;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  restoreFocus?: () => void;
  onCreated?: (item: Floor) => void;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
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
    parentQuery,
    retryParent,
    context,
    recoverCreated,
  } = useFloorForm({ propertyId, buildingId, initial, mode, close, onCreated });

  const formRef = React.useRef<HTMLFormElement>(null);

  React.useLayoutEffect(() => {
    onBusyChange?.(busy);

    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);

  React.useEffect(() => {
    if (embedded)
      formRef.current
        ?.querySelector<HTMLInputElement>('input[name="code"]')
        ?.focus();
  }, [embedded]);

  const form = (
    <form
      ref={formRef}
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={submit}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        {embedded && (
          <h3 className="text-base font-semibold">{t('common:createFloor')}</h3>
        )}
        <QueryState
          pending={parentQuery.isPending && context.status === 'ready'}
          error={parentQuery.error}
          retry={retryParent}
        />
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
                {t('properties:deactivateRoomsOnThisFloorBeforeDeactivatingIt')}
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
                  {t('properties:iConfirmThisActionOnThisFloor')}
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
                label={t('properties:floorCode')}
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
                label={t('properties:floorName')}
                name="name"
                maxLength={200}
                value={values.name}
                error={command.errors.name}
                onChange={(event) =>
                  setValues({ ...values, name: event.target.value })
                }
              />
              <PropertyField
                label={t('common:displayOrder')}
                name="displayOrder"
                description={t(
                  'properties:theListIsCurrentlySortedByFloorCode',
                )}
                inputMode="numeric"
                value={values.displayOrder}
                error={command.errors.displayOrder}
                onChange={(event) =>
                  setValues({ ...values, displayOrder: event.target.value })
                }
              />
            </>
          )}
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        {created && (
          <div role="status" className="space-y-2 py-3 text-sm">
            <p>{t('properties:floorCreatedReloadSavedDataToContinue')}</p>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={recoverCreated}
            >
              {t('properties:reloadSavedFloorData')}
            </Button>
          </div>
        )}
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
              ? t('common:createFloor')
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
  if (embedded || (mode === 'create' && !close)) return form;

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
