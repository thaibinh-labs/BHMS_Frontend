import type { Meta, StoryObj } from '@storybook/react';

import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  InlineValidationState,
  LoadingState,
  UnavailableState,
} from './state-surface';
const meta: Meta = { title: 'States/StateSurface' };
export default meta;
type Story = StoryObj;
export const VietnameseStates: Story = {
  render: () => (
    <div className="grid max-w-2xl gap-4 p-6">
      <LoadingState />
      <EmptyState />
      <ErrorState kind="validation" />
      <ErrorState kind="authorization" />
      <ErrorState kind="conflict" />
      <ErrorState kind="system" onRetry={() => undefined} />
      <ForbiddenState />
      <UnavailableState />
      <InlineValidationState>Mã phòng là bắt buộc.</InlineValidationState>
    </div>
  ),
};
