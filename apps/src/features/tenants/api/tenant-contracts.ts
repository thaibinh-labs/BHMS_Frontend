import { z } from 'zod';

import {
  pageSchema,
  parseContract,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';
import {
  hasNoControlCharacters,
  hasPhoneCharacters,
  isEmailAddress,
  phoneDigitCount,
} from '@/lib/validation-rules';

/** Today's calendar date in the business time zone, as `YYYY-MM-DD`. */
export const businessToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

const blank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

// shortcut: max counts UTF-16 units, not code points, so astral characters hit the limit early; the server decides.
const text = (max: number, multiline = false) =>
  z
    .string()
    .refine(
      (value) => hasNoControlCharacters(value, { multiline }),
      validationIssue('tenants:controlCharactersAreNotAllowed'),
    )
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

/** Optional strings: blank or whitespace becomes null, as the server does. */
const optional = <S extends z.ZodTypeAny>(schema: S) =>
  z.preprocess((value) => (blank(value) ? null : value), schema.nullable());

const phone = text(50)
  .refine(hasPhoneCharacters, validationIssue('tenants:invalidPhone'))
  .refine(
    (value) => phoneDigitCount(value) >= 3,
    validationIssue('tenants:phoneNeedsThreeDigits'),
  );

const email = text(254).refine(
  isEmailAddress,
  validationIssue('validation:email'),
);

const pastDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)),
    validationIssue('validation:format'),
  )
  .refine(
    (value) => value <= businessToday(),
    validationIssue('tenants:dateCannotBeInTheFuture'),
  );

export const attachmentSideValues = ['front', 'back'] as const;

export const attachmentSideSchema = z.enum(attachmentSideValues);

export const genderValues = ['male', 'female', 'other', 'unspecified'] as const;
export const documentTypeValues = ['CCCD', 'passport', 'other'] as const;
export const tenantStatusValues = ['active', 'inactive'] as const;

export const genderSchema = z.enum(genderValues);
export const documentTypeSchema = z.enum(documentTypeValues);
export const tenantStatusSchema = z.enum(tenantStatusValues);

// Blank nested forms mean "not provided": the whole object becomes null.
const optionalObject = <S extends z.ZodTypeAny>(schema: S) =>
  z.preprocess(
    (value) =>
      value === undefined ||
      value === null ||
      (typeof value === 'object' && Object.values(value).every(blank))
        ? null
        : value,
    schema.nullable(),
  );

const emergencyContactSchema = z
  .object({
    name: text(200),
    relationship: optional(text(100)),
    phone: optional(phone),
    email: optional(email),
  })
  .refine((value) => value.phone !== null || value.email !== null, {
    path: ['phone'],
    params: { validationKey: 'tenants:emergencyContactNeedsPhoneOrEmail' },
  });

const identityDocumentSchema = z.object({
  type: z.preprocess(
    (value) => (blank(value) ? undefined : value),
    documentTypeSchema,
  ),
  number: text(100),
  issueDate: optional(pastDate),
  issuePlace: optional(text(300)),
});

/** The server's limit. It checks the real bytes; this only saves a pointless upload. */
export const attachmentMaxBytes = 5 * 1024 * 1024;

const attachmentExtensions = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'tif',
  'tiff',
  'heic',
  'heif',
  'pdf',
] as const;

export type AttachmentFileProblem = 'empty' | 'tooLarge' | 'unsupported';

/** Judged by name only: browsers often leave `type` empty for HEIC, and the server decides. */
export const attachmentFileProblem = (file: {
  name: string;
  size: number;
}): AttachmentFileProblem | null => {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (file.size <= 0) return 'empty';
  if (file.size > attachmentMaxBytes) return 'tooLarge';

  return (attachmentExtensions as readonly string[]).includes(extension)
    ? null
    : 'unsupported';
};

/** Formats a browser cannot draw, so the panel offers them for download only. */
export const isPreviewable = (contentType: string) =>
  ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'].includes(
    contentType,
  );

/** Sensitive fields need `tenant.sensitive.read` to read or write. */
export const sensitiveFields = [
  'dateOfBirth',
  'permanentAddress',
  'identityDocument',
] as const;

const profileShape = {
  fullName: text(200),
  phone: optional(phone),
  email: optional(email),
  gender: optional(genderSchema),
  dateOfBirth: optional(pastDate),
  permanentAddress: optional(text(1000, true)),
  occupation: optional(text(200)),
  workplaceOrSchool: optional(text(300)),
  note: optional(text(2000, true)),
  emergencyContact: optionalObject(emergencyContactSchema),
  identityDocument: optionalObject(identityDocumentSchema),
};

const issueDateIsNotBeforeBirth = (value: {
  dateOfBirth: string | null;
  identityDocument: { issueDate: string | null } | null;
}) =>
  !value.identityDocument?.issueDate ||
  !value.dateOfBirth ||
  value.identityDocument.issueDate >= value.dateOfBirth;

const issueDateIssue = {
  path: ['identityDocument', 'issueDate'],
  params: { validationKey: 'tenants:issueDateBeforeDateOfBirth' },
};

