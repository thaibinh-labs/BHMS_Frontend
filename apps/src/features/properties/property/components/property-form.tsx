import { Check, Plus, Save } from 'lucide-react';
import * as React from 'react';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import {
  ConfirmationFieldGroup,
  confirmationFieldsClassName,
  confirmationLabelClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { type PropertyCreate as PropertyCreateInput } from '@/features/properties/api/hierarchy-contracts';
import type { Property } from '@/features/properties/api/property-contracts';
import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useTranslate } from '@/lib/i18n/instance';

import { usePropertyCreateForm } from '../hooks/use-property-create-form';
import { usePropertyDialog } from '../hooks/use-property-dialog';

type Errors = Record<string, string>;

const PropertyField = InputField;

const PropertyFields = ({
  values,
  setValues,
  errors,
  create,
}: {
  values: PropertyCreateInput;
  setValues: React.Dispatch<React.SetStateAction<PropertyCreateInput>>;
  errors: Errors;
  create: boolean;
}) => {
  const t = useTranslate();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PropertyField
        label={t('properties:propertyCode')}
        name="code"
        value={values.code}
        readOnly={!create}
        maxLength={32}
        onChange={(event) => setValues({ ...values, code: event.target.value })}
        error={errors.code}
      />
      <PropertyField
        label={t('properties:propertyName')}
        name="name"
        value={values.name}
        maxLength={200}
        onChange={(event) => setValues({ ...values, name: event.target.value })}
        error={errors.name}
      />
      <PropertyField
        label={t('common:address')}
        name="address"
        fullWidth
        value={values.address ?? ''}
        maxLength={500}
        onChange={(event) =>
          setValues({ ...values, address: event.target.value })
        }
        error={errors.address}
      />
      <PropertyField
        label={t('common:description')}
        name="description"
        fullWidth
        value={values.description ?? ''}
        maxLength={2000}
        onChange={(event) =>
          setValues({ ...values, description: event.target.value })
        }
        error={errors.description}
      />
    </div>
  );
};

export const PropertyCreate = () => <PropertyCreateForm />;

export const PropertyCreateDialog = (props: {
  close: () => void;
  restoreFocus: () => void;
}) => <PropertyCreateForm {...props} />;

const PropertyCreateForm = ({
  close,
  restoreFocus,
}: {
  close?: () => void;
  restoreFocus?: () => void;
}) => {
  const t = useTranslate();
  const {
    navigate,
    guard,
    command,
    permitted,
    values,
    setValues,
    created,
    changes,
    busy,
    back,
    submit,
  } = usePropertyCreateForm(close);

  if (!close && !permitted && !changes.changed && !created)
    return (
      <PageShell
        breadcrumbCollapse="leading"
        title={t('common:createProperty')}
        contentWidth="narrow"
        actions={[backToListAction(back, t)]}
      >
        <ForbiddenState
          description={t('properties:youDoNotHavePermissionToCreateProperties')}
        />
      </PageShell>
    );
  const form = (
    <form
      aria-label={t('common:createProperty')}
      noValidate
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={submit}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <fieldset disabled={busy || Boolean(created)} className="space-y-4">
          <PropertyFields
            values={values}
            setValues={setValues}
            errors={command.errors}
            create
          />
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        <FormActionBar
          placement={close ? 'inline' : 'sticky'}
          pending={busy}
          disabledReason={
            command.blocked || created || !permitted
              ? t('properties:recheckDataBeforeContinuing')
              : undefined
          }
          submitLabel={t('common:createProperty')}
          submitIcon={<Plus aria-hidden="true" className="size-4" />}
          onCancel={() => {
            if (busy) return;
            if (close) close();
            else if (guard) guard.requestAction(() => navigate(back));
            else navigate(back);
          }}
        />
      </HierarchyFormFooter>
    </form>
  );
  if (close)
    return (
      <HierarchyFormDialog
        title={t('common:createProperty')}
        busy={busy}
        close={close}
        restoreFocus={restoreFocus}
      >
        {form}
      </HierarchyFormDialog>
    );

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={t('common:createProperty')}
      contentWidth="narrow"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms'), href: back },
        { label: t('common:createProperty') },
      ]}
      actions={[backToListAction(back, t)]}
    >
      {form}
    </PageShell>
  );
};

export const PropertyDialog = ({
  initial,
  mode,
  close,
  committed,
  restoreFocus,
}: {
  initial: Property;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  committed: (next: Property) => void;
  restoreFocus: () => void;
}) => {
  const t = useTranslate();
  const {
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    busy,
    changes,
    stale,
    permitted,
    requestClose,
    title,
    command,
    submit,
  } = usePropertyDialog({ initial, mode, close, committed });

  return (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      close={requestClose}
      restoreFocus={restoreFocus}
      size={mode === 'lifecycle' ? 'sm' : undefined}
    >
      <form
        aria-label={title}
        noValidate
        className={hierarchyFormClass(true)}
        onSubmit={submit}
      >
        <HierarchyFormBody modal>
          <fieldset
            disabled={busy}
            className={
              mode === 'lifecycle' ? confirmationFieldsClassName : 'space-y-4'
            }
          >
            {mode === 'edit' ? (
              <PropertyFields
                values={values}
                setValues={setValues}
                errors={command.errors}
                create={false}
              />
            ) : (
              <>
                <p className="text-sm">
                  {t(
                    'properties:deactivationRequiresAllRoomsToBeInactiveWithNoActive',
                  )}
                </p>
                <PropertyField
                  label={t('common:reason')}
                  name="reason"
                  reserveErrorSpace={false}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  error={command.errors.reason}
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
                    {t('properties:iConfirmThisActionOnThisProperty')}
                  </label>
                  {command.errors.confirmation && (
                    <FieldError
                      id="error-confirmation"
                      message={command.errors.confirmation}
                    />
                  )}
                </ConfirmationFieldGroup>
              </>
            )}
          </fieldset>
        </HierarchyFormBody>
        <HierarchyFormFooter modal>
          <FormActionBar
            placement="inline"
            pending={busy}
            unchanged={mode === 'edit' && !changes.changed}
            disabledReason={
              command.blocked || stale || !permitted
                ? t('properties:reloadDataAndPermissions')
                : undefined
            }
            submitLabel={
              mode === 'edit' ? t('common:saveChanges') : t('common:confirm')
            }
            submitIcon={
              mode === 'edit' ? (
                <Save aria-hidden="true" className="size-4" />
              ) : (
                <Check aria-hidden="true" className="size-4" />
              )
            }
            onCancel={requestClose}
          />
        </HierarchyFormFooter>
      </form>
    </HierarchyFormDialog>
  );
};
