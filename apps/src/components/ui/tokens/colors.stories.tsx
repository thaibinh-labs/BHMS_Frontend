import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Colors' };

export default meta;

type Story = StoryObj;

const swatches = [
  ['Background', 'bg-background text-foreground'],
  ['Input fill', 'bg-input-surface text-foreground'],
  ['Card', 'bg-card text-card-foreground'],
  ['Muted', 'bg-muted text-muted-foreground'],
  ['Accent / hover', 'bg-accent text-accent-foreground'],
  ['Brand', 'bg-brand text-brand-foreground'],
  ['Primary', 'bg-primary text-primary-foreground'],
  ['Secondary', 'bg-secondary text-secondary-foreground'],
  ['Sidebar', 'bg-sidebar text-sidebar-foreground'],
  ['Sidebar active item', 'bg-sidebar-accent text-sidebar-accent-foreground'],
  ['Success', 'bg-success/10 text-success'],
  ['Warning', 'bg-warning/10 text-warning'],
  ['Information', 'bg-information/10 text-information'],
  ['Destructive', 'bg-destructive/10 text-destructive-text'],
  ['Disabled', 'bg-disabled text-disabled-foreground'],
] as const;

export const SemanticPalette: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <section className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Semantic palette</p>
        <h1 className="text-page-title">Foreground and background pairs</h1>
        <p className="text-body text-muted-foreground">
          Monochrome surfaces and actions follow DESIGN.md. Muted text is
          darkened for readability on the canvas. Dark mode is a neutral
          extension; operational status meanings stay in labels and icons.
        </p>
      </section>

      <div className="grid gap-form lg:grid-cols-2">
        <section className="light space-y-toolbar rounded-card border bg-card p-form text-foreground">
          <h2 className="text-section-title">Light tokens</h2>
          <div className="grid gap-toolbar sm:grid-cols-2">
            {swatches.map(([label, className]) => (
              <div
                className={`rounded-md p-form text-label ${className}`}
                key={label}
              >
                {label}
              </div>
            ))}
          </div>
        </section>
        <section className="dark space-y-toolbar rounded-card border bg-background p-form text-foreground">
          <h2 className="text-section-title">Dark tokens</h2>
          <div className="grid gap-toolbar sm:grid-cols-2">
            {swatches.map(([label, className]) => (
              <div
                className={`rounded-md p-form text-label ${className}`}
                key={label}
              >
                {label}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-card border border-border bg-card p-card shadow-operational">
        <p className="text-section-title">Surface hierarchy</p>
        <div className="mt-toolbar grid gap-toolbar sm:grid-cols-3">
          <div className="rounded-control border bg-background p-form text-body text-foreground">
            Canvas — #f5f5f5
          </div>
          <div className="rounded-control border bg-sidebar p-form text-body text-sidebar-foreground">
            Sidebar — #fafafa
          </div>
          <div className="rounded-control border bg-card p-form text-body text-card-foreground">
            Paper — #ffffff
          </div>
        </div>
      </section>

      <section className="rounded-card border border-border bg-card p-form shadow-operational">
        <p className="text-section-title">Borders and focus</p>
        <div className="mt-toolbar rounded-md border border-input p-form text-body">
          Input border token
        </div>
        <button className="mt-toolbar rounded-control bg-primary px-4 py-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          Focus with keyboard
        </button>
      </section>
    </div>
  ),
};
