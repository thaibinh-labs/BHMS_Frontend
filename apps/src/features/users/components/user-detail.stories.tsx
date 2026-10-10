import type { Meta, StoryObj } from '@storybook/react';

import { StatusBadge } from '@/components/data-display';
import {
  PageShell,
  PageSection,
  EntitySummary,
  backToListAction,
} from '@/components/layouts';

import { AccountFacts } from './account-facts';

const meta: Meta = { title: 'Users/Account detail' };
export default meta;
type Story = StoryObj;

/** Production fact renderer with synthetic data; no session, writes or transport. */
export const ReadFirst: Story = {
  render: () => (
    <PageShell
      title="Nguyễn An — vận hành khu trọ"
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Người dùng', href: '/app/users?scope=all' },
        { label: 'Nguyễn An — vận hành khu trọ' },
      ]}
      actions={[backToListAction('/app/users?scope=all')]}
    >
      <EntitySummary
        status={<StatusBadge label="Hoạt động" tone="success" />}
        metadata="Phạm vi toàn hệ thống"
      />
      <PageSection title="Thông tin tài khoản">
        <AccountFacts
          account={{
            displayName: 'Nguyễn An — vận hành khu trọ',
            loginIdentifier: 'synthetic@example.test',
            isGlobalOwner: true,
            assignments: [],
          }}
        />
      </PageSection>
    </PageShell>
  ),
};