/**
 * One rule set for the create form and the request body. Parsing is idempotent,
 * so the API layer can re-check the form's output.
 */
export const tenantCreateSchema = z
  .object(profileShape)
  .refine(issueDateIsNotBeforeBirth, issueDateIssue);

/** Update replaces every field, so it is the create body plus the version and a reason. */
export const tenantUpdateSchema = z
  .object({ ...profileShape, version: versionSchema, reason: text(500) })
  .refine(issueDateIsNotBeforeBirth, issueDateIssue);

export type TenantCreateInput = z.input<typeof tenantCreateSchema>;
export type TenantCreate = z.output<typeof tenantCreateSchema>;
export type TenantUpdateInput = z.input<typeof tenantUpdateSchema>;
export type TenantUpdate = z.output<typeof tenantUpdateSchema>;

export const hasSensitiveValue = (input: TenantCreate | TenantUpdate) =>
  sensitiveFields.some((field) => input[field] !== null);

const searchText = (max: number) =>
  optional(
    z
      .string()
      .refine(
        (value) => hasNoControlCharacters(value),
        validationIssue('tenants:controlCharactersAreNotAllowed'),
      )
      .transform((value) => value.trim())
      .pipe(z.string().max(max)),
  );

export const tenantSearchSchema = z.object({
  fullName: searchText(200),
  phone: searchText(50).refine(
    (value) => !value || phoneDigitCount(value) >= 3,
    validationIssue('tenants:phoneNeedsThreeDigits'),
  ),
  documentNumber: searchText(100),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

/** The Owner's whole-scope search needs one criterion, so it can't list every Tenant. */
export const tenantScopeSearchSchema = tenantSearchSchema.refine(
  (value) =>
    value.fullName !== null ||
    value.phone !== null ||
    value.documentNumber !== null,
  {
    path: ['fullName'],
    params: { validationKey: 'tenants:enterASearchCriterion' },
  },
);

// Written out: preprocessed fields would otherwise infer as required `unknown`.
export type TenantSearchInput = {
  fullName?: string | null;
  phone?: string | null;
  documentNumber?: string | null;
  page?: number;
  pageSize?: number;
};
export type TenantSearch = z.output<typeof tenantSearchSchema>;

export const isEmptySearch = (input: TenantSearch) =>
  input.fullName === null &&
  input.phone === null &&
  input.documentNumber === null;

// Reads: an absent key means "not visible to you", null means "not provided".
const visible = <S extends z.ZodTypeAny>(schema: S) =>
  schema.nullable().optional();

export const tenantSummarySchema = z.object({
  id: uuidSchema,
  fullName: z.string(),
  phone: visible(z.string()),
  status: tenantStatusSchema,
  version: versionSchema,
});

export const tenantPageSchema = pageSchema(tenantSummarySchema);

export const tenantAttachmentSchema = z.object({
  side: attachmentSideSchema,
  contentType: z.string(),
  size: z.number().int().min(1),
});

export const tenantSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  status: tenantStatusSchema,
  version: versionSchema,
  createdAt: z.string(),
  shared: z.boolean(),
  fullName: z.string(),
  phone: visible(z.string()),
  email: visible(z.string()),
  gender: visible(genderSchema),
  occupation: visible(z.string()),
  workplaceOrSchool: visible(z.string()),
  note: visible(z.string()),
  emergencyContact: visible(
    z.object({
      name: z.string(),
      relationship: z.string().nullable(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
    }),
  ),
  dateOfBirth: visible(z.string()),
  permanentAddress: visible(z.string()),
  identityDocument: visible(
    z.object({
      type: documentTypeSchema,
      number: z.string(),
      issueDate: z.string().nullable(),
      issuePlace: z.string().nullable(),
    }),
  ),
  attachments: visible(z.array(tenantAttachmentSchema)),
});

export const tenantCreatedSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  version: versionSchema,
});

export const tenantUpdatedSchema = tenantCreatedSchema;

export const tenantLinkSchema = z.object({ version: versionSchema });

export const tenantEndLinkSchema = z.object({
  version: versionSchema,
  reason: optional(text(500)),
});

export type TenantSummary = z.output<typeof tenantSummarySchema>;
export type TenantPage = z.output<typeof tenantPageSchema>;
export type Tenant = z.output<typeof tenantSchema>;
export type TenantAttachment = z.output<typeof tenantAttachmentSchema>;
export type AttachmentSide = z.output<typeof attachmentSideSchema>;
export type TenantCreated = z.output<typeof tenantCreatedSchema>;
export type TenantUpdated = TenantCreated;

/** Parses a response and checks it belongs to the requested Property and Tenant. */
export const parseTenant = <S extends z.ZodTypeAny>(
  schema: S,
  response: unknown,
  expected: { id?: string; propertyId?: string } = {},
): z.output<S> =>
  parseContract(
    schema.refine((value) =>
      Object.entries(expected).every(
        ([key, id]) => (value as Record<string, unknown>)[key] === id,
      ),
    ),
    response,
  );
