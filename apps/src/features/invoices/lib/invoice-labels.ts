import type { StatusTone } from '@/components/data-display';
import type { Translate } from '@/lib/i18n/resources';

import type { InvoiceStatus, SettlementStatus } from '../api/invoice-contracts';

// API values stay canonical and are never shown raw; each maps to a translated label.
export const invoiceStatusLabel = (status: InvoiceStatus, t: Translate) => {
  switch (status) {
    case 'draft':
      return t('invoices:statusDraft');
    case 'issued':
      return t('invoices:statusIssued');
    case 'cancelled':
      return t('invoices:statusCancelled');
  }
};

export const invoiceStatusTone = (status: InvoiceStatus): StatusTone => {
  switch (status) {
    case 'draft':
      return 'secondary';
    case 'issued':
      return 'information';
    case 'cancelled':
      return 'destructive';
  }
};

export const settlementStatusLabel = (
  status: SettlementStatus,
  t: Translate,
) => {
  switch (status) {
    case 'unpaid':
      return t('invoices:unpaid');
    case 'partially_paid':
      return t('invoices:partiallyPaid');
    case 'paid':
      return t('invoices:paid');
  }
};

export const settlementStatusTone = (status: SettlementStatus): StatusTone => {
  switch (status) {
    case 'unpaid':
      return 'warning';
    case 'partially_paid':
      return 'information';
    case 'paid':
      return 'success';
  }
};
