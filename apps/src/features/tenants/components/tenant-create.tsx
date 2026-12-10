import * as React from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormProvider } from '@/components/ui/form';
import { isApiError } from '@/lib/api-error';
import { useRHFFormChanges } from '@/lib/form-changes';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';
import { phoneDigitCount } from '@/lib/validation-rules';

import {
  tenantCreateSchema,
  type TenantSummary,
} from '../api/tenant-contracts';
import { tenantsApi } from '../api/tenants';
import { useTenantCommand } from '../hooks/use-tenant-command';
import {
  blankValues,
  serverFields,
  type TenantFormValues,
} from '../lib/tenant-form-values';
import { tenantDetailHref, tenantsHref } from '../lib/tenant-links';

import { TenantFormFields } from './tenant-form-fields';

const TenantLinks = ({
  propertyId,
  tenants,
}: {
  propertyId: string;
  tenants: readonly TenantSummary[];
}) => {
  const t = useTranslate();

  return (
    <ul className="mt-2 list-disc space-y-1 pl-5">
      {tenants.map((tenant) => (
        <li key={tenant.id}>
          <Link
            className="font-medium underline"
            to={tenantDetailHref(propertyId, tenant.id)}
            target="_blank"
            rel="noreferrer"
            aria-label={t('tenants:openTenantValueInANewTab', {
              v0: tenant.fullName,
            })}
          >
            {tenant.fullName}
          </Link>
        </li>
      ))}
    </ul>
  );
};

