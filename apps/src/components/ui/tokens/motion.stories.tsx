import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Motion' };

export default meta;

type Story = StoryObj;

const MotionSample = ({
  label,
  className,
}: {
  label: string;
  className: string;
}) => (
  <div className="group rounded-card border bg-card p-form shadow-operational">
    <div
      className={`flex h-touch items-center rounded-md bg-primary px-3 text-body text-primary-foreground transition-transform ease-standard group-hover:translate-x-4 ${className}`}
    >
      {label}
    </div>
    <p className="mt-toolbar text-label text-muted-foreground">
      Hover to preview
    </p>
  </div>
);

export const TransitionDurations: Story = {
  render: () => (
    <div className="grid gap-section bg-background p-page text-foreground sm:grid-cols-2">
      <MotionSample className="duration-fast" label="Fast — 150ms" />
      <MotionSample className="duration-standard" label="Standard — 200ms" />
    </div>
  ),
};
