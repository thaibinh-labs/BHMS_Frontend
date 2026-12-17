import { userEvent, view, screen, waitFor } from '@/testing/test-utils';

import { AppStartup } from '../startup';

test('shows startup loading until initialization completes', async () => {
  const initialize = vi.fn(() => new Promise<void>(() => undefined));

  view(
    <AppStartup initialize={initialize}>
      <p>Application ready</p>
    </AppStartup>,
  );

  expect(screen.getByRole('status')).toHaveTextContent('Đang khởi động BHMS');
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(document.title).toBe('Đang khởi động BHMS… | BHMS');
  expect(screen.queryByText('Application ready')).not.toBeInTheDocument();
});

test('shows a safe startup failure and retries initialization', async () => {
  const initialize = vi
    .fn<() => Promise<void>>()
    .mockRejectedValueOnce(new Error('sensitive startup detail'))
    .mockResolvedValueOnce(undefined);

  view(
    <AppStartup initialize={initialize}>
      <p>Application ready</p>
    </AppStartup>,
  );

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'BHMS-STARTUP-ERROR',
  );
  await waitFor(() =>
    expect(document.title).toBe('Không thể khởi động BHMS | BHMS'),
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(
    screen.queryByText('sensitive startup detail'),
  ).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

  expect(await screen.findByText('Application ready')).toBeInTheDocument();
  expect(initialize).toHaveBeenCalledTimes(2);
});
