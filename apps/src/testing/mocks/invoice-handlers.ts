import { http, type JsonBodyType } from 'msw';

import {
  debtSearchSchema,
  debtTotalsRequestSchema,
} from '@/features/invoices/api/debt-contracts';
import {
  adjustInvoiceSchema,
  cancelIssuedSchema,
  draftCancelSchema,
  draftSaveSchema,
  draftsRequestSchema,
  settlementRequestSchema,
  invoiceSearchSchema,
  versionOnlySchema,
  type InvoiceStatus,
  type LineKind,
  type SettlementStatus,
} from '@/features/invoices/api/invoice-contracts';
import {
  paymentAllocateSchema,
  paymentRecordSchema,
  refundSchema,
  reverseAllocationSchema,
  voidPaymentSchema,
  paymentSearchSchema,
  paymentTotalsRequestSchema,
  type PaymentMethod,
} from '@/features/invoices/api/payment-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { businessToday } from '@/lib/business-date';
import type { CapabilityKey } from '@/lib/capabilities';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
  mockRooms,
} from './access-fixtures';
import { mockContracts } from './contract-handlers';
import { execute, fail, validate } from './mock-results';
import { mockTenants } from './tenant-handlers';

export type StoredInvoice = {
  id: string;
  propertyId: string;
  code: string | null;
  contractId: string;
  contractCode: string;
  roomId: string;
  roomCode: string;
  month: string;
  status: InvoiceStatus;
  recipientName: string;
  isSettlement: boolean;
  issueDate: string | null;
  dueDate: string;
  total: number;
  paid: number;
  settlementStatus: SettlementStatus | null;
  version: number;
  lines?: StoredLine[];
  note?: string | null;
  cancelReason?: string | null;
  adjustments?: {
    id: string;
    amount: number;
    description: string;
    reason: string;
  }[];
};

export type StoredLine = {
  id: string;
  kind: LineKind;
  month: string;
  label: string | null;
  description: string | null;
  reason: string | null;
  amount: number;
};

export type StoredPayment = {
  id: string;
  propertyId: string;
  code: string;
  contractId: string | null;
  contractCode: string | null;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  version: number;
  allocations: StoredAllocation[];
  refunds?: { id: string; amount: number; reason: string }[];
  voidReason?: string;
  replacesPaymentId?: string;
  replacedByPaymentId?: string;
};

export type StoredAllocation = {
  id: string;
  invoiceId: string;
  amount: number;
  reversesAllocationId?: string;
  reason?: string;
};

