import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  DialogControl,
  DialogForm,
  MonthSelect,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { searchContracts } from '@/features/contracts/contract-reads';
import { businessToday, monthLabel } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import {
  draftsRequestSchema,
  maxDraftContracts,
  type DraftResult,
} from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import { useInvoiceCreateCommand } from '../hooks/use-invoice-command';

type DraftValues = { month: string; contractIds: string[] };

/**
 * Makes the drafts of one month for the Property's active Contracts, all ticked. One
 * Contract failing does not stop the others, so the answer lists each Contract's result.
 */
export const DraftsDialog = ({
  propertyId,
  close,
}: {
  propertyId: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const command = useInvoiceCreateCommand(propertyId);
  const [results, setResults] = React.useState<DraftResult[]>();

  // shortcut: lists the first 100 active Contracts, the most one request takes; page when a Property outgrows it.
  const contracts = useQuery({
    queryKey: invoiceKeys.draftContracts(actor, propertyId),
    queryFn: ({ signal }) =>
      searchContracts(
        propertyId,
        { status: 'active', page: 1, pageSize: maxDraftContracts },
        signal,
      ),
  });

  const form = useDialogForm<DraftValues>({
    schema: draftsRequestSchema,
    defaultValues: { month: businessToday().slice(0, 7), contractIds: [] },
    error: command.error,
    serverFields: { Month: 'month', ContractIds: 'contractIds' },
  });
  const { month, contractIds } = form.watch();

  // Every active Contract starts ticked once the list arrives.
  const { setValue } = form;
  const loaded = contracts.data?.items;
  React.useEffect(() => {
    if (loaded)
      setValue(
        'contractIds',
        loaded.map((contract) => contract.id),
      );
  }, [loaded, setValue]);

  const toggle = (id: string, on: boolean) =>
    setValue(
      'contractIds',
      on ? [...contractIds, id] : contractIds.filter((other) => other !== id),
      { shouldValidate: form.formState.isSubmitted },
    );

  const save = async (input: DraftValues) => {
    const outcome = command.locked
      ? await command.resend<{ results: DraftResult[] }>()
      : await command.create('invoice.manage', () =>
          invoicesApi.generateDrafts(propertyId, input),
        );
    if (outcome?.result) setResults(outcome.result.results);
  };

  if (results) {
    const made = results.filter((result) => result.invoiceId).length;

    return (
      <FormDialog
        title={t('invoices:generateMonthlyInvoices')}
        description={t('invoices:draftsMadeOfTotal', {
          made,
          total: results.length,
          month: monthLabel(month),
        })}
        close={close}
        size="lg"
      >
        <FormDialogBody>
          <ul aria-label={t('invoices:draftResults')} className="divide-y">
            {results.map((result) => (
              <li
                key={result.contractId}
                className="flex flex-wrap justify-between gap-2 py-2 text-body"
              >
                <span className="font-medium">
                  {result.contractCode ?? t('invoices:unknownContract')}
                </span>
                {result.failure ? (
                  <span className="text-destructive-text">
                    {result.failure.services.length
                      ? `${result.failure.message} (${result.failure.services.join(', ')})`
                      : result.failure.message}
                  </span>
                ) : (
                  <span className="text-success">
                    {t('invoices:draftMade')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </FormDialogBody>
        <FormDialogFooter>
          <Button icon={buttonIcons.confirm} type="button" onClick={close}>
            {t('common:close')}
          </Button>
        </FormDialogFooter>
      </FormDialog>
    );
  }

  return (
    <FormDialog
      title={t('invoices:generateMonthlyInvoices')}
      description={t('invoices:generateMonthlyInvoicesHelp')}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
            <DialogControl name="month">
              {(field, error) => (
                <MonthSelect
                  label={t('invoices:month')}
                  value={field.value}
                  around={businessToday().slice(0, 7)}
                  error={error}
                  onChange={field.onChange}
                />
              )}
            </DialogControl>
            <DialogControl name="contractIds">
              {(_, error) => (
                <fieldset className="space-y-2">
                  <legend className="text-body font-medium">
                    {t('invoices:activeContracts', {
                      chosen: contractIds.length,
                    })}
                  </legend>
                  <QueryState
                    pending={contracts.isPending}
                    error={contracts.error}
                    retry={() => void contracts.refetch()}
                  />
                  {loaded &&
                    (loaded.length ? (
                      <ul className="max-h-80 divide-y overflow-y-auto">
                        {loaded.map((contract) => (
                          <li key={contract.id}>
                            <label className="flex items-start gap-3 py-2 text-body">
                              <Checkbox
                                checked={contractIds.includes(contract.id)}
                                onCheckedChange={(on) =>
                                  toggle(contract.id, on === true)
                                }
                              />
                              <span>
                                <span className="font-medium">
                                  {contract.code}
                                </span>
                                {' · '}
                                {t('invoices:roomValue', {
                                  room: contract.roomCode,
                                })}
                                {contract.holderName &&
                                  ` · ${contract.holderName}`}
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-body text-muted-foreground">
                        {t('invoices:noActiveContracts')}
                      </p>
                    ))}
                  {error && (
                    <p role="alert" className="text-metadata text-destructive">
                      {error}
                    </p>
                  )}
                </fieldset>
              )}
            </DialogControl>
          </fieldset>
          <WriteProblem
            title={t('invoices:draftsNotMade')}
            uncertain={command.phase === 'uncertain'}
            error={command.error}
            fields={['Month', 'ContractIds']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {command.phase === 'uncertain'
              ? t('invoices:checkAgain')
              : t('invoices:makeDrafts')}
          </Button>
        </DialogButtons>
      </DialogForm>
    </FormDialog>
  );
};
