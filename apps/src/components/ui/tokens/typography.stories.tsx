import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Typography' };

export default meta;

type Story = StoryObj;

export const OperationalTypeScale: Story = {
  render: () => (
    <div className="space-y-section bg-background p-page text-foreground">
      <div className="space-y-toolbar">
        <p className="text-label text-muted-foreground">Label / helper text</p>
        <h1 className="text-page-title">Compact entity identity — 20/28px</h1>
        <h2 className="text-section-title">Section title</h2>
        <p className="text-body">
          Body text supports concise operational instructions and Vietnamese
          diacritics: Quản lý khu trọ.
        </p>
        <p className="text-table text-muted-foreground">
          Table text: P-101 · Sẵn sàng · Cập nhật hôm nay
        </p>
        <p className="text-metadata text-muted-foreground">
          Supporting metadata — 12/18px. Mobile inputs — 16px.
        </p>
      </div>
    </div>
  ),
};
