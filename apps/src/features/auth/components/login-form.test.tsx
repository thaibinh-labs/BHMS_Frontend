import {
  MemoryRouter,
  Navigate,
  useLocation,
  useSearchParams,
} from 'react-router';

import { Notifications } from '@/components/ui/notifications';
import { fixtureActors } from '@/lib/session/fixture-actors';
import type { SessionPort } from '@/lib/session/session-contract';
import { SessionProvider, useSession } from '@/lib/session/session-provider';
import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { LoginForm, getSafeRedirectTo } from './login-form';

const LocationDisplay = () => {
  const location = useLocation();

  return <output data-testid="location">{location.pathname}</output>;
};

// Mirrors the login route, which owns the post-sign-in redirect.
const RedirectWhenSignedIn = () => {
  const { actor } = useSession();
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();

  return actor && pathname === '/login' ? (
    <Navigate replace to={getSafeRedirectTo(searchParams.get('redirectTo'))} />
  ) : null;
};

const createPort = (overrides: Partial<SessionPort> = {}): SessionPort => ({
  restore: vi.fn().mockResolvedValue(null),
  signIn: vi.fn().mockResolvedValue(fixtureActors.Owner),
  signOut: vi.fn().mockResolvedValue(undefined),
  getCurrentActor: vi.fn().mockResolvedValue(null),
  ...overrides,
});

const renderLogin = (port: SessionPort, entry = '/login') =>
  view(
    <MemoryRouter initialEntries={[entry]}>
      <SessionProvider port={port}>
        <Notifications />
        <LoginForm />
        <RedirectWhenSignedIn />
        <LocationDisplay />
      </SessionProvider>
    </MemoryRouter>,
  );

test('rejects empty credentials before calling the session port', async () => {
  const port = createPort();
  const user = userEvent.setup();
  renderLogin(port);

  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

  expect(await screen.findByText('Nhập đúng định dạng.')).toBeInTheDocument();
  expect(screen.getByText('Thông tin này là bắt buộc.')).toBeInTheDocument();
  expect(port.signIn).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Email')).toHaveFocus();
});

test('signs in through the session port and uses a safe internal redirect', async () => {
  const port = createPort();
  const user = userEvent.setup();
  renderLogin(port, '/login?redirectTo=%2Fapp%2Fproperties');

  await user.type(screen.getByLabelText('Email'), 'owner@local');
  await user.type(screen.getByLabelText('Mật khẩu'), 'demo');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

  await waitFor(() =>
    expect(port.signIn).toHaveBeenCalledWith(
      { email: 'owner@local', password: 'demo' },
      expect.any(Function),
    ),
  );
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/app/properties'),
  );
});

test.each([
  [
    'rejected credentials',
    { kind: 'authentication-required', status: 401, fieldErrors: {} },
    'Đăng nhập không thành công. Hãy kiểm tra lại thông tin và thử lại.',
  ],
  [
    'a rate limit',
    {
      kind: 'rate-limited',
      status: 429,
      fieldErrors: {},
      retryAfterSeconds: 30,
    },
    'Hãy chờ 30 giây trước khi thử lại.',
  ],
  [
    'a server outage',
    { kind: 'unexpected', status: 503, fieldErrors: {} },
    'Hiện không thể đăng nhập. Hãy thử lại sau ít phút.',
  ],
  [
    'an unknown failure',
    new Error('do not expose this'),
    'Hiện không thể đăng nhập. Hãy thử lại sau ít phút.',
  ],
])(
  'keeps typed credentials and explains %s',
  async (_name, failure, message) => {
    const port = createPort({
      signIn: vi.fn().mockRejectedValue(failure),
    });
    const user = userEvent.setup();
    renderLogin(port);

    await user.type(screen.getByLabelText('Email'), 'owner@local');
    await user.type(screen.getByLabelText('Mật khẩu'), 'incorrect');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText(/do not expose/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('owner@local');
    expect(screen.getByLabelText('Mật khẩu')).toHaveValue('incorrect');
  },
);

test('prevents duplicate submit while a sign-in request is pending', async () => {
  let resolveSignIn:
    | ((value: (typeof fixtureActors)['Owner']) => void)
    | undefined;
  const port = createPort({
    signIn: vi.fn(
      () =>
        new Promise<(typeof fixtureActors)['Owner']>((resolve) => {
          resolveSignIn = resolve;
        }),
    ),
  });
  const user = userEvent.setup();
  renderLogin(port);

  await user.type(screen.getByLabelText('Email'), 'owner@local');
  await user.type(screen.getByLabelText('Mật khẩu'), 'demo');
  await user.click(screen.getByRole('button', { name: /Đăng nhập/ }));

  expect(screen.getByRole('button', { name: /Đăng nhập/ })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: /Đăng nhập/ }));
  expect(port.signIn).toHaveBeenCalledTimes(1);

  resolveSignIn?.(fixtureActors.Owner);
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/app'),
  );
});

test.each([
  ['/app', '/app'],
  ['/app/properties?tab=create', '/app/properties?tab=create'],
  ['https://example.com', '/app'],
  ['//example.com', '/app'],
  ['/login', '/app'],
  [null, '/app'],
])('allows only internal application redirects', (candidate, expected) => {
  expect(getSafeRedirectTo(candidate)).toBe(expected);
});

test('keeps sign-in disabled until the Retry-After window passes', async () => {
  const port = createPort({
    signIn: vi.fn().mockRejectedValue({
      kind: 'rate-limited',
      status: 429,
      fieldErrors: {},
      retryAfterSeconds: 1,
    }),
  });
  const user = userEvent.setup();
  renderLogin(port);

  await user.type(screen.getByLabelText('Email'), 'owner@local');
  await user.type(screen.getByLabelText('Mật khẩu'), 'demo');
  await user.click(screen.getByRole('button', { name: /Đăng nhập/ }));

  await waitFor(() =>
    expect(screen.getByRole('button', { name: /Đăng nhập/ })).toBeDisabled(),
  );
  await waitFor(
    () =>
      expect(screen.getByRole('button', { name: /Đăng nhập/ })).toBeEnabled(),
    { timeout: 2000 },
  );
});
