import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { useNavigate } from 'react-router';

import {
  FormActionBar,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormProvider,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useRHFFormChanges } from '@/lib/form-changes';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { tenantUpdateSchema, type Tenant } from '../api/tenant-contracts';
import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import { useTenantUpdateCommand } from '../hooks/use-tenant-update-command';
import {
  serverFields,
  tenantFormValues,
  type TenantFormValues,
} from '../lib/tenant-form-values';
import { tenantDetailHref, tenantsHref } from '../lib/tenant-links';

import { TenantFormFields } from './tenant-form-fields';

/** The edit form adds the reason, and carries the version it was loaded at. */
type TenantEditValues = TenantFormValues & { reason: string; version: number };

const TenantEditForm = ({
  propertyId,
  tenant,
  reload,
}: {
  propertyId: string;
  tenant: Tenant;
  reload: () => void;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const context = usePropertyContext();
  const command = useTenantUpdateCommand(propertyId, tenant.id);
  // Hidden inputs stay blank and are sent as null, which keeps the stored value.
  const canSensitive = context.can('tenant.sensitive.read');

  const form = useForm<TenantEditValues>({
    defaultValues: {
      ...tenantFormValues(tenant),
      reason: '',
      version: tenant.version,
    },
    resolver: localizedResolver(tenantUpdateSchema, t) as never,
  });
  useLocalizedFormErrors(form, tenantUpdateSchema);
  // A reason typed on its own is not a change, so nothing is sent for it.
  const changes = useRHFFormChanges(form, (values) => ({
    ...values,
    reason: '',
  }));
  useDirtyForm(changes.changed && command.phase !== 'saved', command.busy);

  const [formErrors, setFormErrors] = React.useState<string[]>([]);

  const finish = (outcome: Awaited<ReturnType<typeof command.update>>) => {
    if (outcome?.updated) {
      const go = () =>
        navigate(tenantDetailHref(propertyId, tenant.id), { replace: true });
      if (guard) guard.approved(go);
      else go();

      return;
    }

    const error = outcome?.error;
    if (!error) return;

    const unmapped: string[] = [];

    for (const [field, messages] of Object.entries(error.fieldErrors)) {
      const path = field === 'Reason' ? 'reason' : serverFields[field];
      if (error.kind === 'duplicate-conflict') continue;
      if (path) form.setError(path, { type: 'server', message: messages[0] });
      else unmapped.push(...messages);
    }

    // A binding failure is a 400 with no `errors` map: say so instead of staying silent.
    setFormErrors(
      error.kind === 'validation' && !Object.keys(error.fieldErrors).length
        ? [t('tenants:reviewTheFormAndTryAgain')]
        : unmapped,
    );

    if (error.kind === 'duplicate-conflict')
      form.setError(
        'identityDocument.number',
        { type: 'server', message: t('tenants:documentNumberAlreadyExists') },
        { shouldFocus: true },
      );
  };

  // The resolver hands over the schema's output; parsing again is idempotent and types it.
  const onValid: SubmitHandler<TenantEditValues> = async (values) => {
    setFormErrors([]);
    finish(await command.update(tenantUpdateSchema.parse(values)));
  };

  const error = command.error;
  const stale = error?.kind === 'concurrency-conflict';

  return (
    <FormProvider {...form}>
      <form
        className="space-y-section"
        noValidate
        onSubmit={handleSubmitWithFeedback(form, onValid, undefined, t)}
      >
        <fieldset
          disabled={command.busy || command.locked || stale}
          className="min-w-0 space-y-section"
        >
          <TenantFormFields form={form as never} canSensitive={canSensitive} />
          <PageSection
            title={t('tenants:reasonForChange')}
            description={t('tenants:reasonForChangeHelp')}
          >
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('tenants:reason')}</FormLabel>
                  <FormControl>
                    <Textarea rows={2} maxLength={500} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </PageSection>
        </fieldset>

        {stale ? (
          <Alert variant="warning">
            <AlertTitle>{t('tenants:tenantChangedElsewhereTitle')}</AlertTitle>
            <AlertDescription>
              <p>{t('tenants:tenantChangedElsewhereDescription')}</p>
              <Button
                type="button"
                variant="outline"
                className="mt-2"
                onClick={reload}
              >
                {t('tenants:reloadTenant')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : error?.kind === 'duplicate-conflict' ? (
          <Alert variant="warning">
            <AlertTitle>{t('tenants:duplicateDocumentTitle')}</AlertTitle>
            <AlertDescription>
              {t('tenants:duplicateDocumentDescription')}
            </AlertDescription>
          </Alert>
        ) : error && error.kind !== 'validation' ? (
          <Alert
            variant={command.phase === 'forbidden' ? 'destructive' : 'warning'}
          >
            <AlertTitle>{t('tenants:tenantNotUpdated')}</AlertTitle>
            <AlertDescription>
              {command.phase === 'forbidden'
                ? t('tenants:noLongerAllowedToEditTenants')
                : t('tenants:reviewTheFormAndTryAgain')}
            </AlertDescription>
          </Alert>
        ) : null}
        {formErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t('tenants:tenantNotUpdated')}</AlertTitle>
            <AlertDescription>
              <ul className="list-disc space-y-1 pl-5">
                {formErrors.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <FormActionBar
          pending={command.busy}
          unchanged={!changes.changed}
          onCancel={() => navigate(tenantDetailHref(propertyId, tenant.id))}
        />
      </form>
    </FormProvider>
  );
};

export const TenantEdit = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: tenantKeys.tenant(actor, propertyId, id),
    queryFn: ({ signal }) => tenantsApi.detail(propertyId, id, signal),
    enabled: context.can('tenant.read'),
  });
  const tenant = query.isError ? undefined : query.data;
  const owner = Boolean(actor?.hasGlobalPropertyAccess);

  return (
    <PageShell
      title={t('tenants:editTenant')}
      headingPresentation="compact"
      contentWidth="narrow"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
        {
          label: tenant?.fullName ?? t('tenants:tenantDetails'),
          href: tenantDetailHref(propertyId, id),
        },
        { label: t('tenants:editTenant') },
      ]}
      actions={[backToListAction(tenantDetailHref(propertyId, id), t)]}
    >
      {context.can('tenant.manage') && tenant?.shared && !owner ? (
        <Alert variant="warning">
          <AlertTitle>{t('tenants:sharedProfileTitle')}</AlertTitle>
          <AlertDescription>
            {t('tenants:sharedProfileOnlyOwnerEdits')}
          </AlertDescription>
        </Alert>
      ) : context.can('tenant.manage') ? (
        <>
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {tenant && (
            // A new version remounts the form, so a reload starts from the stored values.
            <TenantEditForm
              key={tenant.version}
              propertyId={propertyId}
              tenant={tenant}
              reload={() => void query.refetch()}
            />
          )}
        </>
      ) : (
        <ForbiddenState />
      )}
    </PageShell>
  );
};
