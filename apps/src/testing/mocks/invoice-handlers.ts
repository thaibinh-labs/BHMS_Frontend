import { http, type JsonBodyType } from 'msw';

import {
  draftCancelSchema,
  draftSaveSchema,
  draftsRequestSchema,
  invoiceSearchSchema,
  versionOnlySchema,
  type InvoiceStatus,
  type LineKind,
  type SettlementStatus,
} from '@/features/invoices/api/invoice-contracts';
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

export let mockInvoices: StoredInvoice[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();

export const resetInvoiceFixtures = () => {
  mockInvoices = [];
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
    adjustments: [],
    allocations: [],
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
      `*${apiRoutes.invoices.drafts(':propertyId')}`,
      async ({ request, params }) => {
        const propertyId = String(params.propertyId);
        const text = await request.text();

        return execute(() => {
          authorize(request, propertyId, 'invoice.manage');
          const key = request.headers.get('Idempotency-Key');
          if (!key) return fail(400, 'validation_failed');
          const replay = receipts.get(key);

          if (replay) {
            if (replay.body !== text)
              return fail(409, 'idempotency_key_conflict');

            return replay.response;
          }

          const input = validate(draftsRequestSchema, JSON.parse(text));
          const response = {
            results: input.contractIds.map((contractId) =>
              draftFor(propertyId, input.month, contractId),
            ),
          };
          receipts.set(key, { body: text, response });

          return response;
        });
      },
    ),
  ];
};
