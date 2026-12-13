import { act, render, renderHook, screen } from '@testing-library/react';
import { StrictMode } from 'react';

import { AnimatedNumber } from '@/components/data-display/animated-number';

import { useCountUp } from './use-count-up';

const reducedMotion = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: matches && query.includes('prefers-reduced-motion'),
    })),
  );

describe('useCountUp', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    });
    reducedMotion(false);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  afterAll(() => vi.useRealTimers());

  const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  test('counts from 0 to the first value in 700 ms, easing out', () => {
    const { result } = renderHook(() => useCountUp(1000));
    expect(result.current).toBe(0);

    advance(350);
    expect(result.current).toBeGreaterThan(500);
    expect(result.current).toBeLessThan(1000);

    advance(400);
    expect(result.current).toBe(1000);
  });

  test('a change counts from the value on screen in 400 ms', () => {
    const { result, rerender } = renderHook(
      ({ target }) => useCountUp(target),
      {
        initialProps: { target: 1000 },
      },
    );
    advance(800);
    expect(result.current).toBe(1000);

    rerender({ target: 2000 });
    advance(200);
    expect(result.current).toBeGreaterThan(1000);
    expect(result.current).toBeLessThan(2000);

    advance(300);
    expect(result.current).toBe(2000);
  });

  test('a StrictMode remount still plays the first value over 700 ms', () => {
    const { result } = renderHook(() => useCountUp(1000), {
      wrapper: StrictMode,
    });
    advance(500);
    expect(result.current).toBeLessThan(1000);

    advance(300);
    expect(result.current).toBe(1000);
  });

  test('returns the final value at once for reduced motion', () => {
    reducedMotion(true);
    const { result, rerender } = renderHook(
      ({ target }) => useCountUp(target),
      {
        initialProps: { target: 1000 },
      },
    );
    expect(result.current).toBe(1000);

    rerender({ target: 2500 });
    expect(result.current).toBe(2500);
  });

  test('returns the final value at once when disabled', () => {
    const { result, rerender } = renderHook(
      ({ target }) => useCountUp(target, { enabled: false }),
      { initialProps: { target: 1000 } },
    );
    expect(result.current).toBe(1000);

    rerender({ target: 3 });
    expect(result.current).toBe(3);
  });

  test('stops counting when it unmounts', () => {
    const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame');
    const { unmount } = renderHook(() => useCountUp(1000));
    advance(100);
    unmount();

    expect(cancel).toHaveBeenCalled();
  });
});

describe('AnimatedNumber', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    });
    reducedMotion(false);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  afterAll(() => vi.useRealTimers());

  test('keeps the final value in the text and hides the counting from assistive technology', () => {
    render(
      <AnimatedNumber value={1200} format={(n) => `${Math.round(n)} k`} />,
    );
    expect(screen.getByText('1200 k')).toHaveClass('sr-only');
    expect(screen.getByText('0 k')).toHaveAttribute('aria-hidden', 'true');

    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(
      screen.getByText('1200 k', { selector: '[aria-hidden]' }),
    ).toBeVisible();
  });
});
