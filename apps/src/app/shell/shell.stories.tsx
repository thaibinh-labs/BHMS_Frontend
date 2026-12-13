import type { Meta, StoryObj } from '@storybook/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { PageShell } from '@/components/layouts';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';

import { AppShell } from './app-shell';

const meta: Meta = { title: 'Application/Shell' };
export default meta;

type Story = StoryObj;

const storyQueries = new QueryClient();
const storySession = createFixtureSessionPort(fixtureActors.Owner);

export const ContextualShell: Story = {
  render: () => (
    <QueryClientProvider client={storyQueries}>
      <SessionProvider port={storySession}>
        <AppShell>
          <PageShell
            title="Quản trị quyền"
            breadcrumbs={[{ label: 'Quản trị quyền' }]}
          >
            Phạm vi khu trọ được chọn tại Header.
          </PageShell>
        </AppShell>
      </SessionProvider>
    </QueryClientProvider>
  ),
};
