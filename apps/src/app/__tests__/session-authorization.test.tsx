import { MemoryRouter } from 'react-router';

import { AppNavigation } from '@/app/app-navigation';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { can, hasPropertyScope } from '@/lib/session/session-contract';
import { SessionProvider } from '@/lib/session/session-provider';
import { render, screen, waitFor } from '@/testing/test-utils';

test('capability and property-scope helpers do not depend on role names', () => {
  expect(can(fixtureActors.Cashier, 'invoice.view')).toBe(true);
  expect(can(fixtureActors.Cashier, 'user.view')).toBe(false);
  expect(hasPropertyScope(fixtureActors.Manager, 'property-a')).toBe(true);
  expect(hasPropertyScope(fixtureActors.Manager, 'property-b')).toBe(false);
});

test.each([
  ['Owner', ['Người dùng, quyền và nhật ký'], []],
  ['Manager', ['Khu trọ và phòng'], ['Người dùng, quyền và nhật ký']],
  [
    'Cashier',
    ['Hóa đơn, thanh toán và công nợ'],
    ['Khu trọ và phòng', 'Người dùng, quyền và nhật ký'],
  ],
] as const)(
  '%s fixture sees only its permitted navigation',
  async (role, visible, hidden) => {
    render(
      <MemoryRouter>
        <SessionProvider port={createFixtureSessionPort(fixtureActors[role])}>
          <AppNavigation surface="sidebar" />
        </SessionProvider>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getAllByText(visible[0]).length).toBeGreaterThan(0),
    );
    hidden.forEach((label) =>
      expect(screen.queryByText(label)).not.toBeInTheDocument(),
    );
  },
);
