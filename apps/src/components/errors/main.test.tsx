import * as React from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { userEvent, render, screen } from '@/testing/test-utils';

import { MainErrorFallback } from './main';

const ThrowOnRender = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) throw new Error('sensitive render detail');
  return <p>Recovered content</p>;
};

const RecoverableBoundary = () => {
  const [shouldThrow, setShouldThrow] = React.useState(true);

  return (
    <ErrorBoundary
      FallbackComponent={MainErrorFallback}
      onReset={() => setShouldThrow(false)}
    >
      <ThrowOnRender shouldThrow={shouldThrow} />
    </ErrorBoundary>
  );
};

test('renders a safe global fallback and recovers on retry', async () => {
  const consoleError = vi
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);

  render(<RecoverableBoundary />);

  expect(screen.getByRole('alert')).toHaveTextContent('BHMS-RENDER-ERROR');
  expect(screen.queryByText('sensitive render detail')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

  expect(await screen.findByText('Recovered content')).toBeInTheDocument();
  consoleError.mockRestore();
});
