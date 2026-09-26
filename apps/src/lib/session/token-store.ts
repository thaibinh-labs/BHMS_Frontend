export type BearerTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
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
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.accessToken === 'string' &&
    candidate.accessToken.length > 0 &&
    typeof candidate.refreshToken === 'string' &&
    candidate.refreshToken.length > 0 &&
    typeof candidate.tokenType === 'string' &&
    typeof candidate.expiresIn === 'number'
  );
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
