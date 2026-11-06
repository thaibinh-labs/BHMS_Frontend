import type { Meta, StoryObj } from '@storybook/react';

import {
  ApiErrorState,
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

export const RateLimited: Story = {
  render: () => (
    <ApiErrorState
      error={{
        kind: 'rate-limited',
        status: 429,
        title: 'Server wording is not rendered',
        fieldErrors: {},
        retryAfterSeconds: 45,
      }}
    />
  ),
};

export const StableApiErrors: Story = {
  render: () => (
    <div className="grid max-w-2xl gap-4 p-6">
      {(
        [
          'not-found',
          'duplicate-conflict',
          'lifecycle-conflict',
          'concurrency-conflict',
        ] as const
      ).map((kind) => (
        <ApiErrorState
          key={kind}
          error={{
            kind,
            status: kind === 'not-found' ? 404 : 409,
            title: 'Server wording is not rendered',
            fieldErrors: {},
          }}
        />
      ))}
    </div>
  ),
};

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
