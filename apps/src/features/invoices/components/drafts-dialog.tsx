import { useQuery } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import * as React from 'react';

import { StatusBadge } from '@/components/data-display';
import { QueryState } from '@/components/states';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  DialogControl,
  DialogForm,
  MonthStepper,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { listPeriods } from '@/features/billing/period-reads';
import { searchContracts } from '@/features/contracts/contract-reads';
import { businessToday, monthLabel, shiftMonth } from '@/lib/business-date';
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

/** A list this long gets a search box. */
const searchFrom = 10;

/**
 * Makes the drafts of one month for the Property's active Contracts, all ticked. The month and
 * what the drafts will lack sit on the left, the Contracts on the right. One Contract failing
 * does not stop the others, so the answer lists each Contract's result.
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
  const [search, setSearch] = React.useState('');
  const thisMonth = businessToday().slice(0, 7);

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
  // shortcut: reads the 12 latest periods, enough for a month near today; an older month may warn without cause.
  const periods = useQuery({
    queryKey: invoiceKeys.recentPeriods(actor, propertyId),
    queryFn: ({ signal }) => listPeriods(propertyId, 1, 12, signal),
  });

  const form = useDialogForm<DraftValues>({
    schema: draftsRequestSchema,
    defaultValues: { month: thisMonth, contractIds: [] },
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

  const choose = (ids: string[]) =>
    setValue('contractIds', ids, {
      shouldValidate: form.formState.isSubmitted,
    });
  const toggle = (id: string, on: boolean) =>
    choose(
      on ? [...contractIds, id] : contractIds.filter((other) => other !== id),
    );

  const query = search.trim().toLocaleLowerCase('vi');
  const shown = (loaded ?? []).filter(
    (contract) =>
      !query ||
      [contract.code, contract.roomCode, contract.holderName ?? '']
        .join(' ')
        .toLocaleLowerCase('vi')
        .includes(query),
  );
  const allChosen =
    shown.length > 0 && shown.every((item) => contractIds.includes(item.id));
  const someChosen = shown.some((item) => contractIds.includes(item.id));

  // Arrears are billed from the month before, once its period is finalized.
  const previous = shiftMonth(month, -1);
  const unfinalized =
    periods.data !== undefined &&
    periods.data.items.find((period) => period.code === previous)?.status !==
      'finalized';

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
          <TableElement aria-label={t('invoices:draftResults')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('invoices:contract')}</TableHead>
                <TableHead>{t('invoices:result')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((result) => (
                <TableRow key={result.contractId}>
                  <TableCell className="font-medium">
                    {result.contractCode ?? t('invoices:unknownContract')}
                  </TableCell>
                  <TableCell>
                    {result.failure ? (
                      <span className="text-destructive-text">
                        {result.failure.services.length
                          ? `${result.failure.message} (${result.failure.services.join(', ')})`
                          : result.failure.message}
                      </span>
                    ) : (
                      <StatusBadge
                        label={t('invoices:draftMade')}
                        tone="success"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableElement>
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
            <div className="space-y-form">
              <div className="flex flex-wrap items-end gap-form">
                <DialogControl name="month">
                  {(field, error) => (
                    <div className="w-full sm:w-72">
                      <MonthStepper
                        label={t('invoices:month')}
                        value={field.value}
                        min={shiftMonth(thisMonth, -12)}
                        // An opening invoice may bill the coming month ahead.
                        max={shiftMonth(thisMonth, 1)}
                        error={error}
                        onChange={field.onChange}
                      />
                    </div>
                  )}
                </DialogControl>
                {loaded && loaded.length > searchFrom && (
                  <div className="min-w-48 flex-1">
                    <InputField
                      label={t('invoices:searchByContractCode')}
                      name="contractSearch"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                )}
              </div>
              {unfinalized && (
                <Alert variant="warning" size="compact">
                  <TriangleAlert aria-hidden="true" />
                  <AlertDescription>
                    {t('invoices:previousPeriodNotFinalized', {
                      month: monthLabel(previous),
                    })}
                  </AlertDescription>
                </Alert>
              )}
              <DialogControl name="contractIds">
                {(_, error) => (
                  <div className="space-y-2">
                    <QueryState
                      pending={contracts.isPending}
                      error={contracts.error}
                      retry={() => void contracts.refetch()}
                    />
                    {loaded &&
                      (loaded.length ? (
                        <>
                          <p
                            className="text-metadata text-muted-foreground"
                            aria-live="polite"
                          >
                            {t('invoices:chosenOfContracts', {
                              chosen: contractIds.length,
                              total: loaded.length,
                            })}
                          </p>
                          <TableElement
                            aria-label={t('invoices:activeContractsList')}
                          >
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-10">
                                  <Checkbox
                                    aria-label={t(
                                      'invoices:chooseAllContracts',
                                    )}
                                    checked={
                                      allChosen
                                        ? true
                                        : someChosen
                                          ? 'indeterminate'
                                          : false
                                    }
                                    onCheckedChange={() => {
                                      const ids = shown.map((item) => item.id);
                                      choose(
                                        allChosen
                                          ? contractIds.filter(
                                              (id) => !ids.includes(id),
                                            )
                                          : [
                                              ...contractIds,
                                              ...ids.filter(
                                                (id) =>
                                                  !contractIds.includes(id),
                                              ),
                                            ],
                                      );
                                    }}
                                  />
                                </TableHead>
                                <TableHead>{t('invoices:contract')}</TableHead>
                                <TableHead>{t('invoices:room')}</TableHead>
                                <TableHead>{t('invoices:holder')}</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {shown.map((contract) => (
                                <TableRow key={contract.id}>
                                  <TableCell>
                                    <Checkbox
                                      aria-label={t('invoices:chooseContract', {
                                        code: contract.code,
                                      })}
                                      checked={contractIds.includes(
                                        contract.id,
                                      )}
                                      onCheckedChange={(on) =>
                                        toggle(contract.id, on === true)
                                      }
                                    />
                                  </TableCell>
                                  <TableCell className="font-medium">
                                    {contract.code}
                                  </TableCell>
                                  <TableCell>{contract.roomCode}</TableCell>
                                  <TableCell>
                                    {contract.holderName ?? '—'}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </TableElement>
                        </>
                      ) : (
                        <p className="text-body text-muted-foreground">
                          {t('invoices:noActiveContracts')}
                        </p>
                      ))}
                    <FieldError message={error} />
                  </div>
                )}
              </DialogControl>
            </div>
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
