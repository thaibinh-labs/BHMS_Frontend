import {
  screen,
  waitFor,
  within,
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

/** The segments of a date field, which is a group named by its label. */
const daySegments = (label: string) =>
  within(screen.getByRole('group', { name: label })).getAllByRole('spinbutton');

/** Types a day into a date field as `ddMMyyyy`; the segments move on by themselves. */
export const typeDay = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  digits: string,
) => {
  await screen.findByRole('group', { name: label });
  await user.click(daySegments(label)[0]);
  await user.keyboard(digits);
};

/** Empties every segment of a date field. */
export const clearDay = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) => {
  for (const segment of daySegments(label)) {
    await user.click(segment);
    await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
  }
};

/** What a date field shows, as `dd/MM/yyyy`. */
export const dayText = (label: string) =>
  daySegments(label)
    .map((segment) => segment.textContent?.replace(/‎/g, ''))
    .join('/');

/**
 * Fails when two buttons of a dialog start with the same word, such as Hủy and Hủy nháp, so a
 * reader cannot mistake the dismiss button for the action. The corner close button is left out.
 */
export const expectDistinctActions = (dialog: HTMLElement) => {
  const words = within(dialog)
    .getAllByRole('button')
    .filter((button) => !button.hasAttribute('aria-label'))
    .map((button) =>
      (button.textContent ?? '').trim().split(/\s+/)[0].toLocaleLowerCase('vi'),
    )
    .filter(Boolean);
  const repeated = words.filter((word, index) => words.indexOf(word) !== index);
  if (repeated.length)
    throw new Error(
      `Dialog buttons share a first word: ${repeated.join(', ')} (${words.join(' | ')}).`,
    );
};

export { screen, userEvent, waitFor, within };
