import { within } from '@testing-library/react';

import type { AuditLocation } from '@/config/audit-navigation';
import { auditFixtureOptions } from '@/testing/mocks/audit-fixtures';
import { screen, userEvent, view } from '@/testing/test-utils';

import * as auditFilterModel from '../lib/audit-filters';

import { AuditFilters } from './audit-filters';

const P = '10000000-0000-4000-8000-000000000001';

const initial: AuditLocation = {
  propertyId: null,
  range: 'recent',
  filters: {},
};

const setup = (
  location = initial,
  serverErrors: Record<string, string[]> = {},
) => {
  const apply = vi.fn();
  const reset = vi.fn(() => initial);
  view(
    <AuditFilters
      location={location}
      apply={apply}
      reset={reset}
      metadata={auditFixtureOptions}
      metadataError={false}
      metadataLoading={false}
      retryMetadata={vi.fn()}
      busy={false}
      serverErrors={serverErrors}
      actorNames={{}}
      rememberActor={vi.fn()}
      deny={vi.fn()}
    />,
  );

  return { user: userEvent.setup(), apply, reset };
};

test('searchable choices remain drafts, and Clear resets an unchanged URL draft', async () => {
  const { user, apply, reset } = setup();
  await user.click(screen.getByRole('combobox', { name: 'Hành động' }));
  await user.type(
    screen.getByRole('combobox', { name: 'Tìm hành động' }),
    'Property',
  );
  await user.click(screen.getByRole('option', { name: 'Cập nhật khu trọ' }));
  expect(apply).not.toHaveBeenCalled();
  expect(screen.getByText('Có thay đổi chưa áp dụng')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
  expect(reset).toHaveBeenCalledOnce();
  expect(screen.getByRole('combobox', { name: 'Hành động' })).toHaveTextContent(
    'Tất cả',
  );
  expect(
    screen.queryByText('Có thay đổi chưa áp dụng'),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeDisabled();
});

test('applied optional criteria enable Clear but keep Apply disabled', () => {
  setup({ ...initial, filters: { outcome: 'Succeeded' } });
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeEnabled();
});

test('Clear stays enabled when draft criteria are empty but committed criteria remain', async () => {
  const { user } = setup({ ...initial, filters: { outcome: 'Succeeded' } });
  await user.click(screen.getByRole('combobox', { name: 'Kết quả' }));
  await user.click(screen.getByRole('option', { name: 'Tất cả kết quả' }));
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeEnabled();
});

test('contextual targets alone do not enable Clear', () => {
  setup({
    ...initial,
    range: 'history',
    filters: { resourceType: 'Property', resourceId: P },
  });
  expect(screen.getByRole('button', { name: 'Áp dụng bộ lọc' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeDisabled();
});

test('technical IDs stay hidden until explicitly opened and submit unchanged', async () => {
  const { user, apply } = setup({
    propertyId: null,
    range: 'history',
    filters: { resourceType: 'Property', resourceId: P, actorId: P },
  });
  expect(
    screen.getByRole('button', { name: 'Tác nhân Tác nhân đã chọn' }),
  ).toBeInTheDocument();
  expect(screen.queryByDisplayValue(P)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Bộ lọc nâng cao/ }));
  expect(screen.getByText('ID: 10000000…00000001')).toBeInTheDocument();
  expect(screen.queryByDisplayValue(P)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  expect(screen.getByLabelText('ID tài nguyên')).toHaveValue(P);
  expect(screen.getByLabelText('ID tác nhân chính xác')).toHaveValue(P);
  await user.click(screen.getByRole('combobox', { name: 'Loại tác nhân' }));
  await user.click(screen.getByRole('option', { name: 'Người dùng' }));
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  expect(apply).toHaveBeenCalledWith(
    expect.objectContaining({
      range: 'history',
      filters: expect.objectContaining({
        resourceType: 'Property',
        resourceId: P,
        actorId: P,
      }),
    }),
  );
});

test('validation reveals advanced controls and focuses the required resource type', async () => {
  const { user, apply } = setup();
  await user.click(screen.getByRole('button', { name: /Bộ lọc nâng cao/ }));
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  await user.type(screen.getByLabelText('ID tài nguyên'), P);
  await user.click(screen.getByRole('button', { name: /Bộ lọc nâng cao/ }));
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  expect(
    screen.getByRole('button', { name: /Bộ lọc nâng cao/ }),
  ).toHaveAttribute('aria-expanded', 'true');
  expect(
    screen.getByRole('combobox', { name: 'Loại tài nguyên' }),
  ).toHaveFocus();
  expect(apply).not.toHaveBeenCalled();
});

test('nested disclosures support keyboard toggling and retain draft values', async () => {
  const { user, apply } = setup();
  const advanced = screen.getByRole('button', { name: 'Bộ lọc nâng cao' });
  expect(advanced).toHaveAttribute('aria-expanded', 'false');
  expect(
    screen.queryByRole('region', { name: /Bộ lọc nâng cao/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Nhập ID chính xác' }),
  ).not.toBeInTheDocument();

  await user.click(advanced);
  const advancedRegion = screen.getByRole('region', {
    name: /Bộ lọc nâng cao/,
  });
  expect(advanced).toHaveAttribute('aria-controls', advancedRegion.id);
  expect(
    within(advancedRegion).getByRole('combobox', { name: 'Loại tài nguyên' }),
  ).toBeVisible();
  const technical = within(advancedRegion).getByRole('button', {
    name: 'Nhập ID chính xác',
  });
  expect(technical).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByLabelText('ID tài nguyên')).not.toBeInTheDocument();

  await user.click(technical);
  const technicalRegion = within(advancedRegion).getByRole('region', {
    name: 'Nhập ID chính xác',
  });
  expect(technical).toHaveAttribute('aria-controls', technicalRegion.id);
  await user.type(within(technicalRegion).getByLabelText('ID tài nguyên'), P);
  await user.click(technical);
  expect(screen.queryByLabelText('ID tài nguyên')).not.toBeInTheDocument();
  await user.keyboard('{Enter}');
  expect(screen.getByLabelText('ID tài nguyên')).toHaveValue(P);

  await user.click(advanced);
  expect(
    screen.queryByRole('region', { name: 'Nhập ID chính xác' }),
  ).not.toBeInTheDocument();
  await user.keyboard(' ');
  expect(technical).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByLabelText('ID tài nguyên')).toHaveValue(P);
  expect(apply).not.toHaveBeenCalled();
});

test('does not count the implied User kind twice or the default batch size', async () => {
  setup({
    propertyId: null,
    range: 'recent',
    filters: { actorKind: 'User', actorId: P },
  });
  const toggle = screen.getByRole('button', { name: 'Bộ lọc nâng cao' });
  expect(within(toggle).queryByText('1')).not.toBeInTheDocument();
});

test('main actions have visible text and stable order', () => {
  setup();
  const apply = screen.getByRole('button', { name: 'Áp dụng bộ lọc' });
  const clear = screen.getByRole('button', { name: 'Xóa bộ lọc' });
  const buttons = screen.getAllByRole('button');
  expect(buttons.indexOf(apply)).toBeLessThan(buttons.indexOf(clear));
  expect(apply).toBeDisabled();
  expect(clear).toBeDisabled();
});

test('Clear discards server validation errors even when reset keeps the same location', async () => {
  const { user } = setup(initial, {
    resourceId: ['ID tài nguyên không hợp lệ.'],
  });
  expect(await screen.findByLabelText('ID tài nguyên')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Nhập ID chính xác' }),
  ).toHaveAttribute('aria-expanded', 'true');
  await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
  expect(
    screen.queryByText('ID tài nguyên không hợp lệ.'),
  ).not.toBeInTheDocument();
  expect(screen.queryByLabelText('ID tài nguyên')).not.toBeInTheDocument();
});

test('UUID workflow references are neutral labels outside technical entry', async () => {
  const { user } = setup({
    propertyId: null,
    range: 'history',
    filters: { workflowReference: P },
  });
  await user.click(screen.getByRole('button', { name: /Bộ lọc nâng cao/ }));
  expect(screen.getByText('Luồng đã chọn')).toBeVisible();
  expect(screen.queryByDisplayValue(P)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  expect(screen.getByLabelText('Mã luồng')).toHaveValue(P);
});

test('invalid UUID remains field-associated and focused without applying filters', async () => {
  const { user, apply } = setup({
    ...initial,
    filters: { resourceType: 'Room' },
  });
  await user.click(screen.getByRole('button', { name: /Bộ lọc nâng cao/ }));
  await user.click(screen.getByRole('button', { name: 'Nhập ID chính xác' }));
  await user.type(screen.getByLabelText('ID tài nguyên'), 'invalid');
  await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
  expect(screen.getByLabelText('ID tài nguyên')).toHaveAccessibleDescription(
    'Nhập ID UUID hợp lệ.',
  );
  expect(screen.getByLabelText('ID tài nguyên')).toHaveFocus();
  expect(apply).not.toHaveBeenCalled();
});

test('unexpected filter parsing failure keeps the safe form-level fallback', async () => {
  const { user, apply } = setup();
  await user.click(screen.getByRole('combobox', { name: 'Kết quả' }));
  await user.click(screen.getByRole('option', { name: 'Thành công' }));
  const parsing = vi
    .spyOn(auditFilterModel, 'auditDraftLocation')
    .mockImplementationOnce(() => {
      throw new Error('private diagnostic');
    });

  try {
    await user.click(screen.getByRole('button', { name: 'Áp dụng bộ lọc' }));
    expect(screen.getByText('Kiểm tra lại bộ lọc.')).toBeVisible();
    expect(screen.queryByText('private diagnostic')).not.toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();
  } finally {
    parsing.mockRestore();
  }
});
