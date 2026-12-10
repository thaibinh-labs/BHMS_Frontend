import { http } from 'msw';

import {
  searchKinds,
  searchRequestSchema,
  type SearchItem,
  type SearchKind,
} from '@/features/search/api/search-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';
import { financialDataset } from './financial-report-handlers';
import { execute, fail, validate } from './mock-results';
import { reportDataset } from './report-handlers';

const capabilityOf: Record<SearchKind, string> = {
  room: 'report.operational.read',
  tenant: 'tenant.read',
  contract: 'contract.read',
  invoice: 'invoice.read',
  debt: 'invoice.read',
};

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .toLowerCase();
const code = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();
const digitsOf = (value: string) => value.replace(/\D/g, '');
const phoneShaped = (value: string) =>
  /^[\d+\s().-]+$/.test(value) && digitsOf(value).length >= 3;
const mask = (phone: string) =>
  phone.length <= 3
    ? phone
    : `${'*'.repeat(phone.length - 3)}${phone.slice(-3)}`;

/** Search over the report datasets, with the scope, masking and grouping the contract names. */
export const createSearchHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => [
  http.post(`*${apiRoutes.search}`, async ({ request }) => {
    const body: unknown = await request.json();

    return execute(() => {
      const input = validate(searchRequestSchema, body);
      const role = authenticate(request);
      if (!role) return fail(401, 'authentication_required');
      const actor = fixtureActor(role);
      const can = (propertyId: string, capability: string) =>
        mockPropertyAccess(
          actor.id,
          propertyId,
        )?.effectiveCapabilities.includes(capability as never) ?? false;
      const readable = (kind: SearchKind) =>
        mockProperties
          .map((property) => property.id)
          .filter((propertyId) => can(propertyId, capabilityOf[kind]));
      const requested = input.kinds ?? [...searchKinds];
      const allowed = requested.filter((kind) => readable(kind).length > 0);
      if (allowed.length === 0) return fail(403, 'forbidden');

      const term = code(input.term);
      const name = plain(input.term.trim());
      const digits = digitsOf(input.term);

      const items = (kind: SearchKind): SearchItem[] => {
        const scope = readable(kind);
        const base = (
          row: { id: string; propertyId: string; propertyCode: string },
          rest: Omit<SearchItem, 'kind' | 'id' | 'propertyId' | 'propertyCode'>,
        ): SearchItem => ({
          kind,
          id: row.id,
          propertyId: row.propertyId,
          propertyCode: row.propertyCode,
          ...rest,
        });
        const empty = {
          phone: null,
          isOverdue: null,
          outstanding: null,
          dueDate: null,
        };

        switch (kind) {
          case 'room':
            return reportDataset.rooms
              .filter(
                (room) =>
                  scope.includes(room.propertyId) &&
                  code(room.code).includes(term),
              )
              .map((room) =>
                base(room, {
                  ...empty,
                  code: room.code,
                  title: room.code,
                  roomCode: room.code,
                  state: room.status,
                  matchedOn: 'code',
                  isExactMatch: code(room.code) === term,
                }),
              );
          case 'contract':
            return reportDataset.contracts
              .filter(
                (contract) =>
                  scope.includes(contract.propertyId) &&
                  code(contract.code).includes(term),
              )
              .map((contract) =>
                base(contract, {
                  ...empty,
                  code: contract.code,
                  title: contract.code,
                  roomCode: contract.roomCode,
                  state: contract.status,
                  matchedOn: 'code',
                  isExactMatch: code(contract.code) === term,
                }),
              );
          case 'invoice':
            return financialDataset.debt
              .filter(
                (row) =>
                  scope.includes(row.propertyId) &&
                  code(row.code).includes(term),
              )
              .map((row) =>
                base(
                  { ...row, id: row.invoiceId },
                  {
                    ...empty,
                    code: row.code,
                    title: row.code,
                    roomCode: row.roomCode,
                    state: 'issued',
                    matchedOn: 'code',
                    isExactMatch: code(row.code) === term,
                  },
                ),
              );
          case 'debt':
            return financialDataset.debt
              .filter(
                (row) =>
                  scope.includes(row.propertyId) &&
                  BigInt(row.outstanding) > 0n &&
                  (!input.debtState ||
                    (input.debtState === 'overdue'
                      ? row.overdue
                      : row.settlementStatus === input.debtState)) &&
                  [row.code, row.contractCode, row.roomCode].some((value) =>
                    code(value).includes(term),
                  ),
              )
              .map((row) =>
                base(
                  { ...row, id: row.invoiceId },
                  {
                    code: row.code,
                    title: row.code,
                    roomCode: row.roomCode,
                    state: row.settlementStatus,
                    matchedOn: 'code',
                    isExactMatch: code(row.code) === term,
                    phone: null,
                    isOverdue: row.overdue,
                    outstanding: row.outstanding,
                    dueDate: row.dueDate,
                  },
                ),
              );
          case 'tenant':
            return reportDataset.occupants
              .filter((occupant) => scope.includes(occupant.propertyId))
              .flatMap((occupant) => {
                const byName = plain(occupant.tenantName).includes(name);
                const byPhone =
                  phoneShaped(input.term) &&
                  digitsOf(occupant.tenantPhone ?? '').includes(digits);
                if (!byName && !byPhone) return [];

                return [
                  base(
                    { ...occupant, id: occupant.tenantId },
                    {
                      ...empty,
                      code: occupant.tenantName,
                      title: occupant.tenantName,
                      roomCode: null,
                      state: 'active',
                      matchedOn: byName ? 'name' : 'phone',
                      isExactMatch: plain(occupant.tenantName) === name,
                      phone: occupant.tenantPhone
                        ? can(occupant.propertyId, 'tenant.sensitive.read')
                          ? occupant.tenantPhone
                          : mask(occupant.tenantPhone)
                        : null,
                    },
                  ),
                ];
              });
        }
      };

      const pageSize = input.pageSize ?? 10;

      return {
        generatedAt: new Date().toISOString(),
        groups: searchKinds
          .filter((kind) => allowed.includes(kind))
          .map((kind) => {
            const found = items(kind).sort(
              (a, b) =>
                Number(b.isExactMatch) - Number(a.isExactMatch) ||
                a.code.localeCompare(b.code),
            );

            return {
              kind,
              totalCount: found.length,
              items: found.slice(0, pageSize),
            };
          }),
        deniedKinds: requested.filter((kind) => !allowed.includes(kind)),
        canSearchDocumentNumber: mockProperties.some((property) =>
          can(property.id, 'tenant.sensitive.read'),
        ),
      };
    });
  }),
];
