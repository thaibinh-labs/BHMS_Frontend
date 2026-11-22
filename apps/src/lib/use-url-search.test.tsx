import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { useUrlSearch } from './use-url-search';

const wrapper = (initial: string) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
  );

  return Wrapper;
};

const setup = (initial = '/list') =>
  renderHook(() => ({ search: useUrlSearch(), location: useLocation() }), {
    wrapper: wrapper(initial),
  });

const type = (view: ReturnType<typeof setup>, value: string) =>
  act(() =>
    view.result.current.search.onChange({
      target: { value },
    } as React.ChangeEvent<HTMLInputElement>),
  );

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('commits the typed text once after the pause and returns to page 1', () => {
  const view = setup('/list?page=3');

  type(view, 'a');
  type(view, 'an');
  expect(view.result.current.location.search).toBe('?page=3');

  act(() => vi.advanceTimersByTime(350));
  expect(view.result.current.location.search).toBe('?q=an');
  expect(view.result.current.search.committed).toBe('an');
});

test('waits for the IME to finish before committing', () => {
  const view = setup();

  act(() => view.result.current.search.onCompositionStart());
  type(view, 'nguye');
  act(() => vi.advanceTimersByTime(1000));
  expect(view.result.current.location.search).toBe('');

  act(() =>
    view.result.current.search.onCompositionEnd({
      currentTarget: { value: 'nguyễn' },
    } as React.CompositionEvent<HTMLInputElement>),
  );
  act(() => vi.advanceTimersByTime(350));
  expect(view.result.current.location.search).toBe(
    `?q=${encodeURIComponent('nguyễn')}`,
  );
});

test('clear removes the parameter at once', () => {
  const view = setup('/list?q=an');

  expect(view.result.current.search.value).toBe('an');
  act(() => view.result.current.search.clear());
  expect(view.result.current.location.search).toBe('');
  expect(view.result.current.search.value).toBe('');
});

test('applyTo writes the pending text with another change and cancels its own commit', () => {
  const view = setup();
  type(view, 'an');

  const next = new URLSearchParams('status=active');
  act(() => view.result.current.search.applyTo(next));
  expect(next.toString()).toBe('status=active&q=an');

  act(() => vi.advanceTimersByTime(1000));
  expect(view.result.current.location.search).toBe('');
});
