import { z } from 'zod';

const bearerTokensSchema = z.object({
  accessToken: z.string().trim().min(1),
  refreshToken: z.string().trim().min(1),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number().int().positive().safe(),
});

export type BearerTokens = z.infer<typeof bearerTokensSchema>;

const bearerTokenResponseSchema = bearerTokensSchema.extend({
  tokenType: z
    .literal('Bearer')
    .nullish()
    .transform(() => 'Bearer' as const),
  expiresIn: z
    .union([z.number(), z.string().regex(/^-?(?:0|[1-9]\d*)$/)])
    .transform(Number)
    .pipe(bearerTokensSchema.shape.expiresIn),
});

export const normalizeBearerTokens = (response: unknown): BearerTokens => {
  const result = bearerTokenResponseSchema.safeParse(response);
  if (!result.success) throw new Error('Invalid bearer token response.');

  return result.data;
};

const storageKey = 'bhms.auth.tokens.v1';
const listeners = new Set<() => void>();

const getStorage = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

const isBearerTokens = (value: unknown): value is BearerTokens => {
  return bearerTokensSchema.safeParse(value).success;
};

const notify = () => listeners.forEach((listener) => listener());

export const tokenStore = {
  read: (): BearerTokens | null => {
    const storage = getStorage();
    if (!storage) return null;
    const raw = storage.getItem(storageKey);
    if (!raw) return null;

    try {
      const tokens = JSON.parse(raw) as unknown;
      if (isBearerTokens(tokens)) return tokens;
    } catch {
      // Malformed browser storage is treated as an anonymous session.
    }

    storage.removeItem(storageKey);

    return null;
  },
  write: (tokens: BearerTokens) => {
    if (!isBearerTokens(tokens))
      throw new Error('Invalid bearer token response.');
    getStorage()?.setItem(storageKey, JSON.stringify(tokens));
    notify();
  },
  clear: () => {
    const storage = getStorage();
    const hadTokens = Boolean(storage?.getItem(storageKey));
    storage?.removeItem(storageKey);
    if (hadTokens) notify();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },
};
