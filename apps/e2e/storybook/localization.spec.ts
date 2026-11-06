import { expect, test } from '@playwright/test';

for (const [label, count, value] of [
  ['Hour', 24, '23'],
  ['Minute', 60, '59'],
] as const) {
  test(`English wheel keeps the visible ${label} label and canonical values`, async ({
    page,
  }) => {
    await page.route('https://rsms.me/**', (route) => route.abort());
    await page.goto(
      `/iframe.html?id=ui-timewheel--drum&viewMode=story&globals=language:en&args=label:${label};count:${count};value:${value}`,
    );
    const wheel = page.getByRole('listbox', { name: label, exact: true });
    await expect(wheel).toBeVisible();
    await expect(page.getByText(label, { exact: true })).toBeVisible();
    await expect(wheel).toHaveAttribute('data-wheel-value', value);
    await wheel.focus();
    await page.keyboard.press('ArrowDown');
    await expect(wheel).toHaveAttribute('data-wheel-value', '00');
  });
}

test('English calendar translates controls without changing the selected canonical timestamp', async ({
  page,
}) => {
  await page.route('https://rsms.me/**', (route) => route.abort());
  await page.goto(
    '/iframe.html?id=ui-datetimepicker--default&viewMode=story&globals=language:en&args=label:Audit%20time',
  );
  const input = page.getByLabel('Audit time', { exact: true });
  await expect(input).toHaveValue('2026-10-23T09:30');
  await page
    .getByRole('button', { name: 'Select audit time', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Today', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Done', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('listbox', { name: 'Minute', exact: true }),
  ).toBeVisible();
  await expect(input).toHaveValue('2026-10-23T09:30');
});
