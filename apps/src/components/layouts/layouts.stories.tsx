import type { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';

import { PageContainer } from './page-container';
import { PageHeader } from './page-header';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;
type Story = StoryObj;

export const StandardPageFrame: Story = {
  render: () => (
    <>
      <PageHeader
        actions={
          <>
            <Button variant="outline">Xuất danh sách</Button>
            <Button>Thêm khu trọ</Button>
          </>
        }
        breadcrumbs={[
          { label: 'Rentix', href: '/app' },
          { label: 'Khu trọ và phòng', href: '/app/properties' },
        ]}
        description="Theo dõi khu trọ và phòng đang được quản lý. Tên trang, mô tả và nhóm thao tác dài vẫn xuống dòng theo chiều rộng khả dụng."
        title="Danh sách khu trọ và phòng đang được quản lý"
      />
      <PageContainer>
        <p className="text-body text-muted-foreground">Nội dung tính năng.</p>
      </PageContainer>
    </>
  ),
};
