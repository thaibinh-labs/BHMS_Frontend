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
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(document.title).toBe('Đã xảy ra lỗi khi hiển thị BHMS | BHMS');
  expect(screen.queryByText('sensitive render detail')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

  expect(await screen.findByText('Recovered content')).toBeInTheDocument();
  consoleError.mockRestore();
});

test('shows the correlation ID of an API error as the reference', () => {
  render(
    <MainErrorFallback
      error={{
        kind: 'unexpected',
        status: 500,
        title: 'x',
        fieldErrors: {},
        correlationId: 'corr-789',
      }}
      resetErrorBoundary={() => undefined}
    />,
  );

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Mã tham chiếu: corr-789',
  );
});
