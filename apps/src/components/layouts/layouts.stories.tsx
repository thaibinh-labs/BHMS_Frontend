import type { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';

import { PageContainer } from './page-container';
import { PageHeader } from './page-header';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;
type Story = StoryObj;

export const StandardPageFrame: Story = {
  render: () => (
    <PageContainer>
      <PageHeader
        actions={<Button>Thao tác chính</Button>}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
        description="Ngữ cảnh và thao tác của trang vận hành."
        title="Khu trọ và phòng"
      />
      <p className="text-sm text-muted-foreground">Nội dung tính năng.</p>
    </PageContainer>
  ),
};
