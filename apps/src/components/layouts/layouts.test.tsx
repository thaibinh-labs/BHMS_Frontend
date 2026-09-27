import { MemoryRouter, useLocation } from 'react-router';

import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';
import { ThemeProvider } from '@/lib/theme/theme-provider';
import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { AppShell } from './app-shell';
import { MobileNav } from './mobile-nav';
import { PageHeader } from './page-header';

const LocationDisplay = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
};

test('keeps the property scope selector visibly disabled until its contract exists', async () => {
  view(
    <MemoryRouter>
      <ThemeProvider>
        <SessionProvider port={createFixtureSessionPort(fixtureActors.Manager)}>
          <AppShell>
            <div>Module content</div>
          </AppShell>
        </SessionProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );

  expect(
    screen.getByRole('combobox', { name: 'Phạm vi khu trọ' }),
  ).toBeDisabled();
  await screen.findByText('Quản lý khu trọ');
  expect(screen.getByText('QL')).toBeInTheDocument();
  expect(screen.getByText('Module content')).toBeInTheDocument();
});

test('opens mobile navigation and closes it after navigation', async () => {
  const user = userEvent.setup();

  view(
    <MemoryRouter initialEntries={['/app']}>
      <SessionProvider port={createFixtureSessionPort(fixtureActors.Manager)}>
        <MobileNav />
        <LocationDisplay />
      </SessionProvider>
    </MemoryRouter>,
  );

  await user.click(screen.getByRole('button', { name: 'Mở điều hướng' }));

  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Khu trọ và phòng' }));

  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/app/properties'),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

test('renders navigable ancestor breadcrumbs and marks the current page', () => {
  view(
    <MemoryRouter>
      <PageHeader
        breadcrumbs={[
          { label: 'Rentix', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
        title="Khu trọ và phòng"
      />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Rentix' })).toHaveAttribute(
    'href',
    '/app',
  );
  expect(
    screen.getByText('Khu trọ và phòng', { selector: '[aria-current]' }),
  ).toHaveAttribute('aria-current', 'page');
});
