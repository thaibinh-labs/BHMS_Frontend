import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Elevation' };

export default meta;

type Story = StoryObj;

export const SurfaceLevels: Story = {
  render: () => (
    <div className="grid gap-section bg-muted p-page sm:grid-cols-2">
      <section className="rounded-card border border-border bg-card p-form text-card-foreground shadow-operational">
        <p className="text-section-title">Operational</p>
        <p className="mt-toolbar text-body text-muted-foreground">
          Default flat surface: use a border and spacing to group content.
        </p>
      </section>
      <section className="rounded-card border border-border bg-card p-form text-card-foreground shadow-raised">
        <p className="text-section-title">Raised</p>
        <p className="mt-toolbar text-body text-muted-foreground">
          Floating overlay: shadow communicates that it sits above the page.
        </p>
      </section>
    </div>
  ),
};
