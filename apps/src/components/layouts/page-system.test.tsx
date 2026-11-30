import { act } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { screen, userEvent, view } from '@/testing/test-utils';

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

test('pending direct actions keep their label and expose only the button loading state', () => {
  const action: PageAction = {
    id: 'edit',
    kind: 'command',
    label: 'Chỉnh sửa',
    pending: true,
    onSelect: vi.fn(),
  };
  view(
    <MemoryRouter>
      <PageActionBar actions={[action]} />
    </MemoryRouter>,
  );

  const button = screen.getByRole('button', { name: 'Chỉnh sửa' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toHaveTextContent('Chỉnh sửa');
  expect(screen.queryByText('Đang xử lý')).not.toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  // eslint-disable-next-line testing-library/no-node-access
  expect(button.querySelector('svg.animate-spin')).not.toBeNull();
});

test('pending overflow actions use a spinner and retain explicit disabled reasons', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const action: PageAction = {
    id: 'edit',
    kind: 'command',
    label: 'Chỉnh sửa',
    pending: true,
    disabledReason: 'Khu trọ phải đang hoạt động.',
    placement: 'overflow',
    onSelect,
  };
  view(
    <MemoryRouter>
      <PageActionBar actions={[action]} />
    </MemoryRouter>,
  );

  await user.click(screen.getByRole('button', { name: 'Thêm thao tác trang' }));
  const item = await screen.findByRole('menuitem', { name: /Chỉnh sửa/ });
  expect(item).toHaveAttribute('aria-disabled', 'true');
  expect(item).toHaveAttribute('aria-busy', 'true');
  expect(item).toHaveTextContent('Khu trọ phải đang hoạt động.');
  expect(item).not.toHaveTextContent('Đang xử lý');
  // eslint-disable-next-line testing-library/no-node-access
  expect(item.querySelector('svg.animate-spin')).not.toBeNull();
  await user.click(item);
  expect(onSelect).not.toHaveBeenCalled();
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
  // Decorative SVGs intentionally have no accessible role.
  // eslint-disable-next-line testing-library/no-node-access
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
  // eslint-disable-next-line testing-library/no-node-access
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
  expect(
    screen.getByRole('group', { name: 'Thao tác biểu mẫu' }),
  ).toHaveAttribute('data-form-actions', 'sticky');
  rerender(
    <>
      <form id="edit" onSubmit={submit}>
        <input aria-label="Tên" />
      </form>
      <FormActionBar form="edit" onCancel={cancel} />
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
  const pendingSubmit = screen.getByRole('button', { name: 'Lưu thay đổi' });
  expect(pendingSubmit).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText('Đang lưu thay đổi')).not.toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  rerender(
    <>
      <form id="edit" onSubmit={submit} />
      <FormActionBar
        form="edit"
        disabledReason="Quyền truy cập không còn hợp lệ."
        onCancel={cancel}
      />
    </>,
  );
  const explainedSubmit = screen.getByRole('button', { name: 'Lưu thay đổi' });
  expect(explainedSubmit).toBeDisabled();
  expect(explainedSubmit).toHaveAccessibleDescription(
    'Quyền truy cập không còn hợp lệ.',
  );
});

test('leading breadcrumbs collapse earliest ancestors, retain navigable history and expand on resize', async () => {
  let width = 320;
  const geometry = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return {
        width: this.tagName === 'NAV' ? width : 100,
        height: 44,
        x: 0,
        y: 0,
        top: 0,
        bottom: 44,
        left: 0,
        right: 100,
        toJSON: () => ({}),
      };
    });

  try {
    view(
      <MemoryRouter>
        <PageShell
          title="Tầng một"
          breadcrumbCollapse="leading"
          breadcrumbs={[
            { label: 'BHMS', href: '/app' },
            { label: 'Khu trọ và phòng', href: '/app/properties' },
            { label: 'Khu trọ', href: '/app/properties/p' },
            { label: 'Tòa nhà', href: '/app/properties/p/buildings/b' },
            { label: 'Tầng một' },
          ]}
        />
      </MemoryRouter>,
    );
    expect(
      screen.queryByRole('link', { name: 'Trang chủ' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tòa nhà' })).toHaveAttribute(
      'href',
      '/app/properties/p/buildings/b',
    );
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Hiển thị các cấp trước' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Trang chủ' }),
    ).toHaveAttribute('href', '/app');
    expect(screen.getByRole('menuitem', { name: 'Khu trọ' })).toHaveAttribute(
      'href',
      '/app/properties/p',
    );
    expect(document.body).not.toHaveStyle({ pointerEvents: 'none' });
    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('button', { name: 'Hiển thị các cấp trước' }),
    ).toHaveFocus();
    width = 80;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(
      screen.queryByRole('link', { name: 'Tòa nhà' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('Tầng một', { selector: '[aria-current="page"]' }),
    ).toBeInTheDocument();
    width = 1000;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByRole('link', { name: 'Trang chủ' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hiển thị các cấp trước' }),
    ).not.toBeInTheDocument();
  } finally {
    geometry.mockRestore();
  }
});

test('page overflow remains nonmodal, restores focus and renders success actions', async () => {
  const user = userEvent.setup();
  const action: PageAction = {
    id: 'reactivate',
    kind: 'command',
    label: 'Kích hoạt lại khu trọ',
    shortLabel: 'Kích hoạt lại',
    tone: 'success',
    onSelect: vi.fn(),
  };
  const { rerender } = view(
    <MemoryRouter>
      <PageActionBar actions={[action]} />
    </MemoryRouter>,
  );
  expect(screen.getByRole('button', { name: action.label })).toHaveClass(
    'bg-success',
  );
  rerender(
    <MemoryRouter>
      <PageActionBar actions={[{ ...action, placement: 'overflow' }]} />
    </MemoryRouter>,
  );
  const trigger = screen.getByRole('button', { name: 'Thêm thao tác trang' });
  await user.click(trigger);
  expect(
    await screen.findByRole('menuitem', { name: action.label }),
  ).toHaveClass('text-success');
  expect(document.body).not.toHaveStyle({ pointerEvents: 'none' });
  expect(document.body).not.toHaveAttribute('data-scroll-locked');
  await user.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
});
