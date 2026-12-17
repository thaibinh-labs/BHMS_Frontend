import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

import { appI18n } from '@/lib/i18n/instance';
import { allCatalogs } from '@/testing/locale-catalogs';
import { server } from '@/testing/mocks/server';

vi.mock('zustand');

// Workers share the CPU, so a lazy page can take longer than the 1 s default to appear.
configure({ asyncUtilTimeout: 5000 });

// React Router passes jsdom's AbortSignal to Node's Request, which rejects it.
// Dropping the signal only stops route loaders from being aborted in tests.
const NativeRequest = globalThis.Request;
globalThis.Request = class extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input, { ...init, signal: undefined });
  }
};

// Pages load their module namespaces with the route; tests start with all of them.
for (const [language, catalogs] of Object.entries(allCatalogs))
  for (const [namespace, catalog] of Object.entries(catalogs))
    appI18n.addResourceBundle(language, namespace, catalog);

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
