import {
  render as testingLibraryRender,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AppProvider } from '@/app/provider';

export const render = (
  ui: React.ReactElement,
  options?: Parameters<typeof testingLibraryRender>[1],
) =>
  testingLibraryRender(ui, {
    wrapper: ({ children }) => <AppProvider>{children}</AppProvider>,
    ...options,
  });

export const view = testingLibraryRender;

export { screen, userEvent, waitFor };
