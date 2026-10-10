import { screen, userEvent, view } from '@/testing/test-utils';

import { Button } from './button';

test('disables a native button while loading and exposes its busy state', async () => {
  const onClick = vi.fn();

  view(
    <Button isLoading onClick={onClick}>
      Save changes
    </Button>,
  );

  const button = screen.getByRole('button', {
    name: 'Save changes',
  });

  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(
    screen.queryByRole('img', { name: /loading/i }),
  ).not.toBeInTheDocument();

  await userEvent.click(button);

  expect(onClick).not.toHaveBeenCalled();
});

test('blocks activation for a loading asChild control', async () => {
  const onClick = vi.fn();

  view(
    <Button asChild isLoading onClick={onClick}>
      <a href="/properties">Properties</a>
    </Button>,
  );

  const link = screen.getByRole('link', { name: /properties/i });
  expect(link).toHaveAttribute('aria-disabled', 'true');

  await userEvent.click(link);

  expect(onClick).not.toHaveBeenCalled();
});
