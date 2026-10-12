import { MemoryRouter } from 'react-router';

import { screen, view } from '@/testing/test-utils';

import { PageShell } from './page-shell';

test('renders navigable content breadcrumbs and marks the current page', () => {
  view(
    <MemoryRouter>
      <PageShell
        title="Khu trọ và phòng"
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
      >
        <p>Nội dung</p>
      </PageShell>
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute(
    'href',
    '/app',
  );
  expect(
    screen.getByText('Khu trọ và phòng', { selector: '[aria-current]' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('keeps a semantic page title while preserving its navigation context', () => {
  view(
    <MemoryRouter>
      <PageShell
        title="Khu trọ và phòng"
        breadcrumbs={[{ label: 'Khu trọ và phòng' }]}
      >
        <p>Nội dung tính năng.</p>
      </PageShell>
    </MemoryRouter>,
  );

  expect(
    screen.getByRole('heading', { level: 1, name: 'Khu trọ và phòng' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Nội dung tính năng.')).toBeVisible();
});
