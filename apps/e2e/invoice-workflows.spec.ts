import { expect, test, type Page } from './mock-test';

const P = '10000000-0000-4000-8000-000000000001';
const list = `/app/invoices?propertyId=${P}`;

const signIn = async (page: Page, account: string) => {
  await page.goto(list);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

// The mock starts with no Contract; one active Contract of a new Room is all a draft needs.
const seedContract = (page: Page) =>
  page.evaluate(async (propertyId) => {
    const rooms = '/src/testing/mocks/access-fixtures.ts';
    const contracts = '/src/testing/mocks/contract-handlers.ts';
    const { mockRooms } = await import(/* @vite-ignore */ rooms);
    const { mockContracts } = await import(/* @vite-ignore */ contracts);
    const roomId = '50000000-0000-4000-8000-000000000001';
    const holderId = '60000000-0000-4000-8000-000000000001';
    mockRooms.push({
      id: roomId,
      propertyId,
      code: '101',
      typeLabel: 'Standard',
      area: null,
      currentRentalAmount: '3000000',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'occupied',
      version: 1,
    });
    mockContracts.push({
      id: '70000000-0000-4000-8000-000000000001',
      propertyId,
      code: 'HD-TRO01-0001',
      status: 'active',
      version: 1,
      createdAt: '2026-11-22T03:00:00Z',
      roomId,
      startDate: '2026-11-01',
      plannedEndDate: null,
      primaryContractHolderTenantId: holderId,
      holderTenantId: holderId,
      rentAmount: 3000000,
      billingDay: 5,
      chargeStartBasis: 'contract_start',
      agreedDepositAmount: 3000000,
      textTerms: null,
      note: null,
    });
  }, P);

const forbidPayments = (page: Page) =>
  page.evaluate(async () => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const mswModule = '/node_modules/.vite/deps/msw.js';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
    worker.use(
      http.post('*/payments', () =>
        HttpResponse.json({ status: 403, code: 'forbidden' }, { status: 403 }),
      ),
    );
  });

/** Drafts, issues and opens the month's invoice of the seeded Contract. */
const issueInvoice = async (page: Page) => {
  await seedContract(page);
  await page.getByRole('button', { name: 'Lập hóa đơn tháng' }).first().click();
  const drafts = page.getByRole('dialog');
  await expect(
    drafts.getByRole('checkbox', { name: /HD-TRO01-0001/ }),
  ).toBeChecked();
  await drafts.getByRole('button', { name: 'Lập nháp' }).click();
  await expect(drafts.getByText('Đã lập nháp')).toBeVisible();
  await drafts.getByRole('button', { name: 'Đóng', exact: true }).click();

  const table = page.getByRole('table', { name: 'Danh sách hóa đơn' });
  await table.getByRole('link').first().click();
  await page
    .getByRole('button', { name: /^Phát hành/ })
    .first()
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Phát hành hóa đơn' })
    .click();
  await expect(
    page.getByRole('heading', { level: 1, name: /^INV-/ }),
  ).toBeAttached();
};

test(
  'owner drafts, issues and collects a month invoice, and the debt clears',
  { tag: ['@smoke'] },
  async ({ page }) => {
    await signIn(page, 'owner');
    await issueInvoice(page);

    await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
    await page.getByRole('tab', { name: 'Công nợ', exact: true }).click();
    const debt = page.getByRole('table', { name: 'Danh sách công nợ' });
    await expect(debt.getByRole('link', { name: /^INV-/ })).toBeVisible();

    await debt.getByRole('button', { name: /Ghi nhận thanh toán/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel(/^Số tiền phân bổ cho INV-/)).toHaveValue(
      '3 000 000',
    );
    await dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }).click();
    await expect(dialog).toBeHidden();
    await expect(debt.getByRole('link', { name: /^INV-/ })).toHaveCount(0);

    await page.getByRole('tab', { name: 'Thanh toán', exact: true }).click();
    await expect(
      page.getByRole('table').getByRole('link', { name: /^PAY-TRO01-/ }),
    ).toBeVisible();
  },
);

test('a payment the server forbids is not recorded and says why', async ({
  page,
}) => {
  await signIn(page, 'owner');
  await issueInvoice(page);
  await forbidPayments(page);

  await page
    .getByRole('button', { name: /^Ghi nhận thanh toán/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Ghi nhận thanh toán' }).click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Chưa ghi nhận được thanh toán',
  );
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('link', { name: /^PAY-TRO01-/ })).toHaveCount(0);
});
