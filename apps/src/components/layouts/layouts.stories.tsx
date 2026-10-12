import type { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';

import { PageContainer } from './page-container';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;
type Story = StoryObj;
export const StandardPageFrame: Story = {
  render: () => (
    <>
      <PageContainer
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
        actions={
          <>
            <Button variant="outline">Xuất danh sách</Button>
            <Button>Thêm khu trọ</Button>
          </>
        }
      >
        <p className="text-body text-muted-foreground">Nội dung tính năng.</p>
      </PageContainer>
    </>
  ),
};
