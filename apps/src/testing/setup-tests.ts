import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

import { appI18n } from '@/lib/i18n/instance';
import { server } from '@/testing/mocks/server';

vi.mock('zustand');

// The 1 s default is too short for full route renders on shared CI runners.
configure({ asyncUtilTimeout: 5000 });

// React Router passes jsdom's AbortSignal to Node's Request, which rejects it.
// Dropping the signal only stops route loaders from being aborted in tests.
const NativeRequest = globalThis.Request;
globalThis.Request = class extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input, { ...init, signal: undefined });
  }
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());

beforeEach(async () => {
  await appI18n.changeLanguage('vi');
  document.documentElement.lang = 'vi';
  const ResizeObserverMock = vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));

  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => undefined;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
  window.btoa = (str: string) => Buffer.from(str, 'binary').toString('base64');
  window.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');
});

afterEach(() => server.resetHandlers());
