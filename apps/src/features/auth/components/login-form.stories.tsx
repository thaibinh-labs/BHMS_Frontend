import type { Meta, StoryObj } from '@storybook/react';
import { MemoryRouter } from 'react-router';

import { fixtureActors } from '@/lib/session/fixture-actors';
import type { SessionPort } from '@/lib/session/session-contract';
import { SessionProvider } from '@/lib/session/session-provider';

import { LoginForm } from './login-form';

const mockSessionPort: SessionPort = {
  restore: async () => null,
  signIn: async () => fixtureActors.Owner,
  refresh: async () => null,
  signOut: async () => undefined,
  getCurrentActor: async () => null,
};

const meta: Meta = { title: 'Foundation/B7 mock access' };
export default meta;
type Story = StoryObj;

export const Login: Story = {
  render: () => (
    <div className="max-w-md p-6">
      <MemoryRouter>
        <SessionProvider port={mockSessionPort}>
          <LoginForm />
        </SessionProvider>
      </MemoryRouter>
    </div>
  ),
};
