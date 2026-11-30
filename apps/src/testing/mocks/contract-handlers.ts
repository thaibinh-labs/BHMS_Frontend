import { http, HttpResponse, type JsonBodyType } from 'msw';
import { z } from 'zod';

import {
  contractActivateSchema,
  contractCancelSchema,
  contractCloseSchema,
  contractCreateSchema,
  contractMoveInSchema,
  contractParticipantsSchema,
  depositRecordSchema,
  depositSearchSchema,
  depositVoidSchema,
  contractSearchSchema,
  contractUpdateSchema,
  missingTermValues,
  type Contract,
  type ContractCreate,
  type HandoverMeter,
} from '@/features/contracts/api/contract-contracts';
import { tenantStatusChangeSchema } from '@/features/tenants/api/tenant-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { CapabilityKey } from '@/lib/capabilities';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
  mockRooms,
} from './access-fixtures';
import { mockTenants } from './tenant-handlers';

type StoredContract = ContractCreate & {
  id: string;
  propertyId: string;
  code: string;
  status: Contract['status'];
  version: number;
  createdAt: string;
  rentAmount: number;
  holderTenantId: string;
  coTenantIds?: string[];
  occupants?: { tenantId: string; plannedStartDate: string }[];
  deposits?: StoredDeposit[];
  attachments?: StoredAttachment[];
  signedOn?: string | null;
  movedInOn?: string | null;
  occupantsActive?: boolean;
  occupantStatus?: 'planned' | 'active' | 'ended' | 'cancelled';
  cancelReason?: string | null;
  cancelledAt?: string | null;
  closedAt?: string | null;
  closureReason?: string | null;
  actualEndDate?: string | null;
  /** The Meters the next handover asks for; a Room without Meters has none. */
  handoverMeters?: HandoverMeter[];
};

/** The same answer the server gives when the readings do not match the Room's Meters. */
const readingsMismatch = (
  contract: StoredContract,
  readings: readonly { meterId: string; value: number }[] | undefined,
) => {
  const meters = contract.handoverMeters ?? [];
  const given = readings ?? [];
  const below = given.some((row) => {
    const meter = meters.find((candidate) => candidate.meterId === row.meterId);

    return meter?.latestValue != null && row.value < meter.latestValue;
  });
  if (
    below ||
    given.length !== meters.length ||
    given.some((row) => !meters.some((meter) => meter.meterId === row.meterId))
  )
    return {
      Readings: ['Give exactly one reading for each Meter of the Room.'],
    };

  return undefined;
};

export type StoredAttachment = {
  id: string;
  contentType: string;
  size: number;
  uploadedAt: string;
  bytes: ArrayBuffer;
};

const startsWith = (bytes: Uint8Array, text: string) =>
  [...text].every((char, index) => bytes[index] === char.charCodeAt(0));

/** A small subset of the server's magic-byte check, enough for the mock. */
const sniffContentType = (bytes: Uint8Array) =>
  bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    ? 'image/jpeg'
    : bytes[0] === 0x89 && bytes[1] === 0x50
      ? 'image/png'
      : startsWith(bytes, '%PDF-')
        ? 'application/pdf'
        : null;

const publicAttachment = ({
  id,
  contentType,
  size,
  uploadedAt,
}: StoredAttachment) => ({
  id,
  contentType,
  size,
  uploadedAt,
});

export type StoredDeposit = {
  id: string;
  amount: number;
  collectedOn: string;
  method: 'cash' | 'bank_transfer';
  reference: string | null;
  status: 'collected' | 'held' | 'voided';
  voidReason: string | null;
  voidedAt: string | null;
  recordedAt: string;
};

