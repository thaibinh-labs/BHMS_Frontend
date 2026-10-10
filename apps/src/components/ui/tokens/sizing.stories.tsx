import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Sizing' };

export default meta;

type Story = StoryObj;

export const OperationalDimensions: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <section className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Controls and rows</p>
        <h1 className="text-page-title">Sizing tokens</h1>
      </section>
      <section className="space-y-toolbar rounded-card border bg-card p-form shadow-operational">
        <div className="flex h-header items-center border-b px-content">
          Global header — 64px; gutters — 16 / 24 / 32px
        </div>
        <p>Page widths — fluid / 1280px / 768px / 72ch</p>
        <div className="flex h-control items-center rounded-control bg-secondary px-3 text-body text-secondary-foreground">
          Control height — 40px desktop / 44px narrow screens
        </div>
        <div className="flex h-touch items-center rounded-control bg-secondary px-3 text-body text-secondary-foreground">
          Touch target minimum — 44px
        </div>
        <div className="flex h-table-row items-center border-b px-table-cell-x py-table-cell-y text-table">
          Table row — 56px with compact operational cell padding
        </div>
      </section>
      <section className="space-y-toolbar rounded-card border bg-card p-card shadow-operational">
        <h2 className="text-section-title">Shape roles</h2>
        <div className="rounded-control bg-input-surface px-3 py-2">
          Controls and navigation — 6px radius
        </div>
        <p className="text-body text-muted-foreground">
          Cards and menus — 8px radius. Dialogs — 12px. Badges and small details
          — 4px. Checkboxes — 2px. Full rounding is reserved for avatars and
          switches.
        </p>
      </section>
    </div>
  ),
};
