import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import * as React from 'react';

import { createApiError } from '@/lib/api-error';
import { fixtureActors } from '@/lib/session/fixture-actors';

import { usePropertyCommand } from './use-property-command';

const actor = fixtureActors.Manager;
const access = {
  propertyId: 'p1',
  roleId: 'r1',
  roleName: 'Manager',
  roleCapabilities: [],
  extraCapabilities: [],
  effectiveCapabilities: ['property.read', 'property.manage'],
  accessVersion: actor.accessVersion,
  hasGlobalAccess: false,
};
const revalidateAuthority = vi.fn();

vi.mock('@/lib/session/session-provider', () => ({
  useSession: () => ({
    actor,
    revalidateActor: vi.fn().mockResolvedValue(actor),
  }),
}));

vi.mock('@/lib/property-context', () => ({
  usePropertyContext: () => ({ revalidateAuthority }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const renderCommand = () =>
  renderHook(
    () =>
      usePropertyCommand({
        authority: 'property-manage',
        scope: { propertyId: 'p1' },
      }),
    { wrapper },
  );

beforeEach(() => {
  revalidateAuthority.mockResolvedValue({ actor, access });
});

test('runs the write after rechecking authority', async () => {
  const { result } = renderCommand();
  const write = vi.fn().mockResolvedValue('saved');

  let value: unknown;
  await act(async () => {
    value = await result.current.run(write);
  });

  expect(revalidateAuthority).toHaveBeenCalled();
  expect(write).toHaveBeenCalledTimes(1);
  expect(value).toBe('saved');
});

test('an authority change before the write blocks it as forbidden', async () => {
  revalidateAuthority.mockResolvedValue({
    actor,
    access: { ...access, effectiveCapabilities: ['property.read'] },
  });
  const { result } = renderCommand();
  const write = vi.fn();

  await act(async () => {
    await result.current.run(write);
  });

  expect(write).not.toHaveBeenCalled();
  expect(result.current.error?.kind).toBe('forbidden');
  expect(result.current.blocked).toBe(true);
});

test('a stale write blocks replay until recovery', async () => {
  const { result } = renderCommand();
  const write = vi
    .fn()
    .mockRejectedValue(createApiError('concurrency-conflict', { status: 409 }));

  await act(async () => {
    await result.current.run(write);
  });
  expect(result.current.blocked).toBe(true);

  await act(async () => {
    await result.current.run(write);
  });
  expect(write).toHaveBeenCalledTimes(1);
});

test('a validation failure maps field errors and stays retryable', async () => {
  const { result } = renderCommand();
  const write = vi.fn().mockRejectedValue(
    createApiError('validation', {
      status: 400,
      fieldErrors: { Name: ['Required'] },
    }),
  );

  await act(async () => {
    await result.current.run(write);
  });

  expect(result.current.errors).toMatchObject({ name: 'Required' });
  expect(result.current.blocked).toBe(false);
});
