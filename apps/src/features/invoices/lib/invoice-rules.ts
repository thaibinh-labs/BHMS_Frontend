import type { Invoice } from '../api/invoice-contracts';
import type { Payment } from '../api/payment-contracts';

/*
 * What the screens offer for an invoice or a payment, read from the figures the API gives.
 * It only decides which buttons to show: the backend checks every write, and a refusal
 * (`lifecycle_conflict`) is shown in place.
 */

const positive = (amount: string) => BigInt(amount) > 0n;

export const invoiceCanBePaid = (
  invoice: Pick<Invoice, 'status' | 'outstanding'>,
) => invoice.status === 'issued' && positive(invoice.outstanding);

/** Only an issued invoice with nothing paid to it and no adjustment on it can be cancelled. */
export const invoiceCanBeCancelled = (
  invoice: Pick<Invoice, 'status' | 'paid' | 'adjustments'>,
) =>
  invoice.status === 'issued' &&
  !positive(invoice.paid) &&
  invoice.adjustments.length === 0;

export const paymentIsOpen = (payment: Pick<Payment, 'status'>) =>
  payment.status !== 'voided';

/** An open payment that still holds money no invoice has taken. */
export const paymentHoldsMoney = (
  payment: Pick<Payment, 'status' | 'unallocated'>,
) => paymentIsOpen(payment) && positive(payment.unallocated);

/** A payment that was partly paid back cannot be voided. */
export const paymentCanBeVoided = (
  payment: Pick<Payment, 'status' | 'refunded'>,
) => paymentIsOpen(payment) && !positive(payment.refunded);
