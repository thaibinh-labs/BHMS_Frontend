import { z } from 'zod';

import {
  integerSchema,
  pageSchema,
  parseContract,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { businessToday, isCalendarDate } from '@/lib/business-date';
import { checkFile, type FileRules } from '@/lib/files/file-rules';
import { validationIssue } from '@/lib/i18n/validation-issue';
import { hasNoControlCharacters } from '@/lib/validation-rules';

export const contractStatusValues = [
  'draft',
  'pending_signature',
  'active',
  'ended',
  'cancelled',
] as const;
export const chargeStartBasisValues = [
  'contract_start',
  'actual_move_in',
] as const;
export const roomStatusValues = [
  'available',
  'pending_move_in',
  'occupied',
  'inactive',
] as const;
/** The terms a submit still needs, named as the server names them. */
export const missingTermValues = [
  'BillingDay',
  'ChargeStartBasis',
  'AgreedDepositAmount',
] as const;

export const depositStatusValues = ['collected', 'held', 'voided'] as const;
export const depositMethodValues = ['cash', 'bank_transfer'] as const;
export const depositStatusSchema = z.enum(depositStatusValues);
export const depositMethodSchema = z.enum(depositMethodValues);

export const contractStatusSchema = z.enum(contractStatusValues);
export const chargeStartBasisSchema = z.enum(chargeStartBasisValues);

const blank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

const optional = <S extends z.ZodType>(schema: S) =>
  z.preprocess((value) => (blank(value) ? null : value), schema.nullable());

const text = (max: number, multiline = false) =>
  z
    .string()
    .refine(
      (value) => hasNoControlCharacters(value, { multiline }),
      validationIssue('contracts:controlCharactersAreNotAllowed'),
    )
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

const date = z
  .string()
  .refine(isCalendarDate, validationIssue('validation:format'));

/** Parsing the output again must give the same output, so a number is read as its digits. */
const digits = (value: unknown) =>
  typeof value === 'number' ? String(value) : value;

/**
 * VND is a whole number. Grouping separators typed by the user are dropped. The
 * server takes a JSON number, so a value beyond the safe integer range is refused
 * here instead of being rounded.
 */
const moneyInput = z.preprocess(
  (value) => {
    const text = digits(value);

    return typeof text === 'string' ? text.replace(/[\s.,]/g, '') : text;
  },
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value),
      validationIssue('contracts:enterAWholeAmount'),
    )
    .pipe(
      z
        .string()
        .transform(Number)
        .pipe(
          z
            .number()
            .refine(
              Number.isSafeInteger,
              validationIssue('contracts:amountIsTooLarge'),
            ),
        ),
    ),
);

const billingDay = z.preprocess(
  (value) => {
    const text = digits(value);

    return typeof text === 'string' ? text.trim() : text;
  },
  z
    .string()
    .refine(
      (value) => /^\d{1,2}$/.test(value),
      validationIssue('contracts:billingDayRange'),
    )
    .pipe(
      z
        .string()
        .transform(Number)
        .pipe(
          z
            .number()
            .refine(
              (value) => value >= 1 && value <= 31,
              validationIssue('contracts:billingDayRange'),
            ),
        ),
    ),
);

const pastOrToday = date.refine(
  (value) => value <= businessToday(),
  validationIssue('contracts:dateCannotBeInTheFuture'),
);

const termFields = {
  roomId: uuidSchema,
  startDate: date,
  plannedEndDate: optional(date),
  billingDay: optional(billingDay),
  chargeStartBasis: optional(chargeStartBasisSchema),
  agreedDepositAmount: optional(moneyInput),
  textTerms: optional(text(10000, true)),
  note: optional(text(2000, true)),
};

const endIsNotBeforeStart = (value: {
  startDate: string;
  plannedEndDate: string | null;
}) => !value.plannedEndDate || value.plannedEndDate >= value.startDate;

const endIssue = {
  path: ['plannedEndDate'],
  params: { validationKey: 'contracts:plannedEndBeforeStart' },
};

