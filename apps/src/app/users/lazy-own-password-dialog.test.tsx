import { act } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { UnsavedChangesProvider, useDirtyForm } from '@/lib/unsaved-changes';
import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { LazyOwnPasswordDialog } from './lazy-own-password-dialog';

test('retry requires discard confirmation when the underlying workspace has a draft', async () => {
  const reloadPage = vi.fn();
  const load = vi.fn().mockRejectedValue(new Error('download failed'));

  const Draft = () => {
    useDirtyForm(true);

    return null;
  };

  view(
    <RouterProvider
      router={createMemoryRouter([
        {
          path: '/',
          element: (
            <UnsavedChangesProvider>
              <Draft />
              <LazyOwnPasswordDialog
                close={vi.fn()}
                load={load}
                reloadPage={reloadPage}
              />
            </UnsavedChangesProvider>
          ),
        },
      ])}
    />,
  );
  await screen.findByRole('alert');
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(reloadPage).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Ở lại' }));
  expect(reloadPage).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  await userEvent.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
  expect(reloadPage).toHaveBeenCalledOnce();
});

test('a failed download offers an explicit page reload without replaying the cached import', async () => {
  const load = vi.fn().mockRejectedValue(new Error('download failed'));
  const reloadPage = vi.fn();
  view(
    <LazyOwnPasswordDialog
      close={vi.fn()}
      load={load}
      reloadPage={reloadPage}
    />,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Tải biểu mẫu thất bại.',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(reloadPage).toHaveBeenCalledOnce();
  expect(load).toHaveBeenCalledOnce();
});

test('loading is dismissible and restores focus without adopting a late download', async () => {
  let resolve!: (value: { OwnPasswordDialog: () => JSX.Element }) => void;
  const load = vi.fn(
    () =>
      new Promise<{ OwnPasswordDialog: () => JSX.Element }>((done) => {
        resolve = done;
      }),
  );
  const restoreFocus = vi.fn();
  const close = vi.fn();
  const { unmount } = view(
    <LazyOwnPasswordDialog
      close={close}
      restoreFocus={restoreFocus}
      load={load}
    />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Đang tải…');
  await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(close).toHaveBeenCalledOnce();
  unmount();
  await waitFor(() => expect(restoreFocus).toHaveBeenCalledOnce());
  await act(async () =>
    resolve({ OwnPasswordDialog: () => <p>Obsolete form</p> }),
  );
  expect(screen.queryByText('Obsolete form')).not.toBeInTheDocument();
});
