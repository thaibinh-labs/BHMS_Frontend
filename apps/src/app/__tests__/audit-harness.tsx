// Shared setup for the Audit page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import {
  auditFixtureDetails,
  auditFixtureNow,
} from '@/testing/mocks/audit-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { renderAppRoute } from '@/testing/render-app-route';
import { screen, userEvent } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const P = fixtureIds.propertyA;

export let unmount: (() => void) | undefined;

setupWorkflowTests('audit');

beforeEach(() => {
  resetAccessFixtures();
  resetMockSession();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmount?.();
  tokenStore.clear();
});

export const mount = async (
  path = '/app/audit?scope=all',
  account = 'owner',
) => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const view = await renderAppRoute(path);
  const { router } = view;
  unmount = view.unmount;

  return { router, user: userEvent.setup() };
};

export const page = (
  items = [auditFixtureDetails[1].event],
  nextCursor: string | null = null,
) => ({
  items,
  hasMore: nextCursor !== null,
  nextCursor,
  effectiveFromUtc: '2026-10-15T12:00:00Z',
  effectiveToUtc: auditFixtureNow,
});

export const event = (number: number, propertyId: string | null = null) => ({
  ...auditFixtureDetails[1].event,
  id: `70000000-0000-4000-8000-${String(number).padStart(12, '0')}`,
  action: `Action.${number}`,
  property: propertyId === null ? null : { id: propertyId, current: null },
});

export const historyTable = () =>
  screen.findByRole('table', { name: 'Lịch sử thao tác' });

export const selectAudit = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
};

export const enterCode = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  value: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(
    screen.getByRole('combobox', {
      name: `Tìm ${label.toLocaleLowerCase('vi-VN')}`,
    }),
  );
  await user.paste(value);
  await user.click(screen.getByRole('option', { name: value }));
};
