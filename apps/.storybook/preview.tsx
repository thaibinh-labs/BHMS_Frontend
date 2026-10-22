import type { Preview } from '@storybook/react';
import { MemoryRouter } from 'react-router';
import '../src/index.css';

export const parameters = {
  actions: { argTypesRegex: '^on[A-Z].*' },
};

export const decorators: NonNullable<Preview['decorators']> = [
  (Story) => (
    <MemoryRouter>
      <div className="min-h-screen rounded-overlay bg-background p-4 text-foreground">
        <Story />
      </div>
    </MemoryRouter>
  ),
];
