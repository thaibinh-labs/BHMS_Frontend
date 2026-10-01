import type { Meta, StoryObj } from '@storybook/react';

const meta: Meta = { title: 'UI/Tokens/Layering' };

export default meta;

type Story = StoryObj;

export const ShellAndOverlay: Story = {
  render: () => (
    <div className="relative min-h-96 overflow-hidden rounded-card border bg-muted text-foreground">
      <header className="relative z-shell flex h-14 items-center border-b bg-background px-form text-section-title shadow-operational">
        Application shell — z-shell
      </header>
      <main className="p-page text-body text-muted-foreground">
        Overlay coverage is shown below the shell; real Dialog and Sheet focus
        management remains owned by Radix.
      </main>
      <div className="absolute inset-0 z-overlay flex items-center justify-center bg-overlay p-form">
        <section className="w-full max-w-sm rounded-card bg-card p-form text-card-foreground shadow-raised">
          <p className="text-section-title">Overlay — z-overlay</p>
          <p className="mt-toolbar text-body text-muted-foreground">
            Semantic overlay and raised surface.
          </p>
        </section>
      </div>
    </div>
  ),
};
