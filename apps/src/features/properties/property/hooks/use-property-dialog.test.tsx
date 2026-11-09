import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';

import type { Property } from '@/features/properties/api/property-contracts';
import { fixtureActors } from '@/lib/session/fixture-actors';

import { usePropertyDialog } from './use-property-dialog';

const property: Property = {
  id: '10000000-0000-4000-8000-000000000001',
  code: 'A',
  name: 'Khu A',
  address: null,
  description: null,
  status: 'active',
  version: 3,
};
const session = { actor: fixtureActors.Owner };
const context = {
  property: { ...property } as Property | null,
  can: vi.fn(() => true),
};
const run = vi.fn();
const setErrors = vi.fn();

vi.mock('@/lib/session/session-provider', () => ({
  useSession: () => session,
}));
vi.mock('@/lib/property-context', () => ({
  usePropertyContext: () => context,
}));
vi.mock('@/features/properties/shared/hooks/use-property-command', () => ({
  usePropertyCommand: () => ({
    busy: false,
    isRecovering: false,
    blocked: false,
    run,
    setErrors,
    validate: (_schema: unknown, value: unknown) => value,
  }),
}));

const event = {
  preventDefault: () => undefined,
} as React.FormEvent<HTMLFormElement>;

const renderDialog = (mode: 'edit' | 'lifecycle') =>
  renderHook(() =>
    usePropertyDialog({
      initial: property,
      mode,
      close: vi.fn(),
      committed: vi.fn(),
    }),
  );

beforeEach(() => {
  session.actor = fixtureActors.Owner;
  context.property = { ...property };
  context.can.mockReturnValue(true);
});

test('a stale snapshot never writes', async () => {
  context.property = { ...property, version: 4 };
  const { result } = renderDialog('edit');
  act(() => result.current.setValues({ ...property, name: 'Changed' }));

  await act(() => result.current.submit(event));

  expect(result.current.stale).toBe(true);
  expect(run).not.toHaveBeenCalled();
});

test('an unchanged edit does not write', async () => {
  const { result } = renderDialog('edit');

  await act(() => result.current.submit(event));

  expect(run).not.toHaveBeenCalled();
});

test('lifecycle needs Property creation rights and an explicit confirmation', async () => {
  session.actor = fixtureActors.Manager;
  const { result: denied } = renderDialog('lifecycle');
  expect(denied.current.permitted).toBe(false);

  session.actor = fixtureActors.Owner;
  const { result } = renderDialog('lifecycle');
  act(() => result.current.setReason('Closing for repairs'));

  await act(() => result.current.submit(event));

  expect(run).not.toHaveBeenCalled();
  expect(setErrors).toHaveBeenCalledWith({
    confirmation: expect.any(String),
  });
});
