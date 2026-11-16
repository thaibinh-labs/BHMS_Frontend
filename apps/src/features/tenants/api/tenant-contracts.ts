import { z } from 'zod';

import {
  pageSchema,
  parseContract,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';

/** Today's calendar date in the business time zone, as `YYYY-MM-DD`. */
export const businessToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

const hasNoControls = (multiline: boolean) => (value: string) =>
  Array.from(multiline ? value.replace(/\r?\n/g, '') : value).every(
    (character) => {
      const code = character.charCodeAt(0);

      return code > 31 && (code < 127 || code > 159);
    },
  );

const blank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

// shortcut: max counts UTF-16 units, not code points, so astral characters hit the limit early; the server decides.
const text = (max: number, multiline = false) =>
  z
    .string()
    .refine(
      hasNoControls(multiline),
      validationIssue('tenants:controlCharactersAreNotAllowed'),
    )
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

/** Optional strings: blank or whitespace becomes null, as the server does. */
const optional = <S extends z.ZodTypeAny>(schema: S) =>
  z.preprocess((value) => (blank(value) ? null : value), schema.nullable());

export const phonePattern = /^\+?[\d\s\-.()]*$/;

const phone = text(50)
  .refine(
    (value) => phonePattern.test(value),
    validationIssue('tenants:invalidPhone'),
  )
  .refine(
    (value) => value.replace(/\D/g, '').length >= 3,
    validationIssue('tenants:phoneNeedsThreeDigits'),
  );

const email = text(254).refine(
  (value) => /^[^\s@]+@[^\s@]+$/.test(value),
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

/** Sensitive fields need `tenant.sensitive.read` to read or write. */
export const sensitiveFields = [
  'dateOfBirth',
  'permanentAddress',
  'identityDocument',
] as const;

/**
 * One rule set for the create form and the request body. Parsing is idempotent,
 * so the API layer can re-check the form's output.
 */
export const tenantCreateSchema = z
  .object({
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
  })
  .refine(
    (value) =>
      !value.identityDocument?.issueDate ||
      !value.dateOfBirth ||
      value.identityDocument.issueDate >= value.dateOfBirth,
    {
      path: ['identityDocument', 'issueDate'],
      params: { validationKey: 'tenants:issueDateBeforeDateOfBirth' },
    },
  );

export type TenantCreateInput = z.input<typeof tenantCreateSchema>;
export type TenantCreate = z.output<typeof tenantCreateSchema>;

export const hasSensitiveValue = (input: TenantCreate) =>
  sensitiveFields.some((field) => input[field] !== null);

const searchText = (max: number) =>
  optional(
    z
      .string()
      .refine(
        hasNoControls(false),
        validationIssue('tenants:controlCharactersAreNotAllowed'),
      )
      .transform((value) => value.trim())
      .pipe(z.string().max(max)),
  );

export const tenantSearchSchema = z.object({
  fullName: searchText(200),
  phone: searchText(50).refine(
    (value) => !value || value.replace(/\D/g, '').length >= 3,
    validationIssue('tenants:phoneNeedsThreeDigits'),
  ),
  documentNumber: searchText(100),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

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

export const tenantSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  status: tenantStatusSchema,
  version: versionSchema,
  createdAt: z.string(),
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
});

export const tenantCreatedSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  version: versionSchema,
});

export type TenantSummary = z.output<typeof tenantSummarySchema>;
export type TenantPage = z.output<typeof tenantPageSchema>;
export type Tenant = z.output<typeof tenantSchema>;
export type TenantCreated = z.output<typeof tenantCreatedSchema>;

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