const TenantForm = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const context = usePropertyContext();
  const command = useTenantCommand(propertyId);
  // Hidden inputs stay blank, so the request carries no sensitive value; the server still decides.
  const canSensitive = context.can('tenant.sensitive.read');

  const form = useForm<TenantFormValues>({
    defaultValues: blankValues,
    resolver: localizedResolver(tenantCreateSchema, t) as never,
  });
  useLocalizedFormErrors(form, tenantCreateSchema);
  const changes = useRHFFormChanges(form, (values) => values);
  useDirtyForm(changes.changed && command.phase !== 'saved', command.busy);

  const [formErrors, setFormErrors] = React.useState<string[]>([]);
  const [phoneCheck, setPhoneCheck] = React.useState<{
    phone: string;
    matches: readonly TenantSummary[];
  }>();
  const [documentMatches, setDocumentMatches] =
    React.useState<readonly TenantSummary[]>();
  const [searchingDocument, setSearchingDocument] = React.useState(false);

  /** Possible-duplicate warning only: it never blocks create, and a failed check is ignored. */
  const checkPhone = async (value: string) => {
    const phone = value.trim();

    if (phoneDigitCount(phone) < 3) {
      setPhoneCheck(undefined);

      return [];
    }

    if (phoneCheck?.phone === phone) return phoneCheck.matches;
    let matches: readonly TenantSummary[] = [];

    try {
      matches = (await tenantsApi.search(propertyId, { phone, pageSize: 5 }))
        .items;
    } catch (cause) {
      // Only an ApiError is an expected search failure; the create itself reports real problems.
      if (!isApiError(cause)) throw cause;
    }

    setPhoneCheck({ phone, matches });

    return matches;
  };

  const finish = (outcome: Awaited<ReturnType<typeof command.create>>) => {
    if (outcome?.created) {
      const go = () =>
        navigate(tenantDetailHref(propertyId, outcome.created.id), {
          replace: true,
        });
      if (guard) guard.approved(go);
      else go();

      return;
    }

    const error = outcome?.error;
    if (!error) return;

    const unmapped: string[] = [];

    for (const [field, messages] of Object.entries(error.fieldErrors)) {
      const path = serverFields[field];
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

    if (error.kind === 'duplicate-conflict') {
      setDocumentMatches(undefined);
      form.setError(
        'identityDocument.number',
        { type: 'server', message: t('tenants:documentNumberAlreadyExists') },
        { shouldFocus: true },
      );
    }
  };

  // The resolver hands over the schema's output; parsing again is idempotent and types it.
  const onValid: SubmitHandler<TenantFormValues> = async (values) => {
    const input = tenantCreateSchema.parse(values);
    setFormErrors([]);

    if (input.phone && phoneCheck?.phone !== input.phone) {
      // First sight of a possible duplicate: show it and let the user decide.
      if ((await checkPhone(input.phone)).length) return;
    }

    finish(await command.create(input));
  };

  const searchDocument = async () => {
    setSearchingDocument(true);

    try {
      setDocumentMatches(
        (
          await tenantsApi.search(propertyId, {
            documentNumber: form.getValues('identityDocument.number'),
          })
        ).items,
      );
    } catch (cause) {
      if (!isApiError(cause)) throw cause;
      setDocumentMatches(undefined);
      setFormErrors([cause.title]);
    } finally {
      setSearchingDocument(false);
    }
  };

  const error = command.error;
  const disabledReason =
    command.retrySeconds > 0
      ? t('tenants:waitValueSecondsBeforeCreating', {
          v0: command.retrySeconds,
        })
      : command.phase === 'uncertain'
        ? t('tenants:checkTheOutcomeBeforeCreatingAnother')
        : command.phase === 'forbidden'
          ? t('tenants:cannotContinueReloadThePage')
          : undefined;

  return (
    <FormProvider {...form}>
      <form
        className="space-y-section"
        noValidate
        onSubmit={handleSubmitWithFeedback(form, onValid, undefined, t)}
      >
        <fieldset
          disabled={command.busy || command.locked}
          className="min-w-0 space-y-section"
        >
          <TenantFormFields
            form={form}
            canSensitive={canSensitive}
            onPhoneBlur={() => void checkPhone(form.getValues('phone'))}
            phoneWarning={
              phoneCheck && phoneCheck.matches.length > 0 ? (
                <Alert variant="warning" size="compact">
                  <AlertTitle>{t('tenants:possibleDuplicatePhone')}</AlertTitle>
                  <AlertDescription>
                    <p>{t('tenants:tenantsAtThisPropertyUseThisPhone')}</p>
                    <TenantLinks
                      propertyId={propertyId}
                      tenants={phoneCheck.matches}
                    />
                  </AlertDescription>
                </Alert>
              ) : undefined
            }
          />
        </fieldset>

        {command.phase === 'uncertain' ? (
          <Alert variant="warning">
            <AlertTitle>{t('tenants:createOutcomeUnknownTitle')}</AlertTitle>
            <AlertDescription>
              <p>{t('tenants:createOutcomeUnknownDescription')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-toolbar">
                <Button
                  type="button"
                  onClick={() => void command.resend().then(finish)}
                >
                  {t('tenants:resendRequest')}
                </Button>
                <Button asChild variant="link">
                  <Link
                    to={tenantsHref(propertyId)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('tenants:openTenantListInANewTab')}
                  </Link>
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : error?.kind === 'duplicate-conflict' ? (
          <Alert variant="warning">
            <AlertTitle>{t('tenants:duplicateDocumentTitle')}</AlertTitle>
            <AlertDescription>
              <p>{t('tenants:duplicateDocumentDescription')}</p>
              {canSensitive && documentMatches === undefined && (
                <Button
                  action="search"
                  type="button"
                  variant="secondary"
                  className="mt-2"
                  isLoading={searchingDocument}
                  disabled={searchingDocument}
                  onClick={() => void searchDocument()}
                >
                  {t('tenants:searchByThisDocumentNumber')}
                </Button>
              )}
              {documentMatches?.length === 0 && (
                <p className="mt-2">
                  {t('tenants:noReadableTenantWithThisDocument')}
                </p>
              )}
              {documentMatches && documentMatches.length > 0 && (
                <TenantLinks
                  propertyId={propertyId}
                  tenants={documentMatches}
                />
              )}
            </AlertDescription>
          </Alert>
        ) : error && error.kind !== 'validation' ? (
          <Alert
            variant={command.phase === 'forbidden' ? 'destructive' : 'warning'}
          >
            <AlertTitle>
              {error.kind === 'lifecycle-conflict'
                ? t('tenants:createExpiredTitle')
                : t('tenants:tenantNotCreated')}
            </AlertTitle>
            <AlertDescription>
              {command.phase === 'forbidden'
                ? t('tenants:noLongerAllowedToCreateTenants')
                : error.kind === 'lifecycle-conflict'
                  ? t('tenants:createExpiredDescription')
                  : error.kind === 'rate-limited'
                    ? command.retrySeconds > 0
                      ? t('tenants:waitValueSecondsBeforeCreating', {
                          v0: command.retrySeconds,
                        })
                      : t('common:waitAMomentBeforeRetrying')
                    : t('tenants:reviewTheFormAndTryAgain')}
            </AlertDescription>
          </Alert>
        ) : null}
        {formErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t('tenants:tenantNotCreated')}</AlertTitle>
            <AlertDescription>
              <FormDescriptionList items={formErrors} />
            </AlertDescription>
          </Alert>
        )}

        <FormActionBar
          submitLabel={t('tenants:createTenant')}
          pending={command.busy}
          disabledReason={disabledReason}
          onCancel={() => navigate(tenantsHref(propertyId))}
        />
      </form>
    </FormProvider>
  );
};

const FormDescriptionList = ({ items }: { items: readonly string[] }) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export const TenantCreate = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const context = usePropertyContext();

  return (
    <PageShell
      title={t('tenants:createTenant')}
      headingPresentation="hidden"
      contentWidth="narrow"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('tenants:tenants'), href: tenantsHref(propertyId) },
        { label: t('tenants:createTenant') },
      ]}
      actions={[backToListAction(tenantsHref(propertyId), t)]}
    >
      {context.can('tenant.manage') ? (
        <TenantForm propertyId={propertyId} />
      ) : (
        <ForbiddenState />
      )}
    </PageShell>
  );
};
