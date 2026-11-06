import type { Meta, StoryObj } from '@storybook/react';

import { PageSystemExample } from '@/testing/page-system-example';

import { PageShell } from './page-shell';

const meta: Meta = { title: 'Layouts/Page system' };
export default meta;

type Story = StoryObj;

export const Reference: Story = { render: () => <PageSystemExample /> };

export const NoPrimary: Story = {
  render: () => <PageSystemExample noPrimary />,
};

export const EmptyActions: Story = {
  render: () => <PageSystemExample empty />,
};

export const Pending: Story = { render: () => <PageSystemExample pending /> };

export const WidthModes: Story = {
  render: () => (
    <>
      {(['fluid', 'wide', 'narrow', 'prose'] as const).map((mode) => (
        <PageShell
          key={mode}
          title={`Độ rộng ${mode}`}
          contentWidth={mode}
          headingPresentation="compact"
        >
          <p className="border p-4">Nội dung minh họa theo độ rộng {mode}.</p>
        </PageShell>
      ))}
    </>
  ),
};
