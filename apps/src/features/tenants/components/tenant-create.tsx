import * as React from 'react';
import {
  useForm,
  type FieldPathByValue,
  type Path,
  type SubmitHandler,
} from 'react-hook-form';
import { Link, useNavigate } from 'react-router';

import {
  FormActionBar,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormProvider,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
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
  businessToday,
  documentTypeValues,
  genderValues,
  tenantCreateSchema,
  type TenantSummary,
} from '../api/tenant-contracts';
import { tenantsApi } from '../api/tenants';
import { useTenantCommand } from '../hooks/use-tenant-command';
import { documentTypeLabel, genderLabel } from '../lib/tenant-labels';
import { tenantDetailHref, tenantsHref } from '../lib/tenant-links';

/** Inputs are strings; the schema turns blanks into null for the request. */
export type TenantFormValues = {
  fullName: string;
  phone: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  permanentAddress: string;
  occupation: string;
  workplaceOrSchool: string;
  note: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
  };
  identityDocument: {
    type: string;
    number: string;
    issueDate: string;
    issuePlace: string;
  };
};
type TextPath = FieldPathByValue<TenantFormValues, string>;

const blankValues: TenantFormValues = {
  fullName: '',
  phone: '',
  email: '',
  gender: '',
  dateOfBirth: '',
  permanentAddress: '',
  occupation: '',
  workplaceOrSchool: '',
  note: '',
  emergencyContact: { name: '', relationship: '', phone: '', email: '' },
  identityDocument: { type: '', number: '', issueDate: '', issuePlace: '' },
};

/** Contract field names to form paths. An unmapped field becomes a form-level message. */
const serverFields: Record<string, Path<TenantFormValues>> = {
  FullName: 'fullName',
  Phone: 'phone',
  Email: 'email',
  Gender: 'gender',
  DateOfBirth: 'dateOfBirth',
  PermanentAddress: 'permanentAddress',
  Occupation: 'occupation',
  WorkplaceOrSchool: 'workplaceOrSchool',
  Note: 'note',
  'EmergencyContact.Name': 'emergencyContact.name',
  'EmergencyContact.Relationship': 'emergencyContact.relationship',
  'EmergencyContact.Phone': 'emergencyContact.phone',
  'EmergencyContact.Email': 'emergencyContact.email',
  'IdentityDocument.Type': 'identityDocument.type',
  'IdentityDocument.Number': 'identityDocument.number',
  'IdentityDocument.IssueDate': 'identityDocument.issueDate',
  'IdentityDocument.IssuePlace': 'identityDocument.issuePlace',
};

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

  const text = (
    name: TextPath,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input autoComplete="off" {...props} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const multiline = (name: TextPath, label: string, maxLength: number) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="sm:col-span-2">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea rows={3} maxLength={maxLength} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const choice = (
    name: TextPath,
    label: string,
    options: readonly { value: string; label: string }[],
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            name={field.name}
            value={field.value || SELECT_EMPTY_VALUE}
            onValueChange={(value) =>
              field.onChange(value === SELECT_EMPTY_VALUE ? '' : value)
            }
          >
            <FormControl>
              <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>
                {t('tenants:notSelected')}
              </SelectItem>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const date = (name: TextPath, label: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePicker
          label={label}
          name={field.name}
          value={field.value}
          max={businessToday()}
          timeZone="Asia/Ho_Chi_Minh"
          error={fieldState.error?.message}
          disabled={field.disabled}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  );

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
  const grid = 'grid gap-x-form gap-y-2 sm:grid-cols-2';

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
          <PageSection title={t('tenants:basicInformation')}>
            <div className={grid}>
              {text('fullName', t('tenants:fullName'), {
                maxLength: 200,
                required: true,
              })}
              <div onBlur={() => void checkPhone(form.getValues('phone'))}>
                {text('phone', t('tenants:phone'), {
                  type: 'tel',
                  maxLength: 50,
                })}
              </div>
              {text('email', t('tenants:email'), {
                type: 'email',
                maxLength: 254,
              })}
              {choice(
                'gender',
                t('tenants:gender'),
                genderValues.map((value) => ({
                  value,
                  label: genderLabel(value, t),
                })),
              )}
              {text('occupation', t('tenants:occupation'), { maxLength: 200 })}
              {text('workplaceOrSchool', t('tenants:workplaceOrSchool'), {
                maxLength: 300,
              })}
              {multiline('note', t('tenants:note'), 2000)}
            </div>
            {phoneCheck && phoneCheck.matches.length > 0 && (
              <Alert variant="warning">
                <AlertTitle>{t('tenants:possibleDuplicatePhone')}</AlertTitle>
                <AlertDescription>
                  <p>{t('tenants:tenantsAtThisPropertyUseThisPhone')}</p>
                  <TenantLinks
                    propertyId={propertyId}
                    tenants={phoneCheck.matches}
                  />
                </AlertDescription>
              </Alert>
            )}
          </PageSection>

          <PageSection
            title={t('tenants:emergencyContact')}
            description={t('tenants:emergencyContactHelp')}
          >
            <div className={grid}>
              {text('emergencyContact.name', t('tenants:contactName'), {
                maxLength: 200,
              })}
              {text(
                'emergencyContact.relationship',
                t('tenants:relationship'),
                {
                  maxLength: 100,
                },
              )}
              {text('emergencyContact.phone', t('tenants:contactPhone'), {
                type: 'tel',
                maxLength: 50,
              })}
              {text('emergencyContact.email', t('tenants:contactEmail'), {
                type: 'email',
                maxLength: 254,
              })}
            </div>
          </PageSection>

          {canSensitive && (
            <PageSection
              title={t('tenants:identityAndPersonalDetails')}
              description={t('tenants:identityDocumentHelp')}
            >
              <div className={grid}>
                {date('dateOfBirth', t('tenants:dateOfBirth'))}
                {multiline(
                  'permanentAddress',
                  t('tenants:permanentAddress'),
                  1000,
                )}
                {choice(
                  'identityDocument.type',
                  t('tenants:documentType'),
                  documentTypeValues.map((value) => ({
                    value,
                    label: documentTypeLabel(value, t),
                  })),
                )}
                {text('identityDocument.number', t('tenants:documentNumber'), {
                  maxLength: 100,
                })}
                {date('identityDocument.issueDate', t('tenants:issueDate'))}
                {text('identityDocument.issuePlace', t('tenants:issuePlace'), {
                  maxLength: 300,
                })}
              </div>
            </PageSection>
          )}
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
                  type="button"
                  variant="outline"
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
      headingPresentation="compact"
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