/** The create form and the request body share one rule set; parsing is idempotent. */
export const contractCreateSchema = z
  .object({
    ...termFields,
    primaryContractHolderTenantId: uuidSchema,
    rentAmount: optional(moneyInput),
  })
  .refine(endIsNotBeforeStart, endIssue);

/** Update replaces every field, so the rent is required and the version travels with it. */
export const contractUpdateSchema = z
  .object({ ...termFields, rentAmount: moneyInput, version: versionSchema })
  .refine(endIsNotBeforeStart, endIssue);

export const contractVersionSchema = z.object({ version: versionSchema });

export const occupantStatusValues = [
  'planned',
  'active',
  'ended',
  'cancelled',
] as const;

/** A full replace of the members and the plan of initial Occupants of a draft. */
export const contractParticipantsSchema = z.object({
  primaryContractHolderTenantId: uuidSchema,
  coTenantIds: z.array(uuidSchema),
  occupants: z.array(
    z.object({ tenantId: uuidSchema, plannedStartDate: optional(date) }),
  ),
  version: versionSchema,
});
/**
 * The amount must equal the agreed deposit exactly, which the screen fills in; a bank
 * transfer needs the transaction reference. The server checks both again.
 */
export const depositRecordSchema = z
  .object({
    amount: moneyInput,
    collectedOn: pastOrToday,
    method: depositMethodSchema,
    reference: optional(text(200)),
  })
  .refine((value) => value.method !== 'bank_transfer' || value.reference, {
    path: ['reference'],
    params: { validationKey: 'contracts:aBankTransferNeedsAReference' },
  });
export type DepositRecordInput = z.input<typeof depositRecordSchema>;
export type DepositRecord = z.output<typeof depositRecordSchema>;

export const depositVoidSchema = z.object({ reason: text(500) });

export const depositSearchSchema = z
  .object({
    contractId: optional(uuidSchema),
    roomId: optional(uuidSchema),
    status: optional(depositStatusSchema),
    method: optional(depositMethodSchema),
    collectedFrom: optional(date),
    collectedTo: optional(date),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
  })
  .refine(
    (value) =>
      !value.collectedFrom ||
      !value.collectedTo ||
      value.collectedTo >= value.collectedFrom,
    {
      path: ['collectedTo'],
      params: { validationKey: 'contracts:endDateBeforeStartDate' },
    },
  );
export type DepositSearchInput = {
  contractId?: string | null;
  roomId?: string | null;
  status?: (typeof depositStatusValues)[number] | null;
  method?: (typeof depositMethodValues)[number] | null;
  collectedFrom?: string | null;
  collectedTo?: string | null;
  page?: number;
  pageSize?: number;
};
export type DepositSearch = z.output<typeof depositSearchSchema>;
export const isEmptyDepositSearch = (input: DepositSearch) =>
  input.contractId === null &&
  input.roomId === null &&
  input.status === null &&
  input.method === null &&
  input.collectedFrom === null &&
  input.collectedTo === null;

/** The server's limits. It checks the real bytes; these only save a pointless upload. */
export const attachmentRules = {
  maxBytes: 10 * 1024 * 1024,
  extensions: [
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
  ],
} as const satisfies FileRules;
export const attachmentLimit = 5;

export const attachmentFileProblem = (file: { name: string; size: number }) =>
  checkFile(file, attachmentRules);

/** What stops a pending Contract from activating, in the order the server lists them. */
export const activationBlockerValues = [
  'room_not_available',
  'deposit_required',
  'no_occupants',
  'participant_not_eligible',
  'capacity_exceeded',
  'stay_overlap',
] as const;

/**
 * One Meter value at a move-in or move-out. The server checks it against the Meter's latest
 * reading; the dialog checks only that it is a whole number that is not negative.
 */
export const handoverReadingSchema = z.object({
  meterId: uuidSchema,
  value: integerSchema.refine(
    (value) => value >= 0,
    validationIssue('contracts:readingMustBeAWholeNumber'),
  ),
});
export type HandoverReadingInput = z.input<typeof handoverReadingSchema>;

/**
 * The signed date and the optional move-in day may not be after today. The lower bound is
 * the Contract start, which the dialog checks because the schema does not know it.
 */
