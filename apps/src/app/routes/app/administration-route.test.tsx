import { MemoryRouter } from 'react-router';

import { getAppRoute } from '@/app/route-catalog';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { render, screen } from '@/testing/test-utils';

import { AdministrationRoute } from './administration-route';

const state = vi.hoisted(() => ({
  session: {} as Record<string, unknown>,
  context: {} as Record<string, unknown>,
}));

vi.mock('@/lib/session/session-provider', async (original) => ({
  ...(await original<object>()),
  useSession: () => state.session,
}));

vi.mock('@/lib/property-context', async (original) => ({
  ...(await original<object>()),
  usePropertyContext: () => state.context,
}));

test.each(['users', 'access', 'audit', 'tenant-occupancy'] as const)(
  '%s guard branches retain one module heading and never expose child actions',
  (routeId) => {
    state.session = { status: 'loading', actor: null };
    state.context = { status: 'loading', can: () => false };
    const { rerender } = render(
      <MemoryRouter>
        <main>
          <AdministrationRoute routeId={routeId}>
            <button>Privileged child action</button>
          </AdministrationRoute>
        </main>
      </MemoryRouter>,
    );

    const update = () =>
      rerender(
        <MemoryRouter>
          <main>
            <AdministrationRoute routeId={routeId}>
              <button>Privileged child action</button>
            </AdministrationRoute>
          </main>
        </MemoryRouter>,
      );

    const identity = () => {
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        getAppRoute(routeId).label,
      );
      expect(document.title).toBe(`${getAppRoute(routeId).label} | BHMS`);
      expect(
        screen.queryByRole('button', { name: 'Privileged child action' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute(
        'href',
        '/app',
      );
    };

    identity();
    expect(screen.getByRole('status')).toBeInTheDocument();
    state.session = {
      status: 'authenticated',
      actor: { ...fixtureActors.Owner, isActive: false },
    };
    update();
    identity();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Không có quyền truy cập',
    );
    state.session = { status: 'authenticated', actor: fixtureActors.Manager };

    for (const context of [
      { status: 'error', error: { kind: 'unexpected', fieldErrors: {} } },
      { status: 'empty' },
      { status: 'loading' },
      { status: 'ready' },
    ]) {
      state.context = { ...context, can: () => false };
      update();
      identity();
      if (routeId === 'users' || context.status === 'ready')
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Không có quyền truy cập',
        );
      else if (context.status === 'loading')
        expect(screen.getByRole('status')).toBeInTheDocument();
      else if (context.status === 'empty')
        expect(
          screen.getByText('Chưa có khu trọ được phân quyền'),
        ).toBeInTheDocument();
      else
        expect(
          screen.getByRole('button', { name: 'Thử lại' }),
        ).toBeInTheDocument();
    }

    state.session = { status: 'authenticated', actor: fixtureActors.Owner };
    state.context = { status: 'ready', can: () => true };
    update();
    expect(
      screen.getByRole('button', { name: 'Privileged child action' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  },
);
