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
      <section className="space-y-toolbar rounded-lg border bg-card p-form shadow-operational">
        <div className="flex h-control items-center rounded-md bg-secondary px-3 text-body text-secondary-foreground">
          Control height — 36px
        </div>
        <div className="flex h-touch items-center rounded-md bg-secondary px-3 text-body text-secondary-foreground">
          Touch target minimum — 44px
        </div>
        <div className="flex h-table-row items-center border-b px-table-cell-x py-table-cell-y text-table">
          Table row — 44px with operational cell padding
        </div>
      </section>
    </div>
  ),
};
