import { api, type RequestOptions } from '@/lib/api-client';
import { isApiError, type ApiError } from '@/lib/api-error';

// Keys for creates whose outcome is still unknown, by a digest of route and body.
const uncertainCreates = new Map<string, string>();

const digest = async (text: string) => {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  );

  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
};

/** No response, a server failure, or the first attempt still running: the create may have happened. */
export const isUncertainOutcome = (error: ApiError) =>
  error.status === null ||
  error.status >= 500 ||
  error.kind === 'concurrency-conflict';

/**
 * POSTs a create with an Idempotency-Key. Retrying the same body after an unknown
 * outcome reuses the key, so the server replays the first result instead of creating twice.
 */
export const sendCreate = async (
  path: string,
  body: unknown,
  options: RequestOptions = {},
) => {
  const intent = await digest(`${path}
${JSON.stringify(body)}`);
  const key = uncertainCreates.get(intent) ?? crypto.randomUUID();
  uncertainCreates.set(intent, key);

  try {
    const result = await api.post<unknown>(path, body, {
      ...options,
      headers: { ...options.headers, 'Idempotency-Key': key },
    });
    uncertainCreates.delete(intent);

    return result;
  } catch (error) {
    if (!isApiError(error) || !isUncertainOutcome(error))
      uncertainCreates.delete(intent);
    throw error;
  }
};
