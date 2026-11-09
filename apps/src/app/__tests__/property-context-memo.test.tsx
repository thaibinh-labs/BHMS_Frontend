import * as React from 'react';
import { MemoryRouter } from 'react-router';

import { useOptionalPropertyContext } from '@/lib/property-context';
import { render, screen, userEvent } from '@/testing/test-utils';

import { PropertyContextProvider } from '../property-context-provider';

let consumerPasses = 0;

const Consumer = () => {
  consumerPasses += 1;
  useOptionalPropertyContext();

  return null;
};

// A constant element: the consumer re-renders only when the context value changes.
const consumer = <Consumer />;

const Harness = () => {
  const [count, setCount] = React.useState(0);

  return (
    <>
      <button onClick={() => setCount(count + 1)}>Re-render {count}</button>
      <PropertyContextProvider>{consumer}</PropertyContextProvider>
    </>
  );
};

test('consumers do not re-render when the provider re-renders with equal values', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/app/properties']}>
      <Harness />
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'Re-render 0' });
  const passesBefore = consumerPasses;

  await user.click(screen.getByRole('button', { name: 'Re-render 0' }));
  await user.click(screen.getByRole('button', { name: 'Re-render 1' }));

  expect(screen.getByRole('button', { name: 'Re-render 2' })).toBeVisible();
  expect(consumerPasses).toBe(passesBefore);
});
