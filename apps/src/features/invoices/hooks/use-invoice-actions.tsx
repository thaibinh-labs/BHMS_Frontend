import { Ban, HandCoins, Pencil, Scale, Send, XCircle } from 'lucide-react';

import type { PageAction } from '@/components/layouts/page-types';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import type { Invoice } from '../api/invoice-contracts';
import type { InvoiceDialogKind } from '../components/invoice-dialogs';
import { invoiceEditHref } from '../lib/invoice-links';
import { invoiceCanBeCancelled, invoiceCanBePaid } from '../lib/invoice-rules';

/**
 * The actions of an invoice page. A draft can be issued, edited or cancelled; an issued
 * invoice takes payments, and the Owner can adjust or cancel it. Money actions open a dialog.
 */
export const useInvoiceActions = (
  propertyId: string,
  invoice: Invoice | undefined,
  open: (kind: InvoiceDialogKind) => void,
): PageAction[] => {
  const t = useTranslate();
  const { can } = usePropertyContext();
  if (!invoice) return [];

  const actions: PageAction[] = [];

  if (invoice.status === 'draft' && can('invoice.manage'))
    actions.push(
      {
        id: 'issue',
        kind: 'command',
        label: t('invoices:issueInvoice'),
        shortLabel: t('invoices:issue'),
        icon: <Send aria-hidden="true" />,
        priority: 'primary',
        onSelect: () => open('issue'),
      },
      {
        id: 'edit',
        kind: 'link',
        label: t('invoices:editDraft'),
        shortLabel: t('invoices:edit'),
        icon: <Pencil aria-hidden="true" />,
        to: invoiceEditHref(propertyId, invoice.id),
      },
      {
        id: 'cancel',
        kind: 'command',
        label: t('invoices:cancelDraft'),
        icon: <Ban aria-hidden="true" />,
        tone: 'destructive',
        placement: 'overflow',
        onSelect: () => open('cancel'),
      },
    );

  if (can('payment.record') && invoiceCanBePaid(invoice))
    actions.push({
      id: 'record-payment',
      kind: 'command',
      label: t('invoices:recordPayment'),
      shortLabel: t('invoices:recordPayment'),
      icon: <HandCoins aria-hidden="true" />,
      priority: 'primary',
      onSelect: () => open('pay'),
    });

  if (can('invoice.correct') && invoice.status === 'issued') {
    actions.push({
      id: 'adjust',
      kind: 'command',
      label: t('invoices:adjustInvoice'),
      icon: <Scale aria-hidden="true" />,
      placement: 'overflow',
      onSelect: () => open('adjust'),
    });
    if (invoiceCanBeCancelled(invoice))
      actions.push({
        id: 'cancel-issued',
        kind: 'command',
        label: t('invoices:cancelInvoice'),
        icon: <XCircle aria-hidden="true" />,
        tone: 'destructive',
        placement: 'overflow',
        onSelect: () => open('cancel-issued'),
      });
  }

  return actions;
};
