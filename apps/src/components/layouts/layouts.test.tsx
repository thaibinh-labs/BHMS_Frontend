import { MemoryRouter } from 'react-router';

import { screen, view } from '@/testing/test-utils';

import { PageContainer } from './page-container';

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

  expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute(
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
