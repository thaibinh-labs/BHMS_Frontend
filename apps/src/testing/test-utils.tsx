import {
  screen,
  waitFor,
  render as testingLibraryRender,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AppProviders } from '@/app/provider';

export const render = (
  ui: React.ReactElement,
  options?: Parameters<typeof testingLibraryRender>[1],
) =>
  testingLibraryRender(ui, {
    wrapper: ({ children }) => <AppProviders>{children}</AppProviders>,
    ...options,
  });

export const view = testingLibraryRender;

/**
 * Opens the page overflow menu and chooses an action once it shows its settled name.
 * After a save the label and disabled reason follow refreshed data, which can take
 * longer than the default 1 s wait on slow CI runners.
 */
export const choosePageAction = async (name: string | RegExp) => {
  await waitFor(
    async () => {
      if (!screen.queryByRole('menu'))
        await userEvent.click(
          screen.getByRole('button', { name: 'Thêm thao tác trang' }),
        );
      expect(screen.getByRole('menuitem', { name })).toBeInTheDocument();
    },
    { timeout: 5_000 },
  );
  await userEvent.click(screen.getByRole('menuitem', { name }));
};

export { screen, userEvent, waitFor };
