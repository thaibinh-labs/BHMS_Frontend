import type { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';
import { ThemeProvider } from '@/lib/theme/theme-provider';

import { AppShell } from './app-shell';
import { PageContainer } from './page-container';
import { PageHeader } from './page-header';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;
type Story = StoryObj;
const storySession = createFixtureSessionPort(fixtureActors.Owner);
export const ContextualShell: Story = {
  render: () => (
    <ThemeProvider>
      <SessionProvider port={storySession}>
        <AppShell>
          <PageHeader title="Quản trị quyền" />
          <PageContainer>Phạm vi khu trọ được chọn tại Header.</PageContainer>
        </AppShell>
      </SessionProvider>
    </ThemeProvider>
  ),
};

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
