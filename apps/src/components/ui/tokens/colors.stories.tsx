import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Colors' };

export default meta;

type Story = StoryObj;

const swatches = [
  ['Background', 'bg-background text-foreground'],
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
  ['Destructive', 'bg-destructive/10 text-destructive'],
  ['Disabled', 'bg-disabled text-disabled-foreground'],
] as const;

export const SemanticPalette: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <section className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Semantic palette</p>
        <h1 className="text-page-title">Foreground and background pairs</h1>
        <p className="text-body text-muted-foreground">
          Ocean Blue brand scale: #E3F2FD, #90CAF9, #2196F3, and #0D47A1.
          Semantic backgrounds and foregrounds follow the light and dark theme
          mappings in the design token reference.
        </p>
      </section>

      <div className="grid gap-form lg:grid-cols-2">
        <section className="space-y-toolbar rounded-lg border bg-card p-form">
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
        <section className="dark space-y-toolbar rounded-lg border bg-background p-form text-foreground">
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

      <section className="rounded-lg border border-border bg-card p-form shadow-operational">
        <p className="text-section-title">Ocean Blue brand scale</p>
        <div className="mt-toolbar flex flex-wrap gap-toolbar">
          <div className="rounded-md bg-ocean-50 p-form text-label text-ocean-900">
            Ocean 50 — #E3F2FD
          </div>
          <div className="rounded-md bg-ocean-200 p-form text-label text-ocean-900">
            Ocean 200 — #90CAF9
          </div>
          <div className="rounded-md bg-ocean-500 p-form text-label text-white">
            Ocean 500 — #2196F3
          </div>
          <div className="rounded-md bg-ocean-900 p-form text-label text-white">
            Deep accent — #0D47A1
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
