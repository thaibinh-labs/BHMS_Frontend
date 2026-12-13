// Shared setup for the dashboard and report page tests. Vitest loads modules per test file,
// so importing this registers the hooks below for that file only.
import { within } from '@testing-library/react';

import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import { resetAccessFixtures } from '@/testing/mocks/access-fixtures';
import { resetFinancialFixtures } from '@/testing/mocks/financial-report-handlers';
import { resetMockSession } from '@/testing/mocks/handlers';
import { resetReportFixtures } from '@/testing/mocks/report-handlers';
import { server } from '@/testing/mocks/server';
import { renderAppRoute } from '@/testing/render-app-route';
import { userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export let unmount: (() => void) | undefined;

setupWorkflowTests('dashboard');

beforeEach(() => {
  resetAccessFixtures();
  resetReportFixtures();
  resetFinancialFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
  server.events.removeAllListeners();
});

export const mount = async (path = '/app', account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  unmount = view.unmount;

  return { router: view.router, user: userEvent.setup() };
};

/** The rows that hold data, not the header or the Property group titles. */
export const dataRows = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('cell').length > 0);
