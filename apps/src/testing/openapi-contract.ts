import { z } from 'zod';

import contract from '../../../docs/integration/contracts/openapi-2026-12-10.json';

const methods = ['get', 'post', 'put', 'delete', 'patch'] as const;
type Method = (typeof methods)[number];

export type ContractModule =
  | 'administration'
  | 'rooms'
  | 'tenants'
  | 'contracts'
  | 'billing'
  | 'invoices'
  | 'reports'
  | 'search'
  | 'audit';
export type ContractOperation = readonly [Method, string, string];
type SchemaPair = readonly [string, z.ZodType];

type OpenApiSchema = {
  required?: string[];
  properties?: Record<string, unknown>;
};

const paths = contract.paths as Record<
  string,
  Partial<Record<Method, { responses: Record<string, unknown> }>>
>;
const schemas = contract.components.schemas as Record<string, OpenApiSchema>;

/** A path no module claims falls to administration, so a new backend area fails its test. */
export const operationOwner = (path: string): ContractModule => {
  const segments = path.split('/');
  if (segments.includes('audit-events')) return 'audit';
  if (segments.includes('reports')) return 'reports';
  if (path.endsWith('/v1/search')) return 'search';
  if (
    segments.includes('invoices') ||
    segments.includes('payments') ||
    segments.includes('debt')
  )
    return 'invoices';
  if (segments.includes('contracts') || segments.includes('deposits'))
    return 'contracts';
  if (
    segments.includes('meters') ||
    segments.includes('meter-readings') ||
    segments.includes('billing-periods') ||
    segments.includes('services') ||
    segments.includes('finalized-charges')
  )
    return 'billing';
  if (segments.includes('tenants')) return 'tenants';
  if (segments.includes('rooms')) return 'rooms';

  return 'administration';
};

/** Status adapters add `isActive` to the reason and version the form supplies. */
export const withStatus = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.extend({ isActive: z.boolean() });

/** The object a request or response schema reads, through preprocessing and wrappers. */
export const objectShape = (
  schema: z.core.$ZodType,
): Record<string, z.core.$ZodType> => {
  if (schema instanceof z.ZodObject) return schema.shape;
  if (schema instanceof z.ZodPipe)
    return objectShape(
      schema.in instanceof z.ZodTransform ? schema.out : schema.in,
    );
  if (
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodNullable ||
    schema instanceof z.ZodDefault
  )
    return objectShape(schema.unwrap());
  if (schema instanceof z.ZodArray) return objectShape(schema.element);

  throw new Error('Not an object schema');
};

const missing = (expected: readonly string[], actual: readonly string[]) =>
  expected.filter((name) => !actual.includes(name)).sort();

/** The component a property points at, directly, through `items` or a nullable union. */
const referenced = (property: unknown): string | undefined => {
  if (!property || typeof property !== 'object') return undefined;
  const { $ref, ...rest } = property as Record<string, unknown>;
  if (typeof $ref === 'string') return $ref.split('/').at(-1);

  return Object.values(rest)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map(referenced)
    .find(Boolean);
};

/** Drift between a Zod schema and an OpenAPI component, following nested components. */
const drift = (
  name: string,
  schema: z.core.$ZodType,
  direction: 'request' | 'response',
  at = name,
): string[] => {
  const declared = schemas[name];
  if (!declared) return [`${at}: ${name} is not in the OpenAPI snapshot`];
  const required = declared.required ?? [];
  const properties = declared.properties ?? {};

  let shape: Record<string, z.core.$ZodType>;

  try {
    shape = objectShape(schema);
  } catch {
    return [`${at}: not read as an object`];
  }

  const keys = Object.keys(shape);
  const undeclared = missing(keys, Object.keys(properties)).map(
    (key) => `${at}.${key} is not declared`,
  );
  const own =
    direction === 'request'
      ? missing(required, keys).map(
          (key) => `${at}.${key} is required but not sent`,
        )
      : missing(
          keys.filter((key) => !z.safeParse(shape[key], undefined).success),
          required,
        ).map((key) => `${at}.${key} may be absent but is required here`);

  return [
    ...undeclared,
    ...own,
    ...keys.flatMap((key) => {
      const nested = referenced(properties[key]);

      return nested ? drift(nested, shape[key], direction, `${at}.${key}`) : [];
    }),
  ];
};

/**
 * Checks a module's routes and Zod schemas against the frozen backend document, including
 * nested components. Requests must send every required field and nothing undeclared.
 * Responses must read only declared fields and may insist only on required ones.
 */
export const describeOpenApiContract = (
  module: ContractModule,
  {
    operations,
    requests = [],
    responses = [],
  }: {
    operations: readonly ContractOperation[];
    requests?: readonly SchemaPair[];
    responses?: readonly SchemaPair[];
  },
) =>
  describe(`${module} OpenAPI contract`, () => {
    test('lists every snapshot operation the module owns', () => {
      const owned = Object.entries(paths)
        .filter(([path]) => operationOwner(path) === module)
        .flatMap(([path, item]) =>
          methods
            .filter((method) => item[method])
            .map((method) => `${method} ${path}`),
        );

      expect(
        operations.map(([method, path]) => `${method} ${path}`).sort(),
      ).toEqual(owned.sort());
    });

    test.each(operations)('%s %s answers %s', (method, path, status) => {
      expect(paths[path]?.[method]?.responses).toHaveProperty(status);
    });

    if (requests.length)
      test.each(requests)('request %s matches the snapshot', (name, schema) => {
        expect(drift(name, schema, 'request')).toEqual([]);
      });

    if (responses.length)
      test.each(responses)(
        'response %s matches the snapshot',
        (name, schema) => {
          expect(drift(name, schema, 'response')).toEqual([]);
        },
      );
  });
