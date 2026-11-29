import { expect, test, type Page } from '@playwright/test';

const required = [
  'BHMS_E2E_DATASET',
  'BHMS_E2E_OWNER_EMAIL',
  'BHMS_E2E_OWNER_PASSWORD',
  'BHMS_E2E_PROPERTY_ID',
  'BHMS_E2E_BUILDING_ID',
  'BHMS_E2E_FLOOR_ID',
];

const missing = required.filter((name) => !process.env[name]);

const ready =
  missing.length === 0 && process.env.BHMS_E2E_DATASET === 'preprovisioned';

const propertyId = process.env.BHMS_E2E_PROPERTY_ID ?? '';
const buildingId = process.env.BHMS_E2E_BUILDING_ID ?? '';
const floorId = process.env.BHMS_E2E_FLOOR_ID ?? '';
const workspace = `/app/properties/${propertyId}?propertyId=${propertyId}&tab=structure&structureBuildingId=${buildingId}&structureFloorId=${floorId}`;

const signIn = async (page: Page) => {
  await page.goto(workspace);
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_EMAIL!);
  await page
    .getByLabel('Mật khẩu', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Danh sách tòa nhà', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Dữ liệu mô phỏng', { exact: true })).toHaveCount(
    0,
  );
};

test('Room live prerequisites and runtime contract are explicit', async ({
  request,
}) => {
  expect(
    missing,
    'Missing environment variable names; live Room acceptance is blocked.',
  ).toEqual([]);
  expect(process.env.BHMS_E2E_DATASET).toBe('preprovisioned');
  const response = await request.get(
    `${process.env.BHMS_E2E_API_URL ?? 'https://localhost:7296'}/openapi/v1.json`,
  );
  expect(
    response.ok(),
    'A trusted, reachable runtime OpenAPI is required.',
  ).toBe(true);
  const spec = await response.json();
  expect(
    spec.paths['/api/v1/properties/{propertyId}/rooms'].get.parameters.some(
      (parameter: { name: string }) => parameter.name === 'independentOnly',
    ),
  ).toBe(true);
});

// Cleanup touches only the Room this run created, and only while it is still available.
const deactivateCreatedRoom = async (
  page: Page,
  propertyId: string,
  created: { id: string } | undefined,
  code: string,
) => {
  if (!created) return;
  await page.evaluate(
    async ({ propertyId, id, code }) => {
      const source = '/src/features/properties/api/room-queries.ts';
      const { roomsApi } = await import(source);
      const room = await roomsApi.detail(propertyId, id);
      if (room.code !== code)
        throw new Error('Unexpected live test Room identity.');
      if (room.status === 'available')
        await roomsApi.setStatus(propertyId, id, false, {
          version: room.version,
          reason: 'Isolated Room UI acceptance cleanup',
        });
    },
    { propertyId, id: created.id, code },
  );
};