export const contractActivateSchema = z.object({
  signedOn: pastOrToday,
  moveInDate: optional(pastOrToday),
  version: versionSchema,
  readings: z.array(handoverReadingSchema).optional(),
});
export type ContractActivateInput = z.input<typeof contractActivateSchema>;

export const contractMoveInSchema = z.object({
  moveInDate: pastOrToday,
  version: versionSchema,
  readings: z.array(handoverReadingSchema).optional(),
});
export type ContractMoveInInput = z.input<typeof contractMoveInSchema>;

/** A reason is one required line of at most 500 characters. */
export const contractCancelSchema = z.object({
  reason: text(500),
  version: versionSchema,
});
export type ContractCancelInput = z.input<typeof contractCancelSchema>;

export const roomTargetValues = ['available', 'inactive'] as const;

/**
 * The first day the Occupants are no longer there. The lower bounds (the Contract start
 * and the move-in day) are checked by the dialog, which knows them.
 */
export const contractCloseSchema = z.object({
  actualEndDate: pastOrToday,
  roomTarget: z.enum(roomTargetValues),
  reason: text(500),
  version: versionSchema,
  readings: z.array(handoverReadingSchema).optional(),
});
export type ContractCloseInput = z.input<typeof contractCloseSchema>;

export type ContractParticipantsInput = z.input<
  typeof contractParticipantsSchema
>;

export type ContractCreateInput = z.input<typeof contractCreateSchema>;
export type ContractCreate = z.output<typeof contractCreateSchema>;
export type ContractUpdateInput = z.input<typeof contractUpdateSchema>;
export type ContractUpdate = z.output<typeof contractUpdateSchema>;

const searchText = (max: number) =>
  optional(
    z
      .string()
      .refine(
        (value) => hasNoControlCharacters(value),
        validationIssue('contracts:controlCharactersAreNotAllowed'),
      )
      .transform((value) => value.trim())
      .pipe(z.string().max(max)),
  );

export const contractSearchSchema = z
  .object({
    code: searchText(50),
    roomId: optional(uuidSchema),
    status: optional(contractStatusSchema),
    holderName: searchText(200),
    startFrom: optional(date),
    startTo: optional(date),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
  })
  .refine(
    (value) =>
      !value.startFrom || !value.startTo || value.startTo >= value.startFrom,
    {
      path: ['startTo'],
      params: { validationKey: 'contracts:endDateBeforeStartDate' },
    },
  );

// Written out: preprocessed fields would otherwise infer as required `unknown`.
export type ContractSearchInput = {
  code?: string | null;
  roomId?: string | null;
  status?: (typeof contractStatusValues)[number] | null;
  holderName?: string | null;
  startFrom?: string | null;
  startTo?: string | null;
  page?: number;
  pageSize?: number;
};
export type ContractSearch = z.output<typeof contractSearchSchema>;

export const isEmptySearch = (input: ContractSearch) =>
  input.code === null &&
  input.roomId === null &&
  input.status === null &&
  input.holderName === null &&
  input.startFrom === null &&
  input.startTo === null;

/** Money arrives as a lossless numeric string, so a large amount is never rounded. */
const money = z.union([
  z.string().regex(/^\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const instant = z.string();

export const contractSummarySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  status: contractStatusSchema,
  startDate: dateOnly,
  plannedEndDate: dateOnly.nullable(),
  rentAmount: money,
  holderName: z.string().nullable(),
  holderPhone: z.string().nullable(),
  version: versionSchema,
});

export const depositSummarySchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  contractCode: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  amount: money,
  collectedOn: dateOnly,
  method: z.string(),
  reference: z.string().nullable(),
  status: z.string(),
  voidReason: z.string().nullable(),
  recordedAt: instant,
});
export const depositPageSchema = pageSchema(depositSummarySchema);
export const depositRecordedSchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  status: z.string(),
});
export type DepositSummary = z.output<typeof depositSummarySchema>;

export const contractPageSchema = pageSchema(contractSummarySchema);

