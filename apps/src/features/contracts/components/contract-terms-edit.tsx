import * as React from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';

import { FormActionBar } from '@/components/layouts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormProvider } from '@/components/ui/form';
import { useRHFFormChanges } from '@/lib/form-changes';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { useDirtyForm } from '@/lib/unsaved-changes';

import { contractUpdateSchema, type Contract } from '../api/contract-contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  contractFormValues,
  serverFields,
  type ContractFormValues,
} from '../lib/contract-form-values';

import { ContractTermFields } from './contract-term-fields';

/**
 * A full replace of a draft's terms. The version and every field travel together, so
 * a stale copy is a conflict and the user's input stays in the form while they reload.
 */
export const ContractTermsEdit = ({
  propertyId,
  contract,
  done,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  done: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useContractWriteCommand(propertyId, contract.id);

  const form = useForm<ContractFormValues>({
    defaultValues: contractFormValues(contract),
    resolver: localizedResolver(contractUpdateSchema, t) as never,
  });
  useLocalizedFormErrors(form, contractUpdateSchema);
  const changes = useRHFFormChanges(form, (values) => values);
  useDirtyForm(changes.changed, command.busy);

  const [formErrors, setFormErrors] = React.useState<string[]>([]);

  const onValid: SubmitHandler<ContractFormValues> = async (values) => {
    setFormErrors([]);
    const outcome = await command.run({
      kind: 'update',
      input: { ...values, version: contract.version },
    });

    if (outcome?.updated) {
      done();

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

    setFormErrors(unmapped);
  };

  const error = command.error;
  const stale =
    error?.kind === 'concurrency-conflict' ||
    error?.kind === 'lifecycle-conflict';

  return (
    <FormProvider {...form}>
      <form
        className="space-y-section"
        noValidate
        onSubmit={handleSubmitWithFeedback(form, onValid, undefined, t)}
      >
        <fieldset disabled={command.busy} className="min-w-0 space-y-section">
          <ContractTermFields
            form={form}
            propertyId={propertyId}
            mode="edit"
            locked={contract.termsLocked}
            contractId={contract.id}
            initialRoom={{
              id: contract.roomId,
              code: contract.roomCode,
              typeLabel: null,
              capacity: contract.roomCapacity,
            }}
          />
        </fieldset>

        {stale && (
          <Alert variant="warning">
            <AlertTitle>{t('contracts:contractChangedTitle')}</AlertTitle>
            <AlertDescription>
              <p>
                {error.kind === 'lifecycle-conflict'
                  ? error.detail ?? error.title
                  : t('contracts:contractChangedDescription')}
              </p>
              <Button
                type="button"
                className="mt-2"
                variant="outline"
                onClick={reload}
              >
                {t('contracts:reload')}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {formErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t('contracts:termsNotSaved')}</AlertTitle>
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
          submitLabel={t('contracts:saveTerms')}
          pending={command.busy}
          unchanged={!changes.changed}
          onCancel={done}
        />
      </form>
    </FormProvider>
  );
};
