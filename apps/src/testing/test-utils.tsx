import {
  render as testingLibraryRender,
  screen,
  waitFor,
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

export { screen, userEvent, waitFor };
