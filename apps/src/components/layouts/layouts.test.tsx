import { MemoryRouter, useLocation } from 'react-router';

import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';
import { screen, userEvent, view, waitFor } from '@/testing/test-utils';

import { AppShell } from './app-shell';
import { MobileNav } from './mobile-nav';
import { PageContainer } from './page-container';
import { SidebarNav } from './sidebar-nav';

const LocationDisplay = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
};

test('renders a safe disabled scope slot when no connected switcher is supplied', async () => {
  view(
    <MemoryRouter>
      <SessionProvider port={createFixtureSessionPort(fixtureActors.Manager)}>
        <AppShell>
          <div>Module content</div>
        </AppShell>
      </SessionProvider>
    </MemoryRouter>,
  );

  expect(
    screen.getByRole('button', { name: 'Phạm vi khu trọ' }),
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

test('reveals the full label for long expanded sidebar items', async () => {
  const user = userEvent.setup();

  view(
    <MemoryRouter initialEntries={['/app']}>
      <SessionProvider
        port={createFixtureSessionPort(fixtureActors.CashierAccountant)}
      >
        <SidebarNav />
      </SessionProvider>
    </MemoryRouter>,
  );

  const invoiceLink = await screen.findByRole('link', {
    name: 'Hóa đơn, thanh toán và công nợ',
  });
  expect(invoiceLink).toHaveClass('flex', 'min-w-0');
  await user.hover(invoiceLink);

  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Hóa đơn, thanh toán và công nợ',
  );
});

test('renders navigable content breadcrumbs and marks the current page', () => {
  view(
    <MemoryRouter>
      <PageContainer
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
      >
        <p>Nội dung</p>
      </PageContainer>
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'BHMS' })).toHaveAttribute(
    'href',
    '/app',
  );
  expect(
    screen.getByText('Khu trọ và phòng', { selector: '[aria-current]' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('keeps page content titleless while preserving its navigation context', () => {
  view(
    <MemoryRouter>
      <PageContainer breadcrumbs={[{ label: 'Khu trọ và phòng' }]}>
        <p>Nội dung tính năng.</p>
      </PageContainer>
    </MemoryRouter>,
  );

  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  expect(screen.getByText('Nội dung tính năng.')).toBeVisible();
});
