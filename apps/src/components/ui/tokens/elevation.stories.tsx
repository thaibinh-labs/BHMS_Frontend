import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Elevation' };

export default meta;

type Story = StoryObj;

export const SurfaceLevels: Story = {
  render: () => (
    <div className="grid gap-section bg-muted p-page sm:grid-cols-2">
      <section className="rounded-lg bg-card p-form text-card-foreground shadow-operational">
        <p className="text-section-title">Operational</p>
        <p className="mt-toolbar text-body text-muted-foreground">
          Default contained surface.
        </p>
      </section>
      <section className="rounded-lg bg-card p-form text-card-foreground shadow-raised">
        <p className="text-section-title">Raised</p>
        <p className="mt-toolbar text-body text-muted-foreground">
          Overlay-adjacent or attention surface.
        </p>
      </section>
    </div>
  ),
};
