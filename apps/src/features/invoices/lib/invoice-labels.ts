import type { StatusTone } from '@/components/data-display';
import { monthLabel } from '@/lib/business-date';
import type { Translate } from '@/lib/i18n/resources';

import type {
  InvoiceStatus,
  InvoiceSummary,
  LineKind,
  SettlementStatus,
} from '../api/invoice-contracts';
import type { PaymentMethod, PaymentStatus } from '../api/payment-contracts';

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

export const lineKindLabel = (kind: LineKind, t: Translate) => {
  switch (kind) {
    case 'rent':
      return t('invoices:kindRent');
    case 'prepaid_service':
      return t('invoices:kindPrepaidService');
    case 'arrears_service':
      return t('invoices:kindArrearsService');
    case 'manual_charge':
      return t('invoices:kindManualCharge');
    case 'manual_discount':
      return t('invoices:kindManualDiscount');
  }
};

export const paymentMethodLabel = (method: PaymentMethod, t: Translate) =>
  method === 'cash' ? t('invoices:methodCash') : t('invoices:methodTransfer');

export const paymentStatusLabel = (status: PaymentStatus, t: Translate) => {
  switch (status) {
    case 'recorded':
      return t('invoices:paymentRecorded');
    case 'partially_refunded':
      return t('invoices:partiallyRefunded');
    case 'refunded':
      return t('invoices:refunded');
    case 'voided':
      return t('invoices:voided');
  }
};

export const paymentStatusTone = (status: PaymentStatus): StatusTone => {
  switch (status) {
    case 'recorded':
      return 'success';
    case 'partially_refunded':
      return 'warning';
    case 'refunded':
      return 'secondary';
    case 'voided':
      return 'destructive';
  }
};

/** The month an invoice bills, or `Quyết toán` for a move-out settlement. */
export const invoiceMonthLabel = (
  invoice: Pick<InvoiceSummary, 'isSettlement' | 'month'>,
  t: Translate,
) =>
  invoice.isSettlement ? t('invoices:settlement') : monthLabel(invoice.month);
