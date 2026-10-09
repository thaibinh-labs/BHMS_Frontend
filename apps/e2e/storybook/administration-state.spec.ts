import { expect, test } from '@playwright/test';

test('rate-limit state renders safe feedback in the Storybook host', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=states-statesurface--rate-limited&viewMode=story',
  );
  await expect(page.getByRole('alert')).toContainText('45');
  await expect(page.getByText('Server wording is not rendered')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thử lại' })).toHaveCount(0);
});
