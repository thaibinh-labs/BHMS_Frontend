import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const integerSchema = z
  .union([z.number(), z.string().regex(/^-?\d+$/)])
  .transform(Number)
  .pipe(z.number().int().safe());
export const versionSchema = integerSchema.pipe(
  z.number().min(1).max(4294967295),
);

export const pageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    totalCount: integerSchema.pipe(z.number().min(0)),
    page: integerSchema.pipe(z.number().min(1)),
    pageSize: integerSchema.pipe(z.number().min(1).max(100)),
  });
export type ListInput = { search?: string; page?: number; pageSize?: number };
export type HierarchyListInput = ListInput & { status?: 'active' | 'inactive' };

export const parseContract = <Schema extends z.ZodTypeAny>(
  schema: Schema,
  response: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(response);

  if (!result.success) {
    // Do not attach the response: it may contain private account information.
    throw {
      kind: 'unexpected',
      status: null,
      code: 'invalid_response',
      title: 'Dữ liệu phản hồi không hợp lệ',
      fieldErrors: {},
    };
  }

  return result.data;
};
