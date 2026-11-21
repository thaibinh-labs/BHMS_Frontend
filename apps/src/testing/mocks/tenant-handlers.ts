import { http, HttpResponse, type JsonBodyType } from 'msw';
import { z } from 'zod';

import {
  attachmentMaxBytes,
  attachmentSideSchema,
  sensitiveFields,
  tenantCreateSchema,
  tenantEndLinkSchema,
  tenantLinkSchema,
  tenantScopeSearchSchema,
  tenantSearchSchema,
  tenantUpdateSchema,
  type AttachmentSide,
  type Tenant,
  type TenantCreate,
} from '@/features/tenants/api/tenant-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { CapabilityKey } from '@/lib/capabilities';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  fixtureIds,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';

type StoredTenant = TenantCreate &
  Pick<Tenant, 'id' | 'status' | 'version' | 'createdAt'> & {
    /** Properties with an active preparation link. */
    propertyIds: string[];
    /** Properties whose link ended. They stay as history, so the profile stays shared. */
    endedPropertyIds: string[];
    /** Identity-document files. Bytes stay in memory, as the mock has no storage. */
    attachments: StoredAttachment[];
  };

type StoredAttachment = {
  side: AttachmentSide;
  contentType: string;
  size: number;
  bytes: ArrayBuffer;
};

const startsWith = (bytes: Uint8Array, text: string, offset = 0) =>
  [...text].every(
    (char, index) => bytes[offset + index] === char.charCodeAt(0),
  );

/** A small subset of the server's magic-byte check, enough for the mock. */
const sniffContentType = (bytes: Uint8Array) =>
  bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    ? 'image/jpeg'
    : bytes[0] === 0x89 && startsWith(bytes, 'PNG', 1)
      ? 'image/png'
      : startsWith(bytes, '%PDF-')
        ? 'application/pdf'
        : startsWith(bytes, 'GIF8')
          ? 'image/gif'
          : startsWith(bytes, 'RIFF') && startsWith(bytes, 'WEBP', 8)
            ? 'image/webp'
            : startsWith(bytes, 'ftyp', 4) && startsWith(bytes, 'hei', 8)
              ? 'image/heif'
              : null;

const normalizeName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
const normalizePhone = (value: string) =>
  (value.trim().startsWith('+') ? '+' : '') + value.replace(/\D/g, '');
const normalizeDocument = (value: string) => value.trim().toUpperCase();

const blankProfile = {
  email: null,
  gender: null,
  dateOfBirth: null,
  permanentAddress: null,
  occupation: null,
  workplaceOrSchool: null,
  note: null,
  emergencyContact: null,
  identityDocument: null,
};

