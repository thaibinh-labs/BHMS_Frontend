import { http, type JsonBodyType } from 'msw';

import {
  draftsRequestSchema,
  invoiceSearchSchema,
  type InvoiceStatus,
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

  const summary = (invoice: StoredInvoice) => ({
    ...invoice,
    outstanding: invoice.total - invoice.paid,
    overdue:
      invoice.status === 'issued' &&
      invoice.total > invoice.paid &&
      invoice.dueDate < businessToday(),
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

  return [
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
