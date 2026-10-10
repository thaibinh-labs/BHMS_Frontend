import { MemoryRouter } from 'react-router';

import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { resolveActionLayout } from './action-layout';
import { FormActionBar } from './form-action-bar';
import { PageActionBar } from './page-action-bar';
import { backToListAction } from './page-actions';
import { PageShell } from './page-shell';
import type { PageAction } from './page-types';

const actions: PageAction[] = [
  {
    id: 'create',
    kind: 'command',
    label: 'Tạo mới',
    priority: 'primary',
    onSelect: vi.fn(),
  },
  { id: 'list', kind: 'link', label: 'Danh sách', to: '/app/users' },
  {
    id: 'blocked',
    kind: 'command',
    label: 'Thao tác chờ',
    disabledReason: 'Cần chọn khu trọ.',
    onSelect: vi.fn(),
  },
];

test('owns one semantic heading and title inside the existing main, forwarding DOM attributes', () => {
  const { rerender } = view(
    <MemoryRouter>
      <main>
        <PageShell title="Người dùng" contentWidth="narrow" data-testid="page">
          <p>Nội dung</p>
        </PageShell>
      </main>
    </MemoryRouter>,
  );
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(screen.getByRole('heading', { name: 'Người dùng' })).toHaveClass(
    'sr-only',
  );
  expect(screen.getByTestId('page')).toHaveAttribute('data-page-frame');
  expect(document.title).toBe('Người dùng | BHMS');
  rerender(
    <MemoryRouter>
      <main>
        <PageShell title="Nguyễn An" headingPresentation="compact">
          <p>Nội dung</p>
        </PageShell>
      </main>
    </MemoryRouter>,
  );
  expect(document.title).toBe('Nguyễn An | BHMS');
  expect(screen.getByRole('heading', { name: 'Nguyễn An' })).not.toHaveClass(
    'sr-only',
  );
});

test('keeps breadcrumb ancestors as keyboard-accessible links and one current page', async () => {
  const user = userEvent.setup();
  view(
    <MemoryRouter>
      <PageShell
        title="Chi tiết"
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Quản trị', href: '/app/access' },
          { label: 'Người dùng', href: '/app/users' },
          { label: 'Tên tài khoản rất dài vẫn được đọc đầy đủ' },
        ]}
      />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute(
    'href',
    '/app',
  );
  expect(screen.queryByText('BHMS')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Người dùng' })).toHaveAttribute(
    'href',
    '/app/users',
  );
  expect(
    screen.getByText('Tên tài khoản rất dài vẫn được đọc đầy đủ'),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Quản trị' })).toHaveAttribute(
    'href',
    '/app/access',
  );
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  await user.tab();
  expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('link', { name: 'Quản trị' })).toHaveFocus();
});

test('places actions by measured widths without changing declared order or requiring a primary', () => {
  expect(
    resolveActionLayout(actions, 500, [100, 120, 100], 44, 12).direct.map(
      (item) => item.id,
    ),
  ).toEqual(['create', 'list']);
  expect(
    resolveActionLayout(actions, 180, [100, 120, 100], 44, 12).direct.map(
      (item) => item.id,
    ),
  ).toEqual(['create']);
  const readOnly: PageAction[] = [
    { kind: 'link', id: 'read', label: 'Xem', to: '/read' },
  ];
  expect(resolveActionLayout(readOnly, 180, [50], 44, 12).overflow).toEqual([]);
  expect(resolveActionLayout([], 0, [], 44, 12)).toEqual({
    direct: [],
    overflow: [],
  });
  expect(
    resolveActionLayout(
      [{ ...readOnly[0], placement: 'overflow' }],
      500,
      [50],
      44,
      12,
    ).direct,
  ).toEqual([]);
  expect(() =>
    resolveActionLayout(
      [actions[0], { ...actions[1], priority: 'primary' }],
      500,
      [],
      44,
      12,
    ),
  ).toThrow('at most one primary');
  expect(() =>
    resolveActionLayout([actions[0], actions[0]], 500, [], 44, 12),
  ).toThrow('unique');
});

test('renders one interactive action copy, native links and explained disabled overflow commands', async () => {
  const user = userEvent.setup();
  view(
    <MemoryRouter>
      <PageActionBar actions={actions} />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole('button', { name: 'Tạo mới' })).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Thêm thao tác trang' }));
  expect(
    await screen.findByRole('menuitem', { name: 'Danh sách' }),
  ).toHaveAttribute('href', '/app/users');
  const blocked = screen.getByRole('menuitem', { name: /Thao tác chờ/ });
  expect(blocked).toHaveAttribute('aria-disabled', 'true');
  await user.click(blocked);
  expect(
    actions[2].kind === 'command' && actions[2].onSelect,
  ).not.toHaveBeenCalled();
  expect(blocked).toHaveTextContent('Cần chọn khu trọ.');
});

test('empty and unauthorized action groups produce no action controls', () => {
  view(
    <MemoryRouter>
      <PageActionBar
        actions={actions.map((action) => ({ ...action, visible: false }))}
      />
    </MemoryRouter>,
  );
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('common action presets keep short direct text, descriptive overflow links and decorative icons', async () => {
  const user = userEvent.setup();
  const { rerender } = view(
    <MemoryRouter>
      <PageActionBar actions={[backToListAction('/app/users?scope=all')]} />
    </MemoryRouter>,
  );
  const direct = screen.getByRole('link', { name: 'Quay lại danh sách' });
  expect(direct).toHaveTextContent('Quay lại');
  expect(direct.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  rerender(
    <MemoryRouter>
      <PageActionBar
        actions={[
          {
            ...backToListAction('/app/users?scope=all'),
            placement: 'overflow',
          },
        ]}
      />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: 'Thêm thao tác trang' }));
  const back = await screen.findByRole('menuitem', {
    name: 'Quay lại danh sách',
  });
  expect(back).toHaveAttribute('href', '/app/users?scope=all');
  expect(back.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('external form association keeps native submission and blocks unchanged/pending commands', async () => {
  const user = userEvent.setup();
  const submit = vi.fn((event) => event.preventDefault());
  const cancel = vi.fn();
  const { rerender } = view(
    <>
      <form id="edit" onSubmit={submit}>
        <input aria-label="Tên" />
      </form>
      <FormActionBar form="edit" unchanged onCancel={cancel} />
    </>,
  );
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toHaveAccessibleDescription('Không có thay đổi');
  rerender(
    <>
      <form id="edit" onSubmit={submit}>
        <input aria-label="Tên" />
      </form>
      <FormActionBar form="edit" placement="sticky" onCancel={cancel} />
    </>,
  );
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  expect(submit).toHaveBeenCalledTimes(1);
  rerender(
    <>
      <form id="edit" onSubmit={submit} />
      <FormActionBar form="edit" pending onCancel={cancel} />
    </>,
  );
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Đang lưu thay đổi'),
  );
});