test.describe('Authenticated isolated Room location acceptance', () => {
  test.skip(
    !ready,
    'Use the configured isolated dataset and environment-supplied credentials.',
  );

  test('server independent filtering, pagination, paired validation and explorer reads', async ({
    page,
  }) => {
    await signIn(page);
    const result = await page.evaluate(
      async ({ propertyId, buildingId, floorId }) => {
        const roomSource = '/src/features/properties/api/room-queries.ts';
        const apiSource = '/src/lib/api-client.ts';
        const { roomsApi } = await import(roomSource);
        const { api } = await import(apiSource);
        const all = await roomsApi.list(propertyId, { pageSize: 1 });
        const first = await roomsApi.list(propertyId, {
          independentOnly: true,
          page: 1,
          pageSize: 1,
        });
        const second = await roomsApi.list(propertyId, {
          independentOnly: true,
          page: 2,
          pageSize: 1,
        });
        const floor = await roomsApi.list(propertyId, {
          buildingId,
          floorId,
          pageSize: 1,
        });
        const explicitFalse = await roomsApi.list(propertyId, {
          independentOnly: false,
          pageSize: 1,
        });
        const collection = `/api/v1/properties/${propertyId}/rooms`;
        const failures = [];

        for (const location of [
          { buildingId, floorId: null },
          { buildingId: null, floorId },
        ]) {
          try {
            await api.post(collection, {
              code: 'LIVE-INVALID-PAIR',
              typeLabel: 'Live validation',
              currentRentalAmount: '1',
              capacity: 1,
              status: 'available',
              ...location,
            });
            failures.push({ status: 200 });
          } catch (error) {
            const fault = error as { status: number; fieldErrors: object };
            failures.push({
              status: fault.status,
              fields: Object.keys(fault.fieldErrors ?? {}),
            });
          }
        }

        let conflict;

        try {
          await api.get(collection, {
            params: { independentOnly: true, buildingId },
          });
          conflict = { status: 200 };
        } catch (error) {
          const fault = error as { status: number; fieldErrors: object };
          conflict = {
            status: fault.status,
            fields: Object.keys(fault.fieldErrors ?? {}),
          };
        }

        return {
          total: all.totalCount,
          independentCount: first.totalCount,
          first: first.items.map(
            (room: {
              id: string;
              buildingId: string | null;
              floorId: string | null;
            }) => ({
              id: room.id,
              buildingId: room.buildingId,
              floorId: room.floorId,
            }),
          ),
          second: second.items.map((room: { id: string }) => room.id),
          floor: floor.items.map(
            (room: { buildingId: string; floorId: string }) => ({
              buildingId: room.buildingId,
              floorId: room.floorId,
            }),
          ),
          falseTotal: explicitFalse.totalCount,
          failures,
          conflict,
        };
      },
      { propertyId, buildingId, floorId },
    );
    expect(
      result.independentCount,
      'Pre-provision at least two independent Rooms and one located Room.',
    ).toBeGreaterThanOrEqual(2);
    expect(result.total).toBeGreaterThan(result.independentCount);
    expect(result.falseTotal).toBe(result.total);
    expect(result.first).toHaveLength(1);
    expect(result.first[0]).toMatchObject({ buildingId: null, floorId: null });
    expect(result.second).toHaveLength(1);
    expect(result.second[0]).not.toBe(result.first[0].id);
    expect(result.floor).toEqual([{ buildingId, floorId }]);

    for (const failure of result.failures) {
      expect(failure.status).toBe(400);
      expect(failure.fields).toContain('FloorId');
    }

    expect(result.conflict.status).toBe(400);
    expect(result.conflict.fields).toContain('IndependentOnly');
  });

  test('independent creation, versioned editing and lifecycle use the real backend', async ({
    page,
  }) => {
    await signIn(page);
    const code = `LIVE-${Date.now().toString(36).toUpperCase()}`;
    let created: { id: string; version: number } | undefined;

    try {
      await page
        .getByRole('button', { name: 'Thêm phòng độc lập', exact: true })
        .click();
      const dialog = page.getByRole('dialog', {
        name: 'Tạo phòng',
        exact: true,
      });
      await expect(
        dialog.getByRole('radio', { name: /Phòng độc lập/ }),
      ).toBeChecked();
      await dialog.getByLabel('Mã phòng', { exact: true }).fill(code);
      await dialog
        .getByLabel('Loại phòng', { exact: true })
        .fill('Live acceptance');
      await dialog
        .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
        .fill('1');
      await dialog.getByLabel('Sức chứa', { exact: true }).fill('1');
      const response = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          new URL(response.url()).pathname ===
            `/api/v1/properties/${propertyId}/rooms`,
      );
      await dialog
        .getByRole('button', { name: 'Tạo phòng', exact: true })
        .click();
      const saved = await response;
      expect(saved.status()).toBe(201);
      created = await saved.json();
      await expect(dialog).toBeHidden();
      await expect(
        page.getByRole('link', {
          name: `Chi tiết phòng vừa tạo ${code}`,
          exact: true,
        }),
      ).toHaveCount(0);
      await page.goto(
        `/app/properties/${propertyId}/rooms/${created!.id}?propertyId=${propertyId}`,
      );
      await page
        .getByRole('button', { name: 'Chỉnh sửa phòng', exact: true })
        .click();
      const editor = page.getByRole('dialog', {
        name: 'Chỉnh sửa phòng',
        exact: true,
      });
      await editor
        .getByLabel('Loại phòng', { exact: true })
        .fill('Live accepted edit');
      await editor
        .getByRole('button', { name: 'Lưu thay đổi', exact: true })
        .click();
      await expect(editor).toBeHidden();
      const stale = await page.evaluate(
        async ({ propertyId, id, version }) => {
          const source = '/src/features/properties/api/room-queries.ts';
          const { roomsApi } = await import(source);
          const room = await roomsApi.detail(propertyId, id);

          try {
            await roomsApi.update(propertyId, id, {
              typeLabel: room.typeLabel,
              area: room.area,
              currentRentalAmount: room.currentRentalAmount,
              capacity: room.capacity,
              buildingId: null,
              floorId: null,
              version,
            });

            return { status: 200 };
          } catch (error) {
            const fault = error as { status: number; code: string };

            return { status: fault.status, code: fault.code };
          }
        },
        { propertyId, id: created!.id, version: Number(created!.version) },
      );
      expect(stale).toMatchObject({
        status: 409,
        code: 'concurrency_conflict',
      });
    } finally {
      await deactivateCreatedRoom(page, propertyId, created, code);
    }
  });
});