export let mockContracts: StoredContract[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();
let counters = new Map<string, number>();

export const resetContractFixtures = () => {
  mockContracts = [];
  receipts = new Map();
  counters = new Map();
};

/** UI simulation of the draft contract; activation, deposits and files remain backend acceptance. */
export const createContractHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const fail = (
    status: number,
    code: string,
    errors?: Record<string, string[]>,
  ): never => {
    throw { status, code, errors };
  };

  const execute = async (work: () => unknown | Promise<unknown>) => {
    try {
      const data = await work();

      return data instanceof HttpResponse
        ? data
        : HttpResponse.json(data as JsonBodyType);
    } catch (cause) {
      const fault = cause as {
        status?: number;
        code?: string;
        errors?: Record<string, string[]>;
      };

      return HttpResponse.json(
        {
          title: 'Không thể hoàn tất yêu cầu.',
          code: fault.code ?? 'unexpected_error',
          errors: fault.errors,
        },
        { status: fault.status ?? 500 },
      );
    }
  };

  const authorize = (
    request: Request,
    propertyId: string,
    ...needed: CapabilityKey[]
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const access = mockPropertyAccess(fixtureActor(role).id, propertyId);
    if (!access || !mockProperties.some((p) => p.id === propertyId))
      return fail(404, 'resource_not_found');
    const can = (capability: CapabilityKey) =>
      access.effectiveCapabilities.includes(capability);
    if (!needed.every(can)) return fail(403, 'forbidden');

    return { can };
  };

  const validate = <S extends z.ZodType>(
    schema: S,
    input: unknown,
  ): z.output<S> => {
    const result = schema.safeParse(input);
    if (!result.success)
      return fail(
        400,
        'validation_failed',
        Object.fromEntries(
          result.error.issues.map((issue) => [
            issue.path
              .map((part) =>
                String(part).replace(/^./, (first) => first.toUpperCase()),
              )
              .join('.'),
            [issue.message],
          ]),
        ),
      );

    return result.data;
  };

  const find = (propertyId: string, contractId: string) =>
    mockContracts.find(
      (contract) =>
        contract.id === contractId && contract.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  const eligibleHolder = (propertyId: string, tenantId: string) =>
    mockTenants.find(
      (tenant) =>
        tenant.id === tenantId &&
        tenant.propertyIds.includes(propertyId) &&
        tenant.status === 'active' &&
        (tenant.phone || tenant.email),
    ) ??
    fail(400, 'validation_failed', {
      PrimaryContractHolderTenantId: ['The holder is not eligible.'],
    });

  const roomOf = (propertyId: string, roomId: string) => {
    const room = mockRooms.find(
      (candidate) =>
        candidate.id === roomId && candidate.propertyId === propertyId,
    );
    if (!room) return fail(404, 'resource_not_found');
    if (room.status === 'inactive') return fail(409, 'lifecycle_conflict');

    return room;
  };

  const isMember = (contract: StoredContract, tenantId: string) =>
    contract.holderTenantId === tenantId ||
    (contract.coTenantIds ?? []).includes(tenantId) ||
    (contract.occupants ?? []).some(
      (occupant) => occupant.tenantId === tenantId,
    );

  const readableTenant = (propertyId: string, tenantId: string) =>
    mockTenants.find(
      (tenant) =>
        tenant.id === tenantId && tenant.propertyIds.includes(propertyId),
    )?.id ?? fail(404, 'resource_not_found');

  const standing = (contract: StoredContract) =>
    contract.deposits?.find((deposit) => deposit.status !== 'voided');

  const writableForFiles = (contract: StoredContract) =>
    contract.status === 'draft' ||
    contract.status === 'pending_signature' ||
    contract.status === 'active';

  /** In the order the server lists them; empty once the Contract is no longer waiting to be signed. */
  const blockersOf = (contract: StoredContract) => {
    if (contract.status !== 'draft' && contract.status !== 'pending_signature')
      return [];
    const room = mockRooms.find(
      (candidate) => candidate.id === contract.roomId,
    );
    const occupants = contract.occupants ?? [];
    const held = mockContracts.some(
      (other) =>
        other !== contract &&
        other.roomId === contract.roomId &&
        other.status === 'active',
    );
    const deposited = contract.deposits?.some(
      (deposit) => deposit.status === 'collected' || deposit.status === 'held',
    );

    return [
      (room?.status !== 'available' || held) && 'room_not_available',
      Number(contract.agreedDepositAmount ?? 0) > 0 &&
        !deposited &&
        'deposit_required',
      occupants.length === 0 && 'no_occupants',
      occupants.some(
        (occupant) =>
          mockTenants.find((tenant) => tenant.id === occupant.tenantId)
            ?.status !== 'active',
      ) && 'participant_not_eligible',
      occupants.length > (room?.capacity ?? 1) && 'capacity_exceeded',
    ].filter((blocker): blocker is string => Boolean(blocker));
  };

  const missing = (contract: StoredContract) =>
    missingTermValues.filter(
      (term) =>
        (term === 'BillingDay' && contract.billingDay === null) ||
        (term === 'ChargeStartBasis' && contract.chargeStartBasis === null) ||
        (term === 'AgreedDepositAmount' &&
          contract.agreedDepositAmount === null),
    );

  const updated = ({
    id,
    propertyId,
    code,
    status,
    version,
  }: StoredContract) => ({
    id,
    propertyId,
    code,
    status,
    version,
  });

  const detail = (contract: StoredContract, manage: boolean) => {
    const room = mockRooms.find(
      (candidate) => candidate.id === contract.roomId,
    );
    const holder = mockTenants.find(
      (tenant) => tenant.id === contract.holderTenantId,
    );

    return {
      ...updated(contract),
      createdAt: contract.createdAt,
      roomId: contract.roomId,
      roomCode: room?.code ?? '',
      startDate: contract.startDate,
      plannedEndDate: contract.plannedEndDate,
      roomStatus: room?.status ?? 'available',
      roomCapacity: room?.capacity ?? 1,
      occupantCount: contract.occupants?.length ?? 0,
      signedOn: contract.signedOn ?? null,
      signedAt: contract.signedOn ? `${contract.signedOn}T03:00:00Z` : null,
      movedInOn: contract.movedInOn ?? null,
      actualEndDate: contract.actualEndDate ?? null,
      closureReason: contract.closureReason ?? null,
      closedAt: contract.closedAt ?? null,
      cancelReason: contract.cancelReason ?? null,
      cancelledAt: contract.cancelledAt ?? null,
      activationBlockers: blockersOf(contract),
      handoverMeters:
        contract.status === 'ended' || contract.status === 'cancelled'
          ? []
          : contract.handoverMeters ?? [],
      terms: {
        rentAmount: contract.rentAmount,
        currency: 'VND',
        billingCycle: 'monthly',
        billingDay: contract.billingDay,
        chargeStartBasis: contract.chargeStartBasis,
        agreedDepositAmount: contract.agreedDepositAmount,
        textTerms: contract.textTerms,
        note: contract.note,
      },
      termsLocked: standing(contract) !== undefined,
      deposits: contract.deposits ?? [],
      attachments: (contract.attachments ?? []).map(publicAttachment),
      missingTerms: missing(contract),
      primaryHolderPhone: holder?.phone ?? null,
      // Absent, not null, for a reader without contract.manage.
      ...(manage
        ? {
            members: [contract.holderTenantId, ...(contract.coTenantIds ?? [])]
              .map((tenantId) =>
                mockTenants.find((tenant) => tenant.id === tenantId),
              )
              .filter((tenant): tenant is NonNullable<typeof tenant> =>
                Boolean(tenant),
              )
              .map((tenant) => ({
                tenantId: tenant.id,
                fullName: tenant.fullName,
                phone: tenant.phone,
                email: tenant.email,
                role:
                  tenant.id === contract.holderTenantId
                    ? 'primary_contract_holder'
                    : 'co_tenant',
                isPrimary: tenant.id === contract.holderTenantId,
              })),
            occupants: (contract.occupants ?? []).map((occupant) => ({
              tenantId: occupant.tenantId,
              fullName:
                mockTenants.find((tenant) => tenant.id === occupant.tenantId)
                  ?.fullName ?? '',
              status:
                contract.occupantStatus ??
                (contract.occupantsActive ? 'active' : 'planned'),
              startDate: occupant.plannedStartDate,
              endDate: null,
            })),
          }
        : {}),
    };
  };

  return [
    http.post(
      `*${apiRoutes.contracts.search(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const raw = (await request.json().catch(() => ({}))) as Record<
            string,
            unknown
          >;
          const { can } = authorize(request, propertyId, 'contract.read');
          if (raw.holderName != null && !can('contract.manage'))
            return fail(403, 'forbidden');
          const input = validate(contractSearchSchema, raw);
          const matches = mockContracts
            .filter(
              (contract) =>
                contract.propertyId === propertyId &&
                (!input.code ||
                  contract.code
                    .toLowerCase()
                    .includes(input.code.toLowerCase())) &&
                (!input.roomId || contract.roomId === input.roomId) &&
                (!input.status || contract.status === input.status) &&
                (!input.startFrom || contract.startDate >= input.startFrom) &&
                (!input.startTo || contract.startDate <= input.startTo) &&
                (!input.holderName ||
                  mockTenants
                    .find((tenant) => tenant.id === contract.holderTenantId)
                    ?.fullName.toLowerCase()
                    .includes(input.holderName.toLowerCase())),
            )
            .sort((a, b) => b.code.localeCompare(a.code));
          const start = (input.page - 1) * input.pageSize;

          return {
            items: matches
              .slice(start, start + input.pageSize)
              .map((contract) => {
                const holder = mockTenants.find(
                  (tenant) => tenant.id === contract.holderTenantId,
                );

                return {
                  id: contract.id,
                  code: contract.code,
                  roomId: contract.roomId,
                  roomCode:
                    mockRooms.find((room) => room.id === contract.roomId)
                      ?.code ?? '',
                  status: contract.status,
                  startDate: contract.startDate,
                  plannedEndDate: contract.plannedEndDate,
                  rentAmount: contract.rentAmount,
                  holderName: can('contract.manage')
                    ? holder?.fullName ?? null
                    : null,
                  holderPhone: holder?.phone ?? null,
                  version: contract.version,
                };
              }),
            totalCount: matches.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const text = await request.text();
          authorize(request, propertyId, 'contract.manage');
          const key = request.headers.get('Idempotency-Key');
          if (!key) return fail(400, 'validation_failed');
          const replay = receipts.get(key);

          if (replay) {
            if (replay.body !== text)
              return fail(409, 'idempotency_key_conflict');

            return HttpResponse.json(replay.response, { status: 201 });
          }

          const input = validate(contractCreateSchema, JSON.parse(text));
          const room = roomOf(propertyId, input.roomId);
          eligibleHolder(propertyId, input.primaryContractHolderTenantId);
          const property = mockProperties.find((p) => p.id === propertyId);
          const next = (counters.get(propertyId) ?? 0) + 1;
          counters.set(propertyId, next);
          const contract: StoredContract = {
            ...input,
            id: crypto.randomUUID(),
            propertyId,
            code: `HD-${property?.code ?? 'P'}-${String(next).padStart(4, '0')}`,
            status: 'draft',
            version: 1,
            createdAt: new Date().toISOString(),
            rentAmount: input.rentAmount ?? Number(room.currentRentalAmount),
            holderTenantId: input.primaryContractHolderTenantId,
          };
          mockContracts.push(contract);
          const response = {
            id: contract.id,
            propertyId,
            code: contract.code,
            version: contract.version,
          };
          receipts.set(key, { body: text, response });

          return HttpResponse.json(response, { status: 201 });
        }),
    ),
    http.get(
      `*${apiRoutes.contracts.detail(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          const { can } = authorize(request, propertyId, 'contract.read');

          return detail(
            find(propertyId, String(params.contractId)),
            can('contract.manage'),
          );
        }),
    ),
    http.put(
      `*${apiRoutes.contracts.detail(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractUpdateSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          if (contract.status !== 'draft')
            return fail(409, 'lifecycle_conflict');
          roomOf(propertyId, input.roomId);

          if (standing(contract)) {
            const locked = [
              input.roomId !== contract.roomId && 'RoomId',
              input.rentAmount !== contract.rentAmount && 'RentAmount',
              input.agreedDepositAmount !== contract.agreedDepositAmount &&
                'AgreedDepositAmount',
            ].filter((name): name is string => Boolean(name));
            if (locked.length)
              return fail(
                400,
                'validation_failed',
                Object.fromEntries(locked.map((name) => [name, ['Locked.']])),
              );
          }

          const { version, ...terms } = input;
          void version;
          Object.assign(contract, terms, { version: contract.version + 1 });

          return updated(contract);
        }),
    ),
    http.put(
      `*${apiRoutes.contracts.participants(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractParticipantsSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          if (contract.status !== 'draft')
            return fail(409, 'lifecycle_conflict');
          if (standing(contract))
            return fail(400, 'validation_failed', {
              Participants: ['Locked by a deposit.'],
            });
          const everyone = [
            input.primaryContractHolderTenantId,
            ...input.coTenantIds,
            ...input.occupants.map((occupant) => occupant.tenantId),
          ];
          for (const tenantId of everyone)
            if (
              !mockTenants.some(
                (tenant) =>
                  tenant.id === tenantId &&
                  tenant.propertyIds.includes(propertyId) &&
                  tenant.status === 'active',
              )
            )
              return fail(400, 'validation_failed', {
                CoTenantIds: ['A participant is not eligible.'],
              });
          const room = mockRooms.find(
            (candidate) => candidate.id === contract.roomId,
          );
          if (input.occupants.length > (room?.capacity ?? 1))
            return fail(400, 'validation_failed', {
              Occupants: ['More Occupants than the Room capacity.'],
            });
          contract.holderTenantId = input.primaryContractHolderTenantId;
          contract.coTenantIds = input.coTenantIds;
          contract.occupants = input.occupants.map((occupant) => ({
            tenantId: occupant.tenantId,
            plannedStartDate: occupant.plannedStartDate ?? contract.startDate,
          }));
          contract.version += 1;

          return updated(contract);
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.deposits(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const text = await request.text();
          authorize(request, propertyId, 'deposit.record');
          const key = request.headers.get('Idempotency-Key');
          if (!key) return fail(400, 'validation_failed');
          const replay = receipts.get(key);

          if (replay) {
            if (replay.body !== text)
              return fail(409, 'idempotency_key_conflict');

            return HttpResponse.json(replay.response, { status: 201 });
          }

          const contract = find(propertyId, String(params.contractId));
          if (
            contract.status !== 'draft' &&
            contract.status !== 'pending_signature'
          )
            return fail(409, 'lifecycle_conflict');
          const input = validate(depositRecordSchema, JSON.parse(text));
          if (!contract.agreedDepositAmount)
            return fail(409, 'lifecycle_conflict');
          if (input.amount !== contract.agreedDepositAmount)
            return fail(400, 'validation_failed', {
              Amount: ['The amount must equal the agreed deposit.'],
            });
          if (standing(contract)) return fail(409, 'duplicate_resource');
          const deposit: StoredDeposit = {
            id: crypto.randomUUID(),
            amount: input.amount,
            collectedOn: input.collectedOn,
            method: input.method,
            reference: input.reference,
            status: 'collected',
            voidReason: null,
            voidedAt: null,
            recordedAt: new Date().toISOString(),
          };
          contract.deposits = [...(contract.deposits ?? []), deposit];
          const response = {
            id: deposit.id,
            contractId: contract.id,
            status: deposit.status,
          };
          receipts.set(key, { body: text, response });

          return HttpResponse.json(response, { status: 201 });
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.voidDeposit(':propertyId', ':contractId', ':depositId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'deposit.record');
          const input = validate(depositVoidSchema, body);
          const contract = find(propertyId, String(params.contractId));
          const deposit = contract.deposits?.find(
            (candidate) => candidate.id === String(params.depositId),
          );
          if (!deposit) return fail(404, 'resource_not_found');
          if (
            (contract.status !== 'draft' &&
              contract.status !== 'pending_signature') ||
            deposit.status !== 'collected'
          )
            return fail(409, 'lifecycle_conflict');
          deposit.status = 'voided';
          deposit.voidReason = input.reason;
          deposit.voidedAt = new Date().toISOString();

          return updated(contract);
        }),
    ),
    http.post(
      `*${apiRoutes.deposits.search(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'contract.read');
          const input = validate(
            depositSearchSchema,
            await request.json().catch(() => ({})),
          );
          const rows = mockContracts
            .filter((contract) => contract.propertyId === propertyId)
            .flatMap((contract) =>
              (contract.deposits ?? []).map((deposit) => ({
                contract,
                deposit,
              })),
            )
            .filter(
              ({ contract, deposit }) =>
                (!input.contractId || contract.id === input.contractId) &&
                (!input.roomId || contract.roomId === input.roomId) &&
                (!input.status || deposit.status === input.status) &&
                (!input.method || deposit.method === input.method) &&
                (!input.collectedFrom ||
                  deposit.collectedOn >= input.collectedFrom) &&
                (!input.collectedTo ||
                  deposit.collectedOn <= input.collectedTo),
            )
            .sort((a, b) =>
              b.deposit.collectedOn.localeCompare(a.deposit.collectedOn),
            );
          const start = (input.page - 1) * input.pageSize;

          return {
            items: rows
              .slice(start, start + input.pageSize)
              .map(({ contract, deposit }) => ({
                id: deposit.id,
                contractId: contract.id,
                contractCode: contract.code,
                roomId: contract.roomId,
                roomCode:
                  mockRooms.find((room) => room.id === contract.roomId)?.code ??
                  '',
                amount: deposit.amount,
                collectedOn: deposit.collectedOn,
                method: deposit.method,
                reference: deposit.reference,
                status: deposit.status,
                voidReason: deposit.voidReason,
                recordedAt: deposit.recordedAt,
              })),
            totalCount: rows.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.attachments(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'contract.manage');
          const contract = find(propertyId, String(params.contractId));
          if (!writableForFiles(contract))
            return fail(409, 'lifecycle_conflict');
          if ((contract.attachments ?? []).length >= 5)
            return fail(409, 'lifecycle_conflict');
          const bytes = await request.arrayBuffer();
          const contentType = sniffContentType(new Uint8Array(bytes));
          if (
            bytes.byteLength === 0 ||
            bytes.byteLength > 10 * 1024 * 1024 ||
            !contentType
          )
            return fail(400, 'validation_failed', {
              File: ['The file is not an accepted image or PDF.'],
            });
          const stored: StoredAttachment = {
            id: crypto.randomUUID(),
            contentType,
            size: bytes.byteLength,
            uploadedAt: new Date().toISOString(),
            bytes,
          };
          contract.attachments = [...(contract.attachments ?? []), stored];

          return HttpResponse.json(publicAttachment(stored), { status: 201 });
        }),
    ),
    http.get(
      `*${apiRoutes.contracts.attachment(':propertyId', ':contractId', ':attachmentId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'contract.read');
          const contract = find(propertyId, String(params.contractId));
          const stored = contract.attachments?.find(
            (candidate) => candidate.id === String(params.attachmentId),
          );
          if (!stored) return fail(404, 'resource_not_found');

          return new HttpResponse(stored.bytes, {
            headers: { 'Content-Type': stored.contentType },
          });
        }),
    ),
    http.delete(
      `*${apiRoutes.contracts.attachment(':propertyId', ':contractId', ':attachmentId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'contract.manage');
          const contract = find(propertyId, String(params.contractId));
          const stored = contract.attachments?.find(
            (candidate) => candidate.id === String(params.attachmentId),
          );
          if (!stored) return fail(404, 'resource_not_found');
          if (!writableForFiles(contract))
            return fail(409, 'lifecycle_conflict');
          contract.attachments = contract.attachments?.filter(
            (candidate) => candidate !== stored,
          );

          return publicAttachment(stored);
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.activate(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractActivateSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          if (contract.status !== 'pending_signature')
            return fail(409, 'lifecycle_conflict');
          if (input.signedOn < contract.startDate)
            return fail(400, 'validation_failed', {
              SignedOn: ['Before the start date.'],
            });
          if (input.moveInDate && input.moveInDate < contract.startDate)
            return fail(400, 'validation_failed', {
              MoveInDate: ['Before the start date.'],
            });
          const [blocker] = blockersOf(contract);
          if (
            blocker === 'room_not_available' ||
            blocker === 'deposit_required'
          )
            return fail(409, 'lifecycle_conflict');
          if (blocker)
            return fail(400, 'validation_failed', {
              Occupants: ['The occupants cannot be activated.'],
            });
          const mismatch = input.moveInDate
            ? readingsMismatch(contract, input.readings)
            : undefined;
          if (mismatch) return fail(400, 'validation_failed', mismatch);
          const room = mockRooms.find(
            (candidate) => candidate.id === contract.roomId,
          );
          if (room)
            room.status = input.moveInDate ? 'occupied' : 'pending_move_in';
          for (const deposit of contract.deposits ?? [])
            if (deposit.status === 'collected') deposit.status = 'held';
          contract.status = 'active';
          contract.signedOn = input.signedOn;
          contract.movedInOn = input.moveInDate ?? null;
          contract.occupantsActive = Boolean(input.moveInDate);
          contract.version += 1;

          return updated(contract);
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.moveIn(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractMoveInSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          const room = mockRooms.find(
            (candidate) => candidate.id === contract.roomId,
          );
          if (
            contract.status !== 'active' ||
            room?.status !== 'pending_move_in'
          )
            return fail(409, 'lifecycle_conflict');
          if (input.moveInDate < contract.startDate)
            return fail(400, 'validation_failed', {
              MoveInDate: ['Before the start date.'],
            });
          const mismatch = readingsMismatch(contract, input.readings);
          if (mismatch) return fail(400, 'validation_failed', mismatch);
          room.status = 'occupied';
          contract.movedInOn = input.moveInDate;
          contract.occupantsActive = true;
          contract.version += 1;

          return updated(contract);
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.cancel(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractCancelSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          if (
            contract.status !== 'draft' &&
            contract.status !== 'pending_signature'
          )
            return fail(409, 'lifecycle_conflict');
          if (standing(contract)) return fail(409, 'lifecycle_conflict');
          contract.status = 'cancelled';
          contract.cancelReason = input.reason;
          contract.cancelledAt = new Date().toISOString();
          contract.occupantStatus = 'cancelled';
          contract.version += 1;

          return updated(contract);
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.close(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'contract.manage');
          const input = validate(contractCloseSchema, body);
          const contract = find(propertyId, String(params.contractId));
          if (input.version !== contract.version)
            return fail(409, 'concurrency_conflict');
          if (contract.status !== 'active')
            return fail(409, 'lifecycle_conflict');
          const room = mockRooms.find(
            (candidate) => candidate.id === contract.roomId,
          );
          if (
            input.roomTarget === 'inactive' &&
            room?.status === 'pending_move_in'
          )
            return fail(400, 'validation_failed', {
              RoomTarget: ['The Room is waiting for move-in.'],
            });
          const earliest = contract.movedInOn ?? contract.startDate;
          if (
            input.actualEndDate < contract.startDate ||
            input.actualEndDate < earliest
          )
            return fail(400, 'validation_failed', {
              ActualEndDate: ['Before the start or the move-in.'],
            });
          const movedIn = Boolean(contract.occupantsActive);
          const mismatch = movedIn
            ? readingsMismatch(contract, input.readings)
            : undefined;
          if (mismatch) return fail(400, 'validation_failed', mismatch);
          if (room) room.status = input.roomTarget;
          contract.status = 'ended';
          contract.actualEndDate = input.actualEndDate;
          contract.closureReason = input.reason;
          contract.closedAt = new Date().toISOString();
          contract.occupantStatus = movedIn ? 'ended' : 'cancelled';
          contract.version += 1;

          return updated(contract);
        }),
    ),
    http.get(
      `*${apiRoutes.tenants.contractRoles(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'tenant.read', 'contract.read');
          const tenantId = readableTenant(propertyId, String(params.tenantId));

          return mockContracts
            .filter(
              (contract) =>
                contract.propertyId === propertyId &&
                isMember(contract, tenantId),
            )
            .sort((a, b) => b.startDate.localeCompare(a.startDate))
            .map((contract) => ({
              contractId: contract.id,
              contractCode: contract.code,
              contractStatus: contract.status,
              role:
                contract.holderTenantId === tenantId
                  ? 'primary_contract_holder'
                  : 'co_tenant',
              isPrimary: contract.holderTenantId === tenantId,
              roomId: contract.roomId,
              roomCode:
                mockRooms.find((room) => room.id === contract.roomId)?.code ??
                '',
              startDate: contract.startDate,
              plannedEndDate: contract.plannedEndDate,
              actualEndDate: contract.actualEndDate ?? null,
            }));
        }),
    ),
    http.get(
      `*${apiRoutes.tenants.occupancies(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'tenant.read', 'contract.read');
          const tenantId = readableTenant(propertyId, String(params.tenantId));

          return mockContracts
            .filter((contract) => contract.propertyId === propertyId)
            .flatMap((contract) =>
              (contract.occupants ?? [])
                .filter((occupant) => occupant.tenantId === tenantId)
                .map((occupant) => {
                  const status =
                    contract.occupantStatus ??
                    (contract.occupantsActive ? 'active' : 'planned');

                  return {
                    // A stable id shaped like a GUID, built from the Contract and the Tenant.
                    id: `${contract.id.slice(0, 24)}${tenantId.slice(-12)}`,
                    contractId: contract.id,
                    contractCode: contract.code,
                    roomId: contract.roomId,
                    roomCode:
                      mockRooms.find((room) => room.id === contract.roomId)
                        ?.code ?? '',
                    status,
                    startDate:
                      status === 'active' || status === 'ended'
                        ? contract.movedInOn ?? occupant.plannedStartDate
                        : occupant.plannedStartDate,
                    endDate:
                      status === 'ended'
                        ? contract.actualEndDate ?? null
                        : null,
                  };
                }),
            )
            .sort((a, b) => b.startDate.localeCompare(a.startDate));
        }),
    ),
    http.put(
      `*${apiRoutes.tenants.status(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const body = await request.json();
          authorize(request, propertyId, 'tenant.manage');
          const input = validate(
            tenantStatusChangeSchema.extend({ isActive: z.boolean() }),
            body,
          );
          const tenantId = readableTenant(propertyId, String(params.tenantId));
          const tenant = mockTenants.find(
            (candidate) => candidate.id === tenantId,
          );
          if (!tenant) return fail(404, 'resource_not_found');
          if (input.version !== tenant.version)
            return fail(409, 'concurrency_conflict');
          const target = input.isActive ? 'active' : 'inactive';
          // A repeat is a success that changes nothing.
          if (tenant.status === target)
            return { id: tenant.id, propertyId, version: tenant.version };
          if (
            !input.isActive &&
            mockContracts.some(
              (contract) =>
                contract.status === 'active' && isMember(contract, tenantId),
            )
          )
            return fail(409, 'lifecycle_conflict');
          tenant.status = target;
          tenant.version += 1;

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    ...(['submit', 'revise'] as const).map((action) =>
      http.post(
        `*${apiRoutes.contracts[action](':propertyId', ':contractId')}`,
        ({ request, params }) =>
          execute(async () => {
            const propertyId = String(params.propertyId);
            const body = (await request.json()) as { version?: number };
            authorize(request, propertyId, 'contract.manage');
            const contract = find(propertyId, String(params.contractId));
            if (body.version !== contract.version)
              return fail(409, 'concurrency_conflict');
            const from = action === 'submit' ? 'draft' : 'pending_signature';
            if (contract.status !== from)
              return fail(409, 'lifecycle_conflict');
            if (action === 'submit' && missing(contract).length)
              return fail(
                400,
                'validation_failed',
                Object.fromEntries(
                  missing(contract).map((term) => [term, ['Required.']]),
                ),
              );
            contract.status =
              action === 'submit' ? 'pending_signature' : 'draft';
            contract.version += 1;

            return updated(contract);
          }),
      ),
    ),
  ];
};
