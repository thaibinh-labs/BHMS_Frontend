import { HttpResponse, type JsonBodyType } from 'msw';
import type { z } from 'zod';

type Fault = {
  status: number;
  code: string;
  errors?: Record<string, string[]>;
};

/** Ends a mock handler with the Problem Details the backend sends. */
export const fail = (
  status: number,
  code: string,
  errors?: Record<string, string[]>,
): never => {
  throw { status, code, errors } satisfies Fault;
};

/** Runs a mock handler, turning a `fail` into its error response. */
export const execute = async (
  work: () => unknown | Promise<unknown>,
  status = 200,
) => {
  try {
    return HttpResponse.json((await work()) as JsonBodyType, { status });
  } catch (cause) {
    const fault = cause as Partial<Fault>;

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

/** Parses a body as the backend validates it, naming fields the way it does. */
export const validate = <S extends z.ZodType>(schema: S, input: unknown) => {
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

  return result.data as z.output<S>;
};