export let mockTenants: StoredTenant[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();

export const resetTenantFixtures = () => {
  receipts = new Map();
  mockTenants = [
    {
      ...blankProfile,
      id: '60000000-0000-4000-8000-000000000001',
      fullName: 'Nguyễn Văn An',
      phone: '0901 234 567',
      gender: 'male',
      dateOfBirth: '1999-04-01',
      emergencyContact: {
        name: 'Nguyễn Thị Bình',
        relationship: 'Mẹ',
        phone: '0902 000 111',
        email: null,
      },
      identityDocument: {
        type: 'CCCD',
        number: '079099000123',
        issueDate: '2021-06-10',
        issuePlace: null,
      },
      status: 'active',
      version: 1,
      createdAt: '2026-11-01T02:00:00Z',
      propertyIds: [fixtureIds.propertyA],
      endedPropertyIds: [],
      attachments: [],
    },
    {
      ...blankProfile,
      id: '60000000-0000-4000-8000-000000000002',
      fullName: 'Trần Thị Đào',
      phone: null,
      status: 'active',
      version: 1,
      createdAt: '2026-11-02T02:00:00Z',
      propertyIds: [fixtureIds.propertyA],
      endedPropertyIds: [],
      attachments: [],
    },
    {
      ...blankProfile,
      id: '60000000-0000-4000-8000-000000000003',
      fullName: 'Lê Hoàng Phúc',
      phone: '+84 912 000 333',
      identityDocument: {
        type: 'passport',
        number: 'C1234567',
        issueDate: null,
        issuePlace: null,
      },
      status: 'active',
      version: 1,
      createdAt: '2026-11-03T02:00:00Z',
      // Linked to another Property only: hidden from Property A.
      propertyIds: [fixtureIds.propertyB],
      endedPropertyIds: [],
      attachments: [],
    },
  ];
};

resetTenantFixtures();

/** UI simulation of the checkpoint 3.1 contract; rate limits and audit remain backend acceptance. */
export const createTenantHandlers = (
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

  /** Authorization runs before field validation, as on the server. */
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

    return { can, owner: role === 'Owner' };
  };

  /**
   * Request binding runs before authorization: malformed JSON, a non-object body, an
   * unknown member or a missing required member is a 400 with no field key.
   */
  const bind = async (
    request: Request,
    known: readonly string[],
    required: Record<string, readonly string[]> = {},
  ) => {
    const body: unknown = await request.json().catch(() => undefined);
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return fail(400, 'validation_failed');
    const raw = body as Record<string, unknown>;
    if (Object.keys(raw).some((key) => !known.includes(key)))
      return fail(400, 'validation_failed');

    for (const [path, members] of Object.entries(required)) {
      const target = path ? raw[path] : raw;
      if (path && target == null) continue;
      if (
        typeof target !== 'object' ||
        members.some((member) => !(member in (target as object)))
      )
        return fail(400, 'validation_failed');
    }

    return raw;
  };

  const validate = <S extends z.ZodTypeAny>(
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

  const isShared = (tenant: StoredTenant) =>
    new Set([...tenant.propertyIds, ...tenant.endedPropertyIds]).size > 1;

  const readable = (propertyId: string) =>
    mockTenants.filter((tenant) => tenant.propertyIds.includes(propertyId));

  return [
    http.post(
      `*${apiRoutes.tenants.search(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const raw = await bind(request, [
            'fullName',
            'phone',
            'documentNumber',
            'page',
            'pageSize',
          ]);
          const { can } = authorize(request, propertyId, 'tenant.read');
          if (raw.documentNumber != null && !can('tenant.sensitive.read'))
            return fail(403, 'forbidden');
          const input = validate(tenantSearchSchema, raw);
          // Scope first, then filters, count and paging.
          const matches = readable(propertyId)
            .filter(
              (tenant) =>
                (!input.fullName ||
                  normalizeName(tenant.fullName).includes(
                    normalizeName(input.fullName),
                  )) &&
                (!input.phone ||
                  normalizePhone(tenant.phone ?? '').includes(
                    normalizePhone(input.phone),
                  )) &&
                (!input.documentNumber ||
                  normalizeDocument(tenant.identityDocument?.number ?? '') ===
                    normalizeDocument(input.documentNumber)),
            )
            .sort(
              (a, b) =>
                normalizeName(a.fullName).localeCompare(
                  normalizeName(b.fullName),
                ) || a.id.localeCompare(b.id),
            );
          const start = (input.page - 1) * input.pageSize;

          return {
            items: matches
              .slice(start, start + input.pageSize)
              .map(({ id, fullName, phone, status, version }) => ({
                id,
                fullName,
                phone,
                status,
                version,
              })),
            totalCount: matches.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        }),
    ),
    http.get(
      `*${apiRoutes.tenants.detail(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          const { can } = authorize(request, propertyId, 'tenant.read');
          const tenant =
            readable(propertyId).find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');

          // Fields the caller can't read are omitted, never null or masked.
          return Object.fromEntries(
            Object.entries({
              ...tenant,
              propertyId,
              shared: isShared(tenant),
              attachments: tenant.attachments.map(
                ({ side, contentType, size }) => ({ side, contentType, size }),
              ),
            }).filter(
              ([key]) =>
                key !== 'propertyIds' &&
                key !== 'endedPropertyIds' &&
                (key !== 'attachments' || can('tenant.sensitive.read')) &&
                (can('tenant.sensitive.read') ||
                  !(sensitiveFields as readonly string[]).includes(key)),
            ),
          );
        }),
    ),
    http.post(
      `*${apiRoutes.tenants.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const key = request.headers.get('Idempotency-Key');
          if (!key)
            return fail(400, 'validation_failed', {
              'Idempotency-Key': ['The Idempotency-Key header is required.'],
            });
          const raw = await bind(
            request,
            Object.keys(tenantCreateSchema.shape),
            {
              '': ['fullName'],
              emergencyContact: ['name'],
              identityDocument: ['type', 'number'],
            },
          );
          const { can } = authorize(request, propertyId, 'tenant.manage');
          if (
            sensitiveFields.some((field) => raw[field] != null) &&
            !can('tenant.sensitive.read')
          )
            return fail(403, 'forbidden');
          const input = validate(tenantCreateSchema, raw);

          const body = JSON.stringify(input);
          const receipt = receipts.get(key);
          if (receipt)
            return receipt.body === body
              ? HttpResponse.json(receipt.response, { status: 201 })
              : fail(409, 'concurrency_conflict');

          // Unique across the whole scope; the rejection never names the other Tenant.
          const number = input.identityDocument?.number;
          if (
            number &&
            mockTenants.some(
              (tenant) =>
                tenant.identityDocument &&
                normalizeDocument(tenant.identityDocument.number) ===
                  normalizeDocument(number),
            )
          )
            // The code alone identifies it: a message, no `errors` map.
            return fail(409, 'duplicate_resource');

          const id = crypto.randomUUID();
          mockTenants.push({
            ...input,
            id,
            status: 'active',
            version: 1,
            createdAt: new Date().toISOString(),
            propertyIds: [propertyId],
            endedPropertyIds: [],
            attachments: [],
          });
          const response = { id, propertyId, version: 1 };
          receipts.set(key, { body, response });

          return HttpResponse.json(response, {
            status: 201,
            headers: {
              Location: apiRoutes.tenants.detail(propertyId, id),
            },
          });
        }),
    ),
    http.put(
      `*${apiRoutes.tenants.detail(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const raw = await bind(
            request,
            Object.keys(tenantUpdateSchema.shape),
            {
              '': Object.keys(tenantUpdateSchema.shape),
              emergencyContact: ['name'],
              identityDocument: ['type', 'number'],
            },
          );
          const { can, owner } = authorize(
            request,
            propertyId,
            'tenant.manage',
          );
          const sensitive = can('tenant.sensitive.read');
          if (sensitiveFields.some((field) => raw[field] != null) && !sensitive)
            return fail(403, 'forbidden');
          const input = validate(tenantUpdateSchema, raw);
          const tenant =
            readable(propertyId).find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');
          // A shared profile is the Owner's to change.
          if (isShared(tenant) && !owner) return fail(403, 'forbidden');
          if (tenant.version !== input.version)
            return fail(409, 'concurrency_conflict');

          // Without sensitive read, null means keep the stored value.
          const { version, reason, ...profile } = input;
          void version;
          void reason;
          const next = {
            ...profile,
            ...(sensitive
              ? {}
              : {
                  dateOfBirth: tenant.dateOfBirth,
                  permanentAddress: tenant.permanentAddress,
                  identityDocument: tenant.identityDocument,
                }),
          };
          const number = next.identityDocument?.number;
          if (
            number &&
            mockTenants.some(
              (other) =>
                other.id !== tenant.id &&
                other.identityDocument &&
                normalizeDocument(other.identityDocument.number) ===
                  normalizeDocument(number),
            )
          )
            return fail(409, 'duplicate_resource');

          const unchanged = Object.entries(next).every(
            ([key, value]) =>
              JSON.stringify(value) ===
              JSON.stringify(tenant[key as keyof typeof tenant]),
          );

          if (!unchanged) {
            const before = tenant.identityDocument;
            const after = next.identityDocument;
            if (
              before &&
              (!after ||
                after.type !== before.type ||
                normalizeDocument(after.number) !==
                  normalizeDocument(before.number))
            )
              tenant.attachments = [];
            Object.assign(tenant, next);
            tenant.version += 1;
          }

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    http.post(`*${apiRoutes.tenants.scopeSearch}`, ({ request }) =>
      execute(async () => {
        const raw = await bind(request, [
          'fullName',
          'phone',
          'documentNumber',
          'notLinkedToPropertyId',
          'page',
          'pageSize',
        ]);
        const role = authenticate(request);
        if (!role) return fail(401, 'authentication_required');
        if (role !== 'Owner') return fail(403, 'forbidden');
        const input = validate(tenantScopeSearchSchema, raw);
        const matches = mockTenants
          .filter(
            (tenant) =>
              (!input.notLinkedToPropertyId ||
                !tenant.propertyIds.includes(input.notLinkedToPropertyId)) &&
              (!input.fullName ||
                normalizeName(tenant.fullName).includes(
                  normalizeName(input.fullName),
                )) &&
              (!input.phone ||
                normalizePhone(tenant.phone ?? '').includes(
                  normalizePhone(input.phone),
                )) &&
              (!input.documentNumber ||
                normalizeDocument(tenant.identityDocument?.number ?? '') ===
                  normalizeDocument(input.documentNumber)),
          )
          .sort(
            (a, b) =>
              normalizeName(a.fullName).localeCompare(
                normalizeName(b.fullName),
              ) || a.id.localeCompare(b.id),
          );
        const start = (input.page - 1) * input.pageSize;

        return {
          items: matches
            .slice(start, start + input.pageSize)
            .map(({ id, fullName, phone, status, version }) => ({
              id,
              fullName,
              phone,
              status,
              version,
            })),
          totalCount: matches.length,
          page: input.page,
          pageSize: input.pageSize,
        };
      }),
    ),
    http.post(
      `*${apiRoutes.tenants.link(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const raw = await bind(request, ['version'], { '': ['version'] });
          const { owner } = authorize(request, propertyId, 'tenant.manage');
          if (!owner) return fail(403, 'forbidden');
          const input = validate(tenantLinkSchema, raw);
          const tenant =
            mockTenants.find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');
          if (tenant.version !== input.version)
            return fail(409, 'concurrency_conflict');
          if (tenant.propertyIds.includes(propertyId))
            return fail(409, 'lifecycle_conflict');

          tenant.propertyIds.push(propertyId);
          tenant.version += 1;

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    http.post(
      `*${apiRoutes.tenants.endLink(':propertyId', ':tenantId')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const raw = await bind(request, ['version', 'reason'], {
            '': ['version'],
          });
          authorize(request, propertyId, 'tenant.manage');
          const input = validate(tenantEndLinkSchema, raw);
          const tenant =
            readable(propertyId).find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');
          if (tenant.version !== input.version)
            return fail(409, 'concurrency_conflict');
          // The last active link of a Tenant cannot be ended.
          if (tenant.propertyIds.length === 1)
            return fail(409, 'lifecycle_conflict');

          tenant.propertyIds = tenant.propertyIds.filter(
            (id) => id !== propertyId,
          );
          tenant.endedPropertyIds.push(propertyId);
          tenant.version += 1;

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    http.put(
      `*${apiRoutes.tenants.attachment(':propertyId', ':tenantId', ':side')}`,
      ({ request, params }) =>
        execute(async () => {
          const propertyId = String(params.propertyId);
          const { can, owner } = authorize(
            request,
            propertyId,
            'tenant.manage',
            'tenant.sensitive.read',
          );
          const side = attachmentSideSchema.safeParse(params.side);
          const version = Number(
            new URL(request.url).searchParams.get('version'),
          );
          if (!side.success || !version) return fail(400, 'validation_failed');
          const tenant =
            readable(propertyId).find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');
          void can;
          if (isShared(tenant) && !owner) return fail(403, 'forbidden');
          if (tenant.version !== version)
            return fail(409, 'concurrency_conflict');
          if (!tenant.identityDocument) return fail(409, 'lifecycle_conflict');
          const bytes = await request.arrayBuffer();
          if (bytes.byteLength === 0 || bytes.byteLength > attachmentMaxBytes)
            return fail(400, 'validation_failed', {
              File: ['The file is empty or larger than 5 MB.'],
            });

          // Like the server, judge the first bytes and ignore what the client says.
          const contentType = sniffContentType(new Uint8Array(bytes));
          if (!contentType)
            return fail(400, 'validation_failed', {
              File: [
                'Use a JPEG, PNG, WebP, GIF, BMP, TIFF, HEIC or PDF file.',
              ],
            });

          tenant.attachments = [
            ...tenant.attachments.filter((item) => item.side !== side.data),
            {
              side: side.data,
              contentType,
              size: bytes.byteLength,
              bytes,
            },
          ];
          tenant.version += 1;

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    http.delete(
      `*${apiRoutes.tenants.attachment(':propertyId', ':tenantId', ':side')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          const { owner } = authorize(
            request,
            propertyId,
            'tenant.manage',
            'tenant.sensitive.read',
          );
          const version = Number(
            new URL(request.url).searchParams.get('version'),
          );
          const tenant =
            readable(propertyId).find((item) => item.id === params.tenantId) ??
            fail(404, 'resource_not_found');
          if (isShared(tenant) && !owner) return fail(403, 'forbidden');
          if (tenant.version !== version)
            return fail(409, 'concurrency_conflict');
          if (!tenant.attachments.some((item) => item.side === params.side))
            return fail(404, 'resource_not_found');

          tenant.attachments = tenant.attachments.filter(
            (item) => item.side !== params.side,
          );
          tenant.version += 1;

          return { id: tenant.id, propertyId, version: tenant.version };
        }),
    ),
    http.get(
      `*${apiRoutes.tenants.attachment(':propertyId', ':tenantId', ':side')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(
            request,
            propertyId,
            'tenant.read',
            'tenant.sensitive.read',
          );
          const attachment = readable(propertyId)
            .find((item) => item.id === params.tenantId)
            ?.attachments.find((item) => item.side === params.side);
          if (!attachment) return fail(404, 'resource_not_found');

          return new HttpResponse(attachment.bytes, {
            headers: { 'Content-Type': attachment.contentType },
          });
        }),
    ),
  ];
};
