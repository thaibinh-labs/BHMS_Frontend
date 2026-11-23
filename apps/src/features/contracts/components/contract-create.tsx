import * as React from 'react';
import { useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import { useNavigate } from 'react-router';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormProvider } from '@/components/ui/form';
import { useRHFFormChanges } from '@/lib/form-changes';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { contractCreateSchema } from '../api/contract-contracts';
import { useContractCreateCommand } from '../hooks/use-contract-command';
import { wholeMonths } from '../lib/contract-dates';
import {
  blankValues,
  serverFields,
  type ContractFormValues,
} from '../lib/contract-form-values';
import { contractDetailHref, contractsHref } from '../lib/contract-links';

import { ContractTermFields } from './contract-term-fields';

/** What the form holds so far, what a submit will still need, and what follows the create. */
const ContractCreateSummary = ({
  form,
}: {
  form: ReturnType<typeof useForm<ContractFormValues>>;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const [startDate, plannedEndDate, rentAmount, billingDay, basis, deposit] =
    useWatch({
      control: form.control,
      name: [
        'startDate',
        'plannedEndDate',
        'rentAmount',
        'billingDay',
        'chargeStartBasis',
        'agreedDepositAmount',
      ],
    });
  const months = wholeMonths(startDate, plannedEndDate);
  const rent = rentAmount.replace(/[\s.,]/g, '');
  const missing = [
    !billingDay.trim() && t('contracts:taskBillingDay'),
    !basis && t('contracts:taskChargeBasis'),
    !deposit.trim() && t('contracts:taskAgreedDeposit'),
  ].filter((item): item is string => Boolean(item));
  const next = [
    t('contracts:submitForSignature'),
    t('contracts:collectTheDeposit'),
    t('contracts:signAndActivate'),
  ];

  return (
    <Card
      role="region"
      aria-label={t('contracts:createSummary')}
      className="min-w-0 space-y-form p-card lg:sticky lg:top-4"
    >
      <h2 className="text-section-title">{t('contracts:createSummary')}</h2>
      <dl className="space-y-2 text-body">
        <div>
          <dt className="text-metadata text-muted-foreground">
            {t('contracts:period')}
          </dt>
          <dd>
            {months
              ? t('contracts:monthsValue', { v0: months })
              : plannedEndDate
                ? plannedEndDate
                : t('contracts:leaveEmptyIfOpenEnded')}
          </dd>
        </div>
        <div>
          <dt className="text-metadata text-muted-foreground">
            {t('contracts:rentAmount')}
          </dt>
          <dd className="tabular-nums">
            {/^\d+$/.test(rent) ? formatRent(rent, language) : '—'}
          </dd>
        </div>
      </dl>
      <div className="space-y-1">
        <h3 className="text-metadata font-medium text-muted-foreground">
          {t('contracts:stillNeededToSubmit')}
        </h3>
        {missing.length === 0 ? (
          <p className="text-body">{t('contracts:allTasksDone')}</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-body text-warning">
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="text-metadata font-medium text-muted-foreground">
          {t('contracts:afterCreating')}
        </h3>
        <ol className="list-decimal space-y-1 pl-5 text-body text-muted-foreground">
          {next.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </div>
    </Card>
  );
};

const ContractForm = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = useContractCreateCommand(propertyId);

  const form = useForm<ContractFormValues>({
    defaultValues: blankValues,
    resolver: localizedResolver(contractCreateSchema, t) as never,
  });
  useLocalizedFormErrors(form, contractCreateSchema);
  const changes = useRHFFormChanges(form, (values) => values);
  useDirtyForm(changes.changed && command.phase !== 'saved', command.busy);

  const [formErrors, setFormErrors] = React.useState<string[]>([]);
  const [holderLives, setHolderLives] = React.useState(true);

  const finish = (outcome: Awaited<ReturnType<typeof command.create>>) => {
    if (outcome?.created) {
      const go = () =>
        navigate(contractDetailHref(propertyId, outcome.created.id), {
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
      if (path) form.setError(path, { type: 'server', message: messages[0] });
      else unmapped.push(...messages);
    }

    // A Room that went inactive is a lifecycle conflict: say so on the Room field.
    if (error.kind === 'lifecycle-conflict')
      form.setError(
        'roomId',
        { type: 'server', message: error.detail ?? error.title },
        { shouldFocus: true },
      );

    setFormErrors(
      error.kind === 'validation' && !Object.keys(error.fieldErrors).length
        ? [t('contracts:reviewTheFormAndTryAgain')]
        : unmapped,
    );
  };

  // The resolver hands over the schema's output; parsing again is idempotent and types it.
  const onValid: SubmitHandler<ContractFormValues> = async (values) => {
    setFormErrors([]);
    finish(
      await command.create(contractCreateSchema.parse(values), holderLives),
    );
  };

  const error = command.error;
  const disabledReason =
    command.retrySeconds > 0
      ? t('contracts:waitValueSecondsBeforeCreating', {
          v0: command.retrySeconds,
        })
      : command.phase === 'uncertain'
        ? t('contracts:checkTheOutcomeBeforeCreatingAnother')
        : command.phase === 'forbidden'
          ? t('contracts:cannotContinueReloadThePage')
          : undefined;

  return (
    <FormProvider {...form}>
      <form
        className="space-y-section"
        noValidate
        onSubmit={handleSubmitWithFeedback(form, onValid, undefined, t)}
      >
        <div className="grid gap-section lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <fieldset
            disabled={command.busy || command.locked}
            className="min-w-0 space-y-section"
          >
            <ContractTermFields
              form={form}
              propertyId={propertyId}
              mode="create"
              holderLives={holderLives}
              onHolderLivesChange={setHolderLives}
            />
          </fieldset>
          <ContractCreateSummary form={form} />
        </div>

        {command.phase === 'uncertain' ? (
          <Alert variant="warning">
            <AlertTitle>{t('contracts:createOutcomeUnknownTitle')}</AlertTitle>
            <AlertDescription>
              <p>{t('contracts:createOutcomeUnknownDescription')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-toolbar">
                <Button
                  type="button"
                  onClick={() => void command.resend().then(finish)}
                >
                  {t('contracts:checkAgain')}
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : error && error.kind !== 'validation' ? (
          <Alert
            variant={command.phase === 'forbidden' ? 'destructive' : 'warning'}
          >
            <AlertTitle>{t('contracts:contractNotCreated')}</AlertTitle>
            <AlertDescription>
              {command.phase === 'forbidden'
                ? t('contracts:noLongerAllowedToCreateContracts')
                : error.kind === 'rate-limited'
                  ? command.retrySeconds > 0
                    ? t('contracts:waitValueSecondsBeforeCreating', {
                        v0: command.retrySeconds,
                      })
                    : t('common:waitAMomentBeforeRetrying')
                  : t('contracts:reviewTheFormAndTryAgain')}
            </AlertDescription>
          </Alert>
        ) : null}
        {formErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t('contracts:contractNotCreated')}</AlertTitle>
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
          submitLabel={t('contracts:createDraftContract')}
          pending={command.busy}
          disabledReason={disabledReason}
          onCancel={() => navigate(contractsHref(propertyId))}
        />
      </form>
    </FormProvider>
  );
};

export const ContractCreate = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const context = usePropertyContext();

  return (
    <PageShell
      title={t('contracts:createContract')}
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('contracts:contracts'), href: contractsHref(propertyId) },
        { label: t('contracts:createContract') },
      ]}
      actions={[backToListAction(contractsHref(propertyId), t)]}
    >
      {context.can('contract.manage') ? (
        <ContractForm propertyId={propertyId} />
      ) : (
        <ForbiddenState />
      )}
    </PageShell>
  );
};
