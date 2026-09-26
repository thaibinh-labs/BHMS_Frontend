import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Colors' };

export default meta;

type Story = StoryObj;

const swatches = [
  ['Background', 'bg-background text-foreground'],
  ['Card', 'bg-card text-card-foreground'],
  ['Muted', 'bg-muted text-muted-foreground'],
  ['Brand', 'bg-brand text-brand-foreground'],
  ['Primary', 'bg-primary text-primary-foreground'],
  ['Secondary', 'bg-secondary text-secondary-foreground'],
  ['Success', 'bg-success text-success-foreground'],
  ['Warning', 'bg-warning text-warning-foreground'],
  ['Information', 'bg-information text-information-foreground'],
  ['Destructive', 'bg-destructive text-destructive-foreground'],
  ['Disabled', 'bg-disabled text-disabled-foreground'],
] as const;

export const SemanticPalette: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <section className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Semantic palette</p>
        <h1 className="text-page-title">Foreground and background pairs</h1>
        <p className="text-body text-muted-foreground">
          Brand establishes recognition. Primary is reserved for accessible
          actions and focus; status colours describe presentation only.
        </p>
      </section>

      <section className="grid gap-toolbar sm:grid-cols-2 lg:grid-cols-3">
        {swatches.map(([label, className]) => (
          <div
            className={`rounded-md p-form text-label ${className}`}
            key={label}
          >
            {label}
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-border bg-card p-form shadow-operational">
        <p className="text-section-title">Brand and primary action</p>
        <div className="mt-toolbar flex flex-wrap gap-toolbar">
          <div className="rounded-md bg-brand p-form text-label text-brand-foreground">
            Brand — #48CAE4
          </div>
          <div className="rounded-md bg-primary p-form text-label text-primary-foreground">
            Primary action — #0E7490
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-form shadow-operational">
        <p className="text-section-title">Borders and focus</p>
        <div className="mt-toolbar rounded-md border border-input p-form text-body">
          Input border token
        </div>
        <button className="mt-toolbar rounded-md bg-primary px-4 py-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          Focus with keyboard
        </button>
      </section>
    </div>
  ),
};
