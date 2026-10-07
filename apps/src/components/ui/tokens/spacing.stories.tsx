import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Spacing' };

export default meta;

type Story = StoryObj;

const SpaceBlock = ({
  label,
  className,
}: {
  label: string;
  className: string;
}) => (
  <div className="flex items-center gap-toolbar">
    <div className={`h-4 rounded-sm bg-primary ${className}`} />
    <span className="text-body">{label}</span>
  </div>
);

export const OperationalGaps: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <section className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Page padding</p>
        <div className="rounded-card border bg-card p-page shadow-operational">
          The page surface uses <code>p-page</code>; content uses{' '}
          <code>px-content</code>.
        </div>
      </section>
      <section className="space-y-toolbar rounded-card border bg-card p-form shadow-operational">
        <p className="text-section-title">Scale</p>
        <SpaceBlock className="w-toolbar" label="Toolbar gap — 12px" />
        <SpaceBlock className="w-form" label="Form gap — 16px" />
        <SpaceBlock className="w-section" label="Section gap — 24px" />
        <SpaceBlock className="w-page" label="Page padding — 24px" />
      </section>
    </div>
  ),
};
