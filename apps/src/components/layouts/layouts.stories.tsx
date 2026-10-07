import type { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';

import { AppShell } from './app-shell';
import { PageContainer } from './page-container';

const meta: Meta = { title: 'Layouts/Page frame' };
export default meta;
type Story = StoryObj;
const storySession = createFixtureSessionPort(fixtureActors.Owner);
export const ContextualShell: Story = {
  render: () => (
    <SessionProvider port={storySession}>
      <AppShell>
        <PageContainer breadcrumbs={[{ label: 'Quản trị quyền' }]}>
          Phạm vi khu trọ được chọn tại Header.
        </PageContainer>
      </AppShell>
    </SessionProvider>
  ),
};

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
