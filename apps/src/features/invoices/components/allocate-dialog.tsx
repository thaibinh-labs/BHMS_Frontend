import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { PickerField } from '@/components/data-display';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { FormDialogBody } from '@/components/ui/dialog';
import {
  FormDialog,
  FormDialogColumns,
} from '@/components/ui/dialog/form-dialog';
import {
  DialogButtons,
  DialogForm,
  WriteProblem,
  useDialogForm,
} from '@/components/ui/form';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { invoiceKeys } from '../api/invoice-keys';
import {
  maxAllocations,
  paymentAllocateSchema,
  type Payment,
} from '../api/payment-contracts';
import { paymentsApi } from '../api/payments';
import { useInvoiceWriteCommand } from '../hooks/use-invoice-command';

import { AllocationEditor } from './allocation-editor';
import { ContractPickerDialog } from './contract-picker';

type Values = {
  allocations: { invoiceId: string; amount: string }[];
  version: number;
};

/**
 * Gives what a payment still holds to invoices that owe money. A payment of a Contract
 * goes only to that Contract's invoices; one without a Contract to the picked Contract's.
 */
export const AllocateDialog = ({
  propertyId,
  payment,
  close,
}: {
  propertyId: string;
  payment: Payment;
  close: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const command = useInvoiceWriteCommand(propertyId);
  const [picking, setPicking] = React.useState(false);
  const [contract, setContract] = React.useState(
    payment.contractId
      ? { id: payment.contractId, code: payment.contractCode }
      : null,
  );

  const form = useDialogForm<Values>({
    schema: paymentAllocateSchema(Number(payment.unallocated)),
    defaultValues: { allocations: [], version: payment.version },
    error: command.error,
    serverFields: { Allocations: 'allocations' },
  });

  // shortcut: shows the first 100 invoices the Contract owes, the most one request takes; page when a Contract owes more.
  const owed = useQuery({
    queryKey: invoiceKeys.owed(actor, propertyId, contract?.id ?? null),
    queryFn: ({ signal }) =>
      paymentsApi.debt(
        propertyId,
        { contractId: contract?.id, page: 1, pageSize: maxAllocations },
        signal,
      ),
    enabled: Boolean(contract),
  });

  const save = async (values: Values) => {
    const outcome = await command.exec('payment.record', () =>
      paymentsApi.allocate(
        propertyId,
        payment.id,
        Number(payment.unallocated),
        values,
      ),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('invoices:allocatePayment', { code: payment.code })}
      description={t('invoices:unallocatedOf', {
        amount: formatMoney(payment.unallocated, language),
      })}
      busy={command.busy}
      close={close}
      size="xl"
    >
      <DialogForm form={form} onSubmit={save}>
        <FormDialogBody>
          <FormDialogColumns>
            <div className="space-y-form">
              <PickerField
                label={t('invoices:contract')}
                value={contract?.code ?? null}
                placeholder={t('invoices:pickContract')}
                disabled={Boolean(payment.contractId)}
                onOpen={() => setPicking(true)}
              />
            </div>
            <div className="min-w-0 space-y-form">
              {contract && (
                <>
                  <QueryState
                    pending={owed.isPending}
                    error={owed.error}
                    retry={() => void owed.refetch()}
                  />
                  {owed.data && (
                    <AllocationEditor
                      rows={owed.data.items}
                      available={payment.unallocated}
                    />
                  )}
                </>
              )}
            </div>
          </FormDialogColumns>
          <WriteProblem
            title={t('invoices:notAllocated')}
            error={command.error}
            fields={['Allocations']}
          />
        </FormDialogBody>
        <DialogButtons busy={command.busy} close={close}>
          <Button
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden || !contract}
          >
            {t('invoices:allocate')}
          </Button>
        </DialogButtons>
      </DialogForm>
      {picking && (
        <ContractPickerDialog
          propertyId={propertyId}
          close={() => setPicking(false)}
          onPick={(picked) => {
            setContract({ id: picked.id, code: picked.code });
            setPicking(false);
          }}
        />
      )}
    </FormDialog>
  );
};
