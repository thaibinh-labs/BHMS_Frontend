// @vitest-environment node
import {
  invoiceCanBeCancelled,
  invoiceCanBePaid,
  paymentCanBeVoided,
  paymentHoldsMoney,
} from './invoice-rules';

const issued: Parameters<typeof invoiceCanBeCancelled>[0] = {
  status: 'issued',
  paid: '0',
  adjustments: [],
};

test('an invoice takes a payment only while it is issued and owes money', () => {
  expect(invoiceCanBePaid({ status: 'issued', outstanding: '1' })).toBe(true);
  expect(invoiceCanBePaid({ status: 'issued', outstanding: '0' })).toBe(false);
  expect(invoiceCanBePaid({ status: 'draft', outstanding: '100' })).toBe(false);
});

test('an issued invoice is cancelled only while nothing was paid or adjusted', () => {
  expect(invoiceCanBeCancelled(issued)).toBe(true);
  expect(invoiceCanBeCancelled({ ...issued, paid: '1' })).toBe(false);
  expect(
    invoiceCanBeCancelled({
      ...issued,
      adjustments: [{ id: 'a' } as never],
    }),
  ).toBe(false);
  expect(invoiceCanBeCancelled({ ...issued, status: 'cancelled' })).toBe(false);
});

test('a payment holds money only while open and not fully allocated', () => {
  expect(paymentHoldsMoney({ status: 'recorded', unallocated: '5' })).toBe(
    true,
  );
  expect(paymentHoldsMoney({ status: 'recorded', unallocated: '0' })).toBe(
    false,
  );
  expect(paymentHoldsMoney({ status: 'voided', unallocated: '5' })).toBe(false);
});

test('a payment with a refund cannot be voided', () => {
  expect(paymentCanBeVoided({ status: 'recorded', refunded: '0' })).toBe(true);
  expect(
    paymentCanBeVoided({ status: 'partially_refunded', refunded: '10' }),
  ).toBe(false);
  expect(paymentCanBeVoided({ status: 'voided', refunded: '0' })).toBe(false);
});
