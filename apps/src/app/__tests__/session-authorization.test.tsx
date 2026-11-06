import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

import { SidebarNav } from '@/app/shell/sidebar-nav';
import { ProtectedRoute } from '@/lib/auth';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { can, canAny, type SessionPort } from '@/lib/session/session-contract';
import { SessionProvider, useSession } from '@/lib/session/session-provider';
import { tokenStore } from '@/lib/session/token-store';
import {
  view as render,
  screen,
  userEvent,
  waitFor,
} from '@/testing/test-utils';

const LocationDisplay = () => {
  const location = useLocation();

  return (
    <output data-testid="location">{`${location.pathname}${location.search}`}</output>
  );
};

const SessionDisplay = () => {
  const { actor, status, refresh } = useSession();

  return (
    <>
      <output>{status}</output>
      <span>{actor?.displayName}</span>
      <button onClick={() => void refresh().catch(() => undefined)}>
        Refresh session
      </button>
    </>
  );
};

test('session restoration uses standalone recovery without rendering protected content', () => {
  const port = createFixtureSessionPort(fixtureActors.Owner);
  port.restore = vi.fn(() => new Promise<null>(() => undefined));
  render(
    <MemoryRouter>
      <SessionProvider port={port}>
        <ProtectedRoute>
          <p>Protected module</p>
        </ProtectedRoute>
      </SessionProvider>
    </MemoryRouter>,
  );
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  expect(document.title).toBe('Đang xác thực phiên đăng nhập… | BHMS');
  expect(screen.queryByText('Protected module')).not.toBeInTheDocument();
});

test('a failed refresh removes the previous authenticated actor from session state', async () => {
  const user = userEvent.setup();
  const port = createFixtureSessionPort(fixtureActors.Owner);
  port.refresh = vi
    .fn()
    .mockRejectedValue(new Error('Invalid current user response.'));
  render(
    <SessionProvider port={port}>
      <SessionDisplay />
    </SessionProvider>,
  );
  expect(await screen.findByText('authenticated')).toBeInTheDocument();
  expect(screen.getByText(fixtureActors.Owner.displayName)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Refresh session' }));
  expect(await screen.findByText('anonymous')).toBeInTheDocument();
  expect(
    screen.queryByText(fixtureActors.Owner.displayName),
  ).not.toBeInTheDocument();
});

describe('startup failure with stored credentials', () => {
  const renderProtected = (port: SessionPort) =>
    render(
      <MemoryRouter initialEntries={['/app/properties']}>
        <SessionProvider port={port}>
          <Routes>
            <Route
              path="/app/properties"
              element={
                <ProtectedRoute>
                  <p>Protected module</p>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<LocationDisplay />} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>,
    );

  beforeEach(() =>
    tokenStore.write({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
    }),
  );
  afterEach(() => tokenStore.clear());

  test('retry restores the session without losing the requested page', async () => {
    const user = userEvent.setup();
    const port = createFixtureSessionPort(fixtureActors.Owner);
    port.restore = vi
      .fn()
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValue(fixtureActors.Owner);
    renderProtected(port);

    await user.click(await screen.findByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Protected module')).toBeInTheDocument();
  });

  test('the user can abandon the stored session and sign in again', async () => {
    const user = userEvent.setup();
    const port = createFixtureSessionPort(fixtureActors.Owner);
    port.restore = vi.fn().mockRejectedValue({ status: 503 });
    renderProtected(port);

    await user.click(await screen.findByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/login');
    expect(tokenStore.read()).toBeNull();
  });
});

test('capability helpers evaluate global grants only', () => {
  expect(can(fixtureActors.CashierAccountant, 'invoice.read')).toBe(false);
  expect(can(fixtureActors.CashierAccountant, 'access.users.manage')).toBe(
    false,
  );
  expect(
    canAny(fixtureActors.Owner, ['access.users.manage', 'property.read']),
  ).toBe(true);
  expect(
    can(
      { ...fixtureActors.Manager, hasGlobalPropertyAccess: true },
      'property.read',
    ),
  ).toBe(false);
  expect(
    can({ ...fixtureActors.Owner, isActive: false }, 'property.read'),
  ).toBe(false);
});

test.each([
  ['Owner', ['Người dùng', 'Phân quyền', 'Nhật ký'], []],
  ['Manager', ['Khu trọ và phòng'], ['Người dùng', 'Phân quyền', 'Nhật ký']],
  [
    'CashierAccountant',
    ['Hóa đơn, thanh toán và công nợ'],
    ['Người dùng', 'Phân quyền', 'Nhật ký'],
  ],
] as const)(
  '%s fixture sees only its permitted navigation',
  async (role, visible, hidden) => {
    render(
      <MemoryRouter>
        <SessionProvider port={createFixtureSessionPort(fixtureActors[role])}>
          <SidebarNav />
        </SessionProvider>
      </MemoryRouter>,
    );

    await waitFor(() =>
      visible.forEach((label) =>
        expect(screen.getAllByText(label).length).toBeGreaterThan(0),
      ),
    );
    hidden.forEach((label) =>
      expect(screen.queryByText(label)).not.toBeInTheDocument(),
    );
  },
);

test('redirects anonymous users to login and preserves the requested app route', async () => {
  const anonymousPort = {
    restore: vi.fn().mockResolvedValue(null),
    signIn: vi.fn(),
    refresh: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
    getCurrentActor: vi.fn().mockResolvedValue(null),
  };

  render(
    <MemoryRouter initialEntries={['/app/properties']}>
      <Routes>
        <Route
          path="/app/properties"
          element={
            <SessionProvider port={anonymousPort}>
              <ProtectedRoute>
                <div>Protected module</div>
              </ProtectedRoute>
            </SessionProvider>
          }
        />
        <Route path="/login" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>,
  );

  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/login?redirectTo=%2Fapp%2Fproperties',
    ),
  );
  expect(screen.queryByText('Protected module')).not.toBeInTheDocument();
});