export let mockInvoices: StoredInvoice[] = [];
export let mockPayments: StoredPayment[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();

export const resetInvoiceFixtures = () => {
  mockInvoices = [];
  mockPayments = [];
  receipts = new Map();
};

/** UI simulation of the invoice routes; the backend tests own the rules. */
export const createInvoiceHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const authorize = (
    request: Request,
    propertyId: string,
    capability: CapabilityKey,
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const access = mockPropertyAccess(fixtureActor(role).id, propertyId);
    if (!access || !mockProperties.some((p) => p.id === propertyId))
      return fail(404, 'resource_not_found');
    if (!access.effectiveCapabilities.includes(capability))
      return fail(403, 'forbidden');
  };

  // The schema reads only the summary fields, so the stored extras pass through unread.
  const summary = (invoice: StoredInvoice) => ({
    ...invoice,
    outstanding: invoice.total - invoice.paid,
    overdue:
      invoice.status === 'issued' &&
      invoice.total > invoice.paid &&
      invoice.dueDate < businessToday(),
  });

  const rentLine = (month: string, amount: number): StoredLine => ({
    id: crypto.randomUUID(),
    kind: 'rent',
    month,
    label: 'Tiền phòng',
    description: null,
    reason: null,
    amount,
  });

  // A seeded invoice without lines holds one rent line for its whole total.
  const linesOf = (invoice: StoredInvoice) =>
    (invoice.lines ??= [rentLine(invoice.month, invoice.total)]);

  const invoiceOf = (propertyId: string, invoiceId: string) =>
    mockInvoices.find(
      (invoice) =>
        invoice.id === invoiceId && invoice.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  /** A draft write: only a draft at the version the caller read. */
  const draftOf = (propertyId: string, invoiceId: string, version: number) => {
    const invoice = invoiceOf(propertyId, invoiceId);
    if (invoice.status !== 'draft') fail(409, 'lifecycle_conflict');
    if (invoice.version !== version) fail(409, 'concurrency_conflict');

    return invoice;
  };

  /** A correction: only an issued invoice at the version the caller read. */
  const issuedOf = (propertyId: string, invoiceId: string, version: number) => {
    const invoice = invoiceOf(propertyId, invoiceId);
    if (invoice.status !== 'issued') fail(409, 'lifecycle_conflict');
    if (invoice.version !== version) fail(409, 'concurrency_conflict');

    return invoice;
  };

  const changed = (invoice: StoredInvoice) => {
    invoice.version += 1;

    return { id: invoice.id, version: invoice.version };
  };

  const detail = (invoice: StoredInvoice) => ({
    ...summary(invoice),
    note: invoice.note ?? null,
    cancelReason: invoice.cancelReason ?? null,
    recipient: {
      tenantId: '60000000-0000-4000-8000-000000000001',
      name: invoice.recipientName,
      phone: null,
      email: null,
    },
    billingDay: null,
    priorOutstanding: 0,
    lines: linesOf(invoice).map((line) => ({
      serviceId: null,
      method: null,
      quantity: 1,
      unitAmount: null,
      chargeableDays: null,
      daysInMonth: null,
      occupantDays: null,
      finalizedChargeId: null,
      ...line,
    })),
    adjustments: (invoice.adjustments ?? []).map((adjustment) => ({
      ...adjustment,
      createdAt: '2026-11-25T03:00:00Z',
    })),
    allocations: mockPayments.flatMap((payment) =>
      payment.allocations
        .filter((row) => row.invoiceId === invoice.id)
        .map((row) => ({
          ...allocationOf(payment, row),
          paymentId: payment.id,
          paymentCode: payment.code,
        })),
    ),
    warnings: [],
    created: '2026-11-01T03:00:00Z',
    lastModified: '2026-11-01T03:00:00Z',
  });

  const draftFor = (propertyId: string, month: string, contractId: string) => {
    const contract = mockContracts.find(
      (item) => item.id === contractId && item.propertyId === propertyId,
    );
    const failure = (code: string, message: string) => ({
      contractId,
      contractCode: contract?.code ?? null,
      invoiceId: null,
      version: null,
      failure: { code, message, services: [] },
    });
    if (!contract)
      return failure('contract_not_found', 'Không tìm thấy hợp đồng.');
    if (contract.status !== 'active')
      return failure('contract_not_active', 'Hợp đồng không còn hiệu lực.');
    if (
      mockInvoices.some(
        (invoice) =>
          invoice.contractId === contractId &&
          invoice.month === month &&
          invoice.status !== 'cancelled',
      )
    )
      return failure('already_invoiced', 'Tháng này đã có hóa đơn.');

    const invoice: StoredInvoice = {
      id: crypto.randomUUID(),
      propertyId,
      code: null,
      contractId,
      contractCode: contract.code,
      roomId: contract.roomId,
      roomCode:
        mockRooms.find((room) => room.id === contract.roomId)?.code ?? '',
      month,
      status: 'draft',
      recipientName:
        mockTenants.find((tenant) => tenant.id === contract.holderTenantId)
          ?.fullName ?? '',
      isSettlement: false,
      issueDate: null,
      dueDate: businessToday(),
      total: contract.rentAmount,
      lines: [rentLine(month, contract.rentAmount)],
      paid: 0,
      settlementStatus: null,
      version: 1,
    };
    mockInvoices.push(invoice);

    return {
      contractId,
      contractCode: contract.code,
      invoiceId: invoice.id,
      version: invoice.version,
      failure: null,
    };
  };

  /** A create keyed by its Idempotency-Key: the same body answers the same again. */
  const once = (request: Request, text: string, work: () => JsonBodyType) => {
    const key = request.headers.get('Idempotency-Key');
    if (!key) return fail(400, 'validation_failed');
    const replay = receipts.get(key);

    if (replay) {
      if (replay.body !== text) return fail(409, 'idempotency_key_conflict');

      return replay.response;
    }

    const response = work();
    receipts.set(key, { body: text, response });

    return response;
  };

  const allocatedOf = (payment: StoredPayment) =>
    payment.allocations.reduce((sum, row) => sum + row.amount, 0);
  const refundedOf = (payment: StoredPayment) =>
    (payment.refunds ?? []).reduce((sum, row) => sum + row.amount, 0);
  const unallocatedOf = (payment: StoredPayment) =>
    payment.voidReason
      ? 0
      : payment.amount - allocatedOf(payment) - refundedOf(payment);

  const allocationOf = (payment: StoredPayment, row: StoredAllocation) => ({
    ...row,
    reversesAllocationId: row.reversesAllocationId ?? null,
    reversed: payment.allocations.some(
      (other) => other.reversesAllocationId === row.id,
    ),
    reason: row.reason ?? null,
    createdAt: '2026-11-20T03:00:00Z',
  });

  const paymentSummary = (payment: StoredPayment) => {
    const refunded = refundedOf(payment);

    return {
      ...payment,
      unallocated: unallocatedOf(payment),
      status: payment.voidReason
        ? 'voided'
        : refunded === 0
          ? 'recorded'
          : refunded >= payment.amount - allocatedOf(payment)
            ? 'refunded'
            : 'partially_refunded',
    };
  };

  const paymentDetail = (payment: StoredPayment) => ({
    ...paymentSummary(payment),
    allocated: allocatedOf(payment),
    refunded: refundedOf(payment),
    voidedAt: payment.voidReason ? '2026-11-26T03:00:00Z' : null,
    voidReason: payment.voidReason ?? null,
    replacesPaymentId: payment.replacesPaymentId ?? null,
    replacedByPaymentId: payment.replacedByPaymentId ?? null,
    allocations: payment.allocations.map((row) => {
      const invoice = mockInvoices.find((item) => item.id === row.invoiceId);

      return {
        ...allocationOf(payment, row),
        invoiceCode: invoice?.code ?? null,
        roomCode: invoice?.roomCode ?? '',
      };
    }),
    refunds: (payment.refunds ?? []).map((refund) => ({
      ...refund,
      refundDate: '2026-11-26',
      method: payment.method,
      reference: null,
      createdAt: '2026-11-26T03:00:00Z',
    })),
    created: '2026-11-20T03:00:00Z',
  });

  /** A payment write: only an open payment at the version the caller read. */
  const openPayment = (
    propertyId: string,
    paymentId: string,
    version: number,
  ) => {
    const payment = paymentOf(propertyId, paymentId);
    if (payment.voidReason) fail(409, 'lifecycle_conflict');
    if (payment.version !== version) fail(409, 'concurrency_conflict');

    return payment;
  };

  /** Takes an allocation back, so the invoice owes that money again. */
  const reverse = (
    payment: StoredPayment,
    row: StoredAllocation,
    reason: string,
  ) => {
    const invoice = mockInvoices.find((item) => item.id === row.invoiceId);

    if (invoice) {
      invoice.paid -= row.amount;
      invoice.settlementStatus = invoice.paid > 0 ? 'partially_paid' : 'unpaid';
      invoice.version += 1;
    }

    payment.allocations.push({
      id: crypto.randomUUID(),
      invoiceId: row.invoiceId,
      amount: -row.amount,
      reversesAllocationId: row.id,
      reason,
    });
  };

  const record = (
    propertyId: string,
    input: {
      amount: number;
      paymentDate: string;
      method: PaymentMethod;
      reference: string | null;
      note: string | null;
      allocations: { invoiceId: string; amount: number }[];
    },
    contractId: string | null,
  ) => {
    const contract = mockContracts.find(
      (item) => item.id === contractId && item.propertyId === propertyId,
    );
    const payment: StoredPayment = {
      id: crypto.randomUUID(),
      propertyId,
      code: `PAY-TRO01-${mockPayments.length + 1}`,
      contractId: contract?.id ?? null,
      contractCode: contract?.code ?? null,
      amount: input.amount,
      paymentDate: input.paymentDate,
      method: input.method,
      reference: input.reference,
      note: input.note,
      version: 1,
      allocations: [],
    };
    allocate(payment, input.allocations);
    mockPayments.push(payment);

    return payment;
  };

  const paymentOf = (propertyId: string, paymentId: string) =>
    mockPayments.find(
      (payment) =>
        payment.id === paymentId && payment.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  /** Adds allocations to a payment, paying down each invoice. */
  const allocate = (
    payment: StoredPayment,
    rows: readonly { invoiceId: string; amount: number }[],
  ) => {
    for (const row of rows) {
      const invoice = mockInvoices.find(
        (item) =>
          item.id === row.invoiceId && item.propertyId === payment.propertyId,
      );
      if (!invoice || invoice.status !== 'issued')
        return fail(409, 'lifecycle_conflict');
      if (payment.contractId && invoice.contractId !== payment.contractId)
        return fail(409, 'allocation_contract_mismatch');
      if (row.amount > invoice.total - invoice.paid)
        return fail(400, 'validation_failed', {
          Allocations: ['Số tiền phân bổ vượt quá số còn nợ.'],
        });
      invoice.paid += row.amount;
      invoice.settlementStatus =
        invoice.paid >= invoice.total ? 'paid' : 'partially_paid';
      invoice.version += 1;
      payment.allocations.push({ id: crypto.randomUUID(), ...row });
    }
  };

  /** Issued invoices that still owe money, oldest due date first. */
  const owing = (
    propertyId: string,
    input: {
      contractId: string | null;
      roomCode: string | null;
      overdueOnly: boolean | null;
      recipient: string | null;
      dueFrom: string | null;
      dueTo: string | null;
      minOutstanding: number | null;
      maxOutstanding: number | null;
    },
  ) =>
    mockInvoices
      .filter((invoice) => {
        const row = summary(invoice);

        return (
          invoice.propertyId === propertyId &&
          invoice.status === 'issued' &&
          row.outstanding > 0 &&
          (!input.contractId || invoice.contractId === input.contractId) &&
          (!input.roomCode || invoice.roomCode.includes(input.roomCode)) &&
          (!input.recipient ||
            invoice.recipientName
              .toUpperCase()
              .includes(input.recipient.toUpperCase())) &&
          (!input.overdueOnly || row.overdue) &&
          (!input.dueFrom || invoice.dueDate >= input.dueFrom) &&
          (!input.dueTo || invoice.dueDate <= input.dueTo) &&
          (input.minOutstanding === null ||
            row.outstanding >= input.minOutstanding) &&
          (input.maxOutstanding === null ||
            row.outstanding <= input.maxOutstanding)
        );
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const paymentsMatching = (
    propertyId: string,
    input: {
      contractId: string | null;
      code: string | null;
      from: string | null;
      to: string | null;
      method: PaymentMethod | null;
      unallocatedOnly: boolean | null;
    },
  ) =>
    mockPayments
      .filter(
        (payment) =>
          payment.propertyId === propertyId &&
          (!input.contractId || payment.contractId === input.contractId) &&
          (!input.code ||
            payment.code.toUpperCase().includes(input.code.toUpperCase())) &&
          (!input.from || payment.paymentDate >= input.from) &&
          (!input.to || payment.paymentDate <= input.to) &&
          (!input.method || payment.method === input.method) &&
          (!input.unallocatedOnly || payment.amount > allocatedOf(payment)),
      )
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const one = (
    method: 'get' | 'put' | 'post',
    route: string,
    capability: CapabilityKey,
    work: (invoiceId: string, propertyId: string, body: unknown) => unknown,
  ) =>
    http[method](`*${route}`, async ({ request, params }) => {
      const body: unknown = method === 'get' ? undefined : await request.json();

      return execute(() => {
        const propertyId = String(params.propertyId);
        authorize(request, propertyId, capability);

        return work(String(params.invoiceId), propertyId, body);
      });
    });

  return [
    one(
      'get',
      apiRoutes.invoices.detail(':propertyId', ':invoiceId'),
      'invoice.read',
      (invoiceId, propertyId) => detail(invoiceOf(propertyId, invoiceId)),
    ),
    one(
      'put',
      apiRoutes.invoices.detail(':propertyId', ':invoiceId'),
      'invoice.manage',
      (invoiceId, propertyId, body) => {
        const input = validate(draftSaveSchema, body);
        const invoice = draftOf(propertyId, invoiceId, input.version);
        invoice.dueDate = input.dueDate;
        invoice.note = input.note;
        invoice.lines = [
          ...linesOf(invoice).filter(
            (line) =>
              line.kind !== 'manual_charge' && line.kind !== 'manual_discount',
          ),
          ...input.lines.map((line) => ({
            id: crypto.randomUUID(),
            kind: line.kind,
            month: invoice.month,
            label: null,
            description: line.description,
            reason: line.reason,
            amount:
              line.kind === 'manual_discount' ? -line.amount : line.amount,
          })),
        ];
        invoice.total = Math.max(
          0,
          invoice.lines.reduce((sum, line) => sum + line.amount, 0),
        );

        return changed(invoice);
      },
    ),
    one(
      'post',
      apiRoutes.invoices.issue(':propertyId', ':invoiceId'),
      'invoice.manage',
      (invoiceId, propertyId, body) => {
        const { version } = validate(versionOnlySchema, body);
        const invoice = draftOf(propertyId, invoiceId, version);
        if (invoice.total <= 0 || invoice.dueDate < businessToday())
          fail(400, 'validation_failed', {
            DueDate: ['Hạn thanh toán không được trước hôm nay.'],
          });
        const issued = mockInvoices.filter(
          (other) => other.propertyId === propertyId && other.code,
        ).length;
        invoice.code = `INV-TRO01-${issued + 1}`;
        invoice.status = 'issued';
        invoice.issueDate = businessToday();
        invoice.settlementStatus = 'unpaid';

        return changed(invoice);
      },
    ),
    one(
      'post',
      apiRoutes.invoices.adjustments(':propertyId', ':invoiceId'),
      'invoice.correct',
      (invoiceId, propertyId, body) => {
        const input = validate(adjustInvoiceSchema, body);
        const invoice = issuedOf(propertyId, invoiceId, input.version);
        if (invoice.total + input.amount < invoice.paid)
          fail(400, 'validation_failed', {
            Amount: ['Tổng sau điều chỉnh thấp hơn số đã thanh toán.'],
          });
        invoice.total += input.amount;
        (invoice.adjustments ??= []).push({
          id: crypto.randomUUID(),
          amount: input.amount,
          description: input.description,
          reason: input.reason,
        });
        invoice.settlementStatus =
          invoice.paid >= invoice.total
            ? 'paid'
            : invoice.paid > 0
              ? 'partially_paid'
              : 'unpaid';

        return changed(invoice);
      },
    ),
    one(
      'post',
      apiRoutes.invoices.cancelIssued(':propertyId', ':invoiceId'),
      'invoice.correct',
      (invoiceId, propertyId, body) => {
        const input = validate(cancelIssuedSchema, body);
        const invoice = issuedOf(propertyId, invoiceId, input.version);
        if (invoice.paid > 0 || invoice.adjustments?.length)
          fail(409, 'lifecycle_conflict');
        invoice.status = 'cancelled';
        invoice.settlementStatus = null;
        invoice.cancelReason = input.reason;

        return changed(invoice);
      },
    ),
    one(
      'post',
      apiRoutes.invoices.cancel(':propertyId', ':invoiceId'),
      'invoice.manage',
      (invoiceId, propertyId, body) => {
        const input = validate(draftCancelSchema, body);
        const invoice = draftOf(propertyId, invoiceId, input.version);
        invoice.status = 'cancelled';
        invoice.cancelReason = input.reason;

        return changed(invoice);
      },
    ),
    http.post(
      `*${apiRoutes.invoices.search(':propertyId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'invoice.read');
          const input = validate(invoiceSearchSchema, body);
          const contains = (value: string | null, part: string | null) =>
            !part || (value ?? '').toUpperCase().includes(part.toUpperCase());
          const rows = mockInvoices
            .filter(
              (invoice) =>
                invoice.propertyId === propertyId &&
                contains(invoice.code, input.code) &&
                contains(invoice.roomCode, input.roomCode) &&
                contains(invoice.recipientName, input.recipient) &&
                (!input.contractId ||
                  invoice.contractId === input.contractId) &&
                (!input.month || invoice.month === input.month) &&
                (!input.status || invoice.status === input.status) &&
                (!input.dueFrom || invoice.dueDate >= input.dueFrom) &&
                (!input.dueTo || invoice.dueDate <= input.dueTo),
            )
            .sort((a, b) => b.month.localeCompare(a.month));
          const start = (input.page - 1) * input.pageSize;

          return {
            items: rows.slice(start, start + input.pageSize).map(summary),
            totalCount: rows.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        });
      },
    ),
    http.post(
      `*${apiRoutes.invoices.settlement(':propertyId')}`,
      async ({ request, params }) => {
        const propertyId = String(params.propertyId);
        const text = await request.text();

        return execute(() => {
          authorize(request, propertyId, 'invoice.manage');

          return once(request, text, () => {
            const { contractId } = validate(
              settlementRequestSchema,
              JSON.parse(text),
            );
            const contract = mockContracts.find(
              (item) =>
                item.id === contractId && item.propertyId === propertyId,
            );
            if (!contract) return fail(404, 'resource_not_found');
            if (contract.status !== 'ended')
              return fail(409, 'lifecycle_conflict');
            const drafts = mockInvoices.filter(
              (invoice) =>
                invoice.contractId === contractId && invoice.status === 'draft',
            );
            for (const draft of drafts) draft.status = 'cancelled';
            const made: StoredInvoice = {
              id: crypto.randomUUID(),
              propertyId,
              code: null,
              contractId,
              contractCode: contract.code,
              roomId: contract.roomId,
              roomCode:
                mockRooms.find((room) => room.id === contract.roomId)?.code ??
                '',
              month: businessToday().slice(0, 7),
              status: 'draft',
              recipientName: '',
              isSettlement: true,
              issueDate: null,
              dueDate: businessToday(),
              total: 500000,
              paid: 0,
              settlementStatus: null,
              version: 1,
            };
            mockInvoices.push(made);

            return {
              invoiceId: made.id,
              version: made.version,
              cancelledDrafts: drafts.length,
              reducedAmount: 0,
              reversedAllocations: 0,
            };
          });
        });
      },
    ),
    http.post(
      `*${apiRoutes.invoices.drafts(':propertyId')}`,
      async ({ request, params }) => {
        const propertyId = String(params.propertyId);
        const text = await request.text();

        return execute(() => {
          authorize(request, propertyId, 'invoice.manage');

          return once(request, text, () => {
            const input = validate(draftsRequestSchema, JSON.parse(text));

            return {
              results: input.contractIds.map((contractId) =>
                draftFor(propertyId, input.month, contractId),
              ),
            };
          });
        });
      },
    ),
    ...paymentHandlers(),
  ];

  function paymentHandlers() {
    const post = (
      route: string,
      answer: (
        propertyId: string,
        body: unknown,
        params: Record<string, unknown>,
      ) => unknown,
      capability: CapabilityKey = 'payment.record',
    ) =>
      http.post(`*${route}`, async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, capability);

          return answer(propertyId, body, params);
        });
      });

    return [
      post(apiRoutes.payments.search(':propertyId'), (propertyId, body) => {
        const input = validate(paymentSearchSchema, body);
        const rows = paymentsMatching(propertyId, input);
        const start = (input.page - 1) * input.pageSize;

        return {
          items: rows.slice(start, start + input.pageSize).map(paymentSummary),
          totalCount: rows.length,
          page: input.page,
          pageSize: input.pageSize,
        };
      }),
      post(apiRoutes.payments.totals(':propertyId'), (propertyId, body) => {
        const rows = paymentsMatching(
          propertyId,
          validate(paymentTotalsRequestSchema, body),
        );
        const of = (method?: PaymentMethod) =>
          rows
            .filter((row) => !method || row.method === method)
            .reduce((sum, row) => sum + row.amount, 0);

        return {
          count: rows.length,
          total: of(),
          cash: of('cash'),
          bankTransfer: of('bank_transfer'),
        };
      }),
      http.get(
        `*${apiRoutes.payments.detail(':propertyId', ':paymentId')}`,
        ({ request, params }) =>
          execute(() => {
            const propertyId = String(params.propertyId);
            authorize(request, propertyId, 'payment.record');

            return paymentDetail(
              paymentOf(propertyId, String(params.paymentId)),
            );
          }),
      ),
      http.post(
        `*${apiRoutes.payments.collection(':propertyId')}`,
        async ({ request, params }) => {
          const propertyId = String(params.propertyId);
          const text = await request.text();

          return execute(() => {
            authorize(request, propertyId, 'payment.record');

            return once(request, text, () => {
              const input = validate(paymentRecordSchema, JSON.parse(text));
              const payment = record(propertyId, input, input.contractId);

              return { id: payment.id, version: payment.version };
            });
          }, 201);
        },
      ),
      http.post(
        `*${apiRoutes.payments.allocations(':propertyId', ':paymentId')}`,
        async ({ request, params }) => {
          const body: unknown = await request.json();

          return execute(() => {
            const propertyId = String(params.propertyId);
            authorize(request, propertyId, 'payment.record');
            const payment = paymentOf(propertyId, String(params.paymentId));
            const input = validate(
              paymentAllocateSchema(String(unallocatedOf(payment))),
              body,
            );
            if (input.version !== payment.version)
              return fail(409, 'concurrency_conflict');
            allocate(payment, input.allocations);
            payment.version += 1;

            return { id: payment.id, version: payment.version };
          });
        },
      ),
      post(
        apiRoutes.payments.reverseAllocation(
          ':propertyId',
          ':paymentId',
          ':allocationId',
        ),
        (propertyId, body, params) => {
          const input = validate(reverseAllocationSchema, body);
          const payment = openPayment(
            propertyId,
            String(params.paymentId),
            input.version,
          );
          const row = payment.allocations.find(
            (item) => item.id === params.allocationId,
          );
          if (
            !row ||
            row.reversesAllocationId ||
            payment.allocations.some(
              (other) => other.reversesAllocationId === row.id,
            )
          )
            return fail(409, 'lifecycle_conflict');
          reverse(payment, row, input.reason);
          payment.version += 1;

          return { id: payment.id, version: payment.version };
        },
        'payment.correct',
      ),
      post(
        apiRoutes.payments.void(':propertyId', ':paymentId'),
        (propertyId, body, params) => {
          const input = validate(voidPaymentSchema, body);
          const payment = openPayment(
            propertyId,
            String(params.paymentId),
            input.version,
          );
          if (refundedOf(payment) > 0) return fail(409, 'lifecycle_conflict');
          for (const row of [...payment.allocations])
            if (
              !row.reversesAllocationId &&
              !payment.allocations.some(
                (other) => other.reversesAllocationId === row.id,
              )
            )
              reverse(payment, row, input.reason);
          payment.voidReason = input.reason;
          payment.version += 1;
          if (!input.replacement)
            return { id: payment.id, version: payment.version };

          const replacement = record(
            propertyId,
            input.replacement,
            payment.contractId,
          );
          replacement.replacesPaymentId = payment.id;
          payment.replacedByPaymentId = replacement.id;

          return { id: replacement.id, version: replacement.version };
        },
        'payment.correct',
      ),
      post(
        apiRoutes.payments.refunds(':propertyId', ':paymentId'),
        (propertyId, body, params) => {
          const payment = paymentOf(propertyId, String(params.paymentId));
          const input = validate(
            refundSchema(String(unallocatedOf(payment))),
            body,
          );
          openPayment(propertyId, payment.id, input.version);
          (payment.refunds ??= []).push({
            id: crypto.randomUUID(),
            amount: input.amount,
            reason: input.reason,
          });
          payment.version += 1;

          return { id: payment.id, version: payment.version };
        },
        'payment.correct',
      ),
      post(
        apiRoutes.debt.search(':propertyId'),
        (propertyId, body) => {
          const input = validate(debtSearchSchema, body);
          const rows = owing(propertyId, input).map((invoice) => ({
            ...summary(invoice),
            invoiceId: invoice.id,
          }));
          const start = (input.page - 1) * input.pageSize;

          return {
            items: rows.slice(start, start + input.pageSize),
            totalCount: rows.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        },
        'invoice.read',
      ),
      post(
        apiRoutes.debt.totals(':propertyId'),
        (propertyId, body) => {
          const rows = owing(
            propertyId,
            validate(debtTotalsRequestSchema, body),
          ).map(summary);

          return {
            invoiceCount: rows.length,
            outstanding: rows.reduce((sum, row) => sum + row.outstanding, 0),
            overdue: rows
              .filter((row) => row.overdue)
              .reduce((sum, row) => sum + row.outstanding, 0),
          };
        },
        'invoice.read',
      ),
    ];
  }
};
