import { expect, test } from '@playwright/test';

test('link contexts retain discoverability, focus and disabled semantics', async ({
  page,
}) => {
  await page.goto('/iframe.html?id=ui-link--contexts&viewMode=story');
  const prose = page.getByRole('link', {
    name: 'inline guidance',
    exact: true,
  });
  await expect(prose).toHaveCSS('text-decoration-line', 'underline');
  const controls = [
    page.getByRole('link', { name: 'Standalone details', exact: true }),
    page.getByRole('button', { name: 'Link action', exact: true }),
    page.getByRole('link', { name: 'Linked action', exact: true }),
    page.getByRole('link', { name: 'Table identity', exact: true }),
  ];

  for (const control of controls) {
    await page.mouse.move(0, 0);
    await expect(control).toHaveCSS('text-decoration-line', 'none');
    await control.hover();
    await expect(control).toHaveCSS('text-decoration-line', 'underline');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await control.focus();
    await expect(control).toHaveCSS('text-decoration-line', 'underline');
    expect(
      await control.evaluate((element) => element.matches(':focus-visible')),
    ).toBe(true);
    // The decoration policy must not replace the existing focus indicator.
    expect(
      await control.evaluate((element) => {
        const style = getComputedStyle(element);

        return style.boxShadow !== 'none' || style.outlineStyle !== 'none';
      }),
    ).toBe(true);
    await control.hover();
    await page.mouse.down();
    await expect(control).toHaveCSS('text-decoration-line', 'underline');
    await page.mouse.up();
    await control.evaluate((element) => (element as HTMLElement).blur());
  }

  const selective = page.getByRole('link', { name: /Selective identity/ });
  await selective.hover();
  await expect(selective).toHaveCSS('text-decoration-line', 'none');
  await expect(selective.getByText('Selective identity')).toHaveCSS(
    'text-decoration-line',
    'underline',
  );
  await expect(selective.getByText('Supporting identity text')).toHaveCSS(
    'text-decoration-line',
    'none',
  );
  await page.mouse.move(0, 0);
  await page.keyboard.press('Tab');
  await selective.focus();
  await expect(selective.getByText('Selective identity')).toHaveCSS(
    'text-decoration-line',
    'underline',
  );
  await expect(selective.getByText('Supporting identity text')).toHaveCSS(
    'text-decoration-line',
    'none',
  );

  for (const name of ['Disabled action', 'Loading action']) {
    await expect(
      page.getByRole('button', { name, exact: true }),
    ).toBeDisabled();
  }

  for (const name of ['Disabled linked action', 'Loading linked action']) {
    const control = page.getByRole('link', { name, exact: true });
    await expect(control).toHaveAttribute('aria-disabled', 'true');
    // Send real pointer input to exercise the component's disabled activation guard.
    await control.hover();
    await page.mouse.down();
    await page.mouse.up();
    await expect(page).not.toHaveURL(/#blocked/);
    await control.focus();
    await page.keyboard.press('Enter');
    await expect(page).not.toHaveURL(/#blocked/);
  }
});

for (const width of [375, 768, 1440]) {
  test(`generic confirmation wraps and scrolls at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 320 });
    await page.goto(
      '/iframe.html?id=ui-confirmation-dialog--long-content&viewMode=story',
    );
    const trigger = page.getByRole('button', { name: 'Open', exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(dialog).toHaveAccessibleDescription(
      /Review the affected item/,
    );
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await expect(cancel).toBeFocused();
    await dialog.evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished),
      );
    });
    expect(
      await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    expect(
      await dialog.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      ),
    ).toBe(true);

    for (const button of await dialog.getByRole('button').all()) {
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    await cancel.scrollIntoViewIfNeeded();
    await expect(cancel).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: info.outputPath(`confirmation-short-${width}.png`),
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test('confirmation without a body has no empty description section', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=ui-confirmation-dialog--without-body&viewMode=story',
  );
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).not.toHaveAttribute('aria-describedby');
  await expect(dialog.locator(':scope > div')).toHaveCount(2);
});