export const contractTermsSchema = z.object({
  rentAmount: money,
  currency: z.string(),
  billingCycle: z.string(),
  billingDay: integerSchema.nullable(),
  chargeStartBasis: chargeStartBasisSchema.nullable(),
  agreedDepositAmount: money.nullable(),
  textTerms: z.string().nullable(),
  note: z.string().nullable(),
});

const depositSchema = z.object({
  id: uuidSchema,
  amount: money,
  collectedOn: dateOnly,
  method: z.string(),
  reference: z.string().nullable(),
  status: z.string(),
  voidReason: z.string().nullable(),
  voidedAt: instant.nullable(),
  recordedAt: instant,
});

export const attachmentSchema = z.object({
  id: uuidSchema,
  contentType: z.string(),
  size: integerSchema,
  uploadedAt: instant,
});

const memberSchema = z.object({
  tenantId: uuidSchema,
  fullName: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  role: z.string(),
  isPrimary: z.boolean(),
});

const occupantSchema = z.object({
  tenantId: uuidSchema,
  fullName: z.string(),
  status: z.string(),
  startDate: dateOnly,
  endDate: dateOnly.nullable(),
});

/** A Meter the next move-in or move-out asks a reading for, with its latest reading. */
export const handoverMeterSchema = z.object({
  meterId: uuidSchema,
  code: z.string(),
  utility: z.string(),
  unit: z.string(),
  kind: z.string(),
  latestReadingDate: dateOnly.nullable(),
  latestValue: integerSchema.nullable(),
});
export type HandoverMeter = z.output<typeof handoverMeterSchema>;

/**
 * `members` and `occupants` are absent, not null, for a reader without
 * `contract.manage`. A blocker or term this release does not know is kept as text.
 */
export const contractSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string(),
  status: contractStatusSchema,
  version: versionSchema,
  createdAt: instant,
  roomId: uuidSchema,
  roomCode: z.string(),
  startDate: dateOnly,
  plannedEndDate: dateOnly.nullable(),
  roomStatus: z.enum(roomStatusValues),
  roomCapacity: integerSchema,
  occupantCount: integerSchema,
  signedOn: dateOnly.nullable(),
  signedAt: instant.nullable(),
  movedInOn: dateOnly.nullable(),
  actualEndDate: dateOnly.nullable(),
  closureReason: z.string().nullable(),
  closedAt: instant.nullable(),
  cancelReason: z.string().nullable(),
  cancelledAt: instant.nullable(),
  activationBlockers: z.array(z.string()),
  handoverMeters: z.array(handoverMeterSchema),
  terms: contractTermsSchema,
  termsLocked: z.boolean(),
  deposits: z.array(depositSchema),
  attachments: z.array(attachmentSchema),
  missingTerms: z.array(z.string()),
  primaryHolderPhone: z.string().nullable(),
  members: z.array(memberSchema).optional(),
  occupants: z.array(occupantSchema).optional(),
});

export const contractCreatedSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string(),
  version: versionSchema,
});

export const contractUpdatedSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string(),
  status: contractStatusSchema,
  version: versionSchema,
});

export type ContractAttachment = z.output<typeof attachmentSchema>;
export type ContractDeposit = z.output<typeof depositSchema>;
export type ContractSummary = z.output<typeof contractSummarySchema>;
export type ContractPage = z.output<typeof contractPageSchema>;
export type Contract = z.output<typeof contractSchema>;
export type ContractTerms = z.output<typeof contractTermsSchema>;
export type ContractCreated = z.output<typeof contractCreatedSchema>;
export type ContractUpdated = z.output<typeof contractUpdatedSchema>;
export type ContractStatus = z.output<typeof contractStatusSchema>;
export type ChargeStartBasis = z.output<typeof chargeStartBasisSchema>;

/** Parses a response and checks it belongs to the requested Property and Contract. */
export const parseContractResponse = <S extends z.ZodType>(
  schema: S,
  response: unknown,
  expected: Record<string, string | undefined> = {},
): z.output<S> =>
  parseContract(
    schema.refine((value) =>
      Object.entries(expected).every(
        ([key, id]) => (value as Record<string, unknown>)[key] === id,
      ),
    ),
    response,
  );
