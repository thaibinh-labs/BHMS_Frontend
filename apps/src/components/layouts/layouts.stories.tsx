import type { Meta, StoryObj } from '@storybook/react';

import { PageShell } from './page-shell';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;

type Story = StoryObj;

export const StandardPageFrame: Story = {
  render: () => (
    <>
      <PageShell
        title="Khu trọ và phòng"
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
        actions={[
          {
            id: 'export',
            kind: 'command',
            label: 'Xuất danh sách',
            onSelect: () => {},
          },
          {
            id: 'create',
            kind: 'command',
            label: 'Thêm khu trọ',
            priority: 'primary',
            onSelect: () => {},
          },
        ]}
      >
        <p className="text-body text-muted-foreground">Nội dung tính năng.</p>
      </PageShell>
    </>
  ),
};
