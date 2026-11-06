/* eslint-disable testing-library/no-manual-cleanup -- Unmount before restoring the mocked clock and visibility APIs. */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';

import { Notification } from '../notification';
import { Notifications } from '../notifications';
import { useNotifications } from '../notifications-store';

const EXIT_DURATION = 160;

const originalAnimate = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'animate',
);

const advance = (milliseconds: number) => {
  act(() => vi.advanceTimersByTime(milliseconds));
};

const progressScale = (container: HTMLElement) => {
  // eslint-disable-next-line testing-library/no-node-access -- The decorative progress line has no accessible role.
  const line = container.querySelector<HTMLElement>(
    '[data-notification-progress]',
  );

  return Number(line?.style.transform.match(/scaleX\(([^)]+)\)/)?.[1]);
};

const notificationPhase = () => {
  // eslint-disable-next-line testing-library/no-node-access -- Phase is an internal lifecycle state.
  return document.querySelector<HTMLElement>('[data-notification-id]')?.dataset
    .notificationPhase;
};

const notificationOwner = (element: HTMLElement) => {
  // eslint-disable-next-line testing-library/no-node-access -- Verify the exiting toast is inert.
  return element.closest<HTMLElement>('[data-notification-id]');
};

const visibility = (hidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  fireEvent(document, new Event('visibilitychange'));
};

const renderNotification = () => {
  const onDismiss = vi.fn();
  const view = render(
    <Notification
      notification={{
        id: 'toast-a',
        type: 'info',
        title: 'Saved',
        message: 'Details',
      }}
      onDismiss={onDismiss}
    />,
  );

  return {
    ...view,
    onDismiss,
    close: screen.getByRole('button', {
      name: 'Đóng thông báo',
      description: 'Saved',
    }),
  };
};

const add = (title: string, dedupeKey?: string) => {
  act(() =>
    useNotifications
      .getState()
      .addNotification({ type: 'info', title, dedupeKey }),
  );
};

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'Date',
      'performance',
    ],
  });

  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: undefined,
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();

  vi.useRealTimers();

  vi.restoreAllMocks();
  vi.unstubAllGlobals();

  if (originalAnimate) {
    Object.defineProperty(Element.prototype, 'animate', originalAnimate);
  } else {
    Reflect.deleteProperty(Element.prototype, 'animate');
  }
});

test('dismisses once after exactly 3000 active milliseconds without Web Animations', () => {
  const { onDismiss } = renderNotification();
  expect(screen.getByRole('status')).toHaveTextContent('Saved');
  expect(screen.getByRole('status')).toHaveTextContent('Details');
  advance(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  expect(notificationPhase()).toBe('exiting');
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
  advance(3000);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

test('progress shrinks on consecutive frames before any pointer interaction', () => {
  const { container, onDismiss } = renderNotification();
  expect(progressScale(container)).toBe(1);
  advance(16);
  const first = progressScale(container);
  advance(16);
  const second = progressScale(container);
  advance(16);
  const third = progressScale(container);
  expect(first).toBeLessThan(1);
  expect(second).toBeLessThan(first);
  expect(third).toBeLessThan(second);
  expect(third).toBeCloseTo(1 - 48 / 3000, 5);
  expect(onDismiss).not.toHaveBeenCalled();
});

test('progress freezes exactly on pause and repeated resumes retain the same clock', () => {
  const { container, close, onDismiss } = renderNotification();
  advance(500);
  fireEvent.mouseEnter(close);
  expect(progressScale(container)).toBeCloseTo(2500 / 3000, 5);
  advance(4000);
  expect(progressScale(container)).toBeCloseTo(2500 / 3000, 5);
  fireEvent.mouseLeave(close);
  expect(progressScale(container)).toBeCloseTo(2500 / 3000, 5);
  advance(700);
  fireEvent.mouseEnter(close);
  expect(progressScale(container)).toBeCloseTo(1800 / 3000, 5);
  advance(4000);
  fireEvent.mouseLeave(close);
  advance(1799);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(progressScale(container)).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test('changing the callback keeps progress and expires through the latest callback', () => {
  const { container, rerender, onDismiss } = renderNotification();
  advance(1000);
  const scale = progressScale(container);
  const latest = vi.fn();
  rerender(
    <Notification
      notification={{ id: 'toast-a', type: 'info', title: 'Saved' }}
      onDismiss={latest}
    />,
  );
  expect(progressScale(container)).toBe(scale);
  advance(1999);
  expect(latest).not.toHaveBeenCalled();
  advance(1);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(EXIT_DURATION);
  expect(latest).toHaveBeenCalledTimes(1);
  expect(latest).toHaveBeenCalledWith('toast-a');
});

test('manual dismissal while hovered cancels work and cannot dismiss twice', () => {
  const { close, onDismiss } = renderNotification();
  advance(500);
  fireEvent.mouseEnter(close);
  fireEvent.click(close);
  expect(onDismiss).not.toHaveBeenCalled();
  expect(close).toHaveAttribute('tabindex', '-1');
  expect(notificationOwner(close)).toHaveAttribute('inert');
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
  expect(vi.getTimerCount()).toBe(0);
  fireEvent.mouseLeave(close);
  fireEvent.click(close);
  advance(5000);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

test.each(['{Enter}', ' '])(
  'Close dismisses with keyboard %s while focused',
  async (key) => {
    vi.useRealTimers();

    const clearTimer = vi.spyOn(window, 'clearTimeout');
    const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame');
    const user = userEvent.setup();
    const { close, onDismiss } = renderNotification();
    act(() => close.focus());
    expect(onDismiss).not.toHaveBeenCalled();
    await user.keyboard(key);
    await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('toast-a');
    expect(clearTimer).toHaveBeenCalled();
    expect(cancelFrame).toHaveBeenCalled();
  },
);

test('hover pauses elapsed time and leaving resumes only the remaining lifetime', () => {
  const { close, onDismiss } = renderNotification();
  advance(1000);
  fireEvent.mouseEnter(close);
  advance(5000);
  expect(onDismiss).not.toHaveBeenCalled();
  fireEvent.mouseLeave(close);
  advance(1999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('keyboard focus pauses lifetime until focus leaves the notification', () => {
  const { close, onDismiss } = renderNotification();
  advance(750);
  act(() => close.focus());
  advance(5000);
  expect(onDismiss).not.toHaveBeenCalled();
  act(() => close.blur());
  advance(2249);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('a hidden document pauses lifetime until it becomes visible', () => {
  const { onDismiss } = renderNotification();
  advance(1250);
  visibility(true);
  advance(10000);
  expect(onDismiss).not.toHaveBeenCalled();
  visibility(false);
  advance(1749);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('a notification mounted in a hidden document starts its full timer on visibility', () => {
  visibility(true);
  const { onDismiss } = renderNotification();
  advance(10000);
  expect(onDismiss).not.toHaveBeenCalled();
  visibility(false);
  advance(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('listener registration resynchronizes visibility changed since render', () => {
  vi.spyOn(document, 'hidden', 'get')
    .mockReturnValueOnce(true)
    .mockReturnValue(false);
  const { onDismiss } = renderNotification();
  advance(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test.each(['focus', 'pageshow'])(
  'window %s resynchronizes a missed visibility event',
  (event) => {
    const { container, onDismiss } = renderNotification();
    advance(1000);
    visibility(true);
    const pausedScale = progressScale(container);
    advance(5000);
    expect(progressScale(container)).toBe(pausedScale);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    fireEvent(window, new Event(event));
    advance(32);
    expect(progressScale(container)).toBeLessThan(pausedScale);
    advance(1967);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    advance(EXIT_DURATION);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('toast-a');
  },
);

test('overlapping hover, focus, and hidden pauses resume only after every reason clears', () => {
  const { close, onDismiss } = renderNotification();
  advance(800);
  fireEvent.mouseEnter(close);
  advance(400);
  act(() => close.focus());
  fireEvent.mouseLeave(close);
  advance(4000);
  visibility(true);
  act(() => close.blur());
  advance(4000);
  expect(onDismiss).not.toHaveBeenCalled();
  visibility(false);
  advance(2199);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('elapsed active time uses performance.now even when the wall clock changes', () => {
  const { close, onDismiss } = renderNotification();
  advance(1000);
  vi.setSystemTime(new Date('2040-01-01T00:00:00Z'));
  fireEvent.mouseEnter(close);
  advance(5000);
  fireEvent.mouseLeave(close);
  advance(1999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('reduced motion keeps the full lifetime while progress tracks its countdown', () => {
  vi.mocked(window.matchMedia).mockReturnValue({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList);
  const { container, onDismiss } = renderNotification();
  expect(vi.getTimerCount()).toBe(2);
  const start = progressScale(container);
  advance(750);
  expect(progressScale(container)).toBeLessThan(start);
  const close = screen.getByRole('button', { name: 'Đóng thông báo' });
  fireEvent.mouseEnter(close);
  const paused = progressScale(container);
  advance(5000);
  expect(progressScale(container)).toBe(paused);
  expect(onDismiss).not.toHaveBeenCalled();
  fireEvent.mouseLeave(close);
  advance(2249);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(17);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('changing motion preferences keeps lifetime and honors reduced motion on exit', () => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  vi.mocked(window.matchMedia).mockReturnValue(media);
  const { container, onDismiss } = renderNotification();
  advance(1000);
  Object.defineProperty(media, 'matches', { configurable: true, value: true });
  const reducedScale = progressScale(container);
  expect(vi.getTimerCount()).toBe(2);
  advance(1000);
  expect(progressScale(container)).toBeLessThan(reducedScale);
  advance(32);
  advance(967);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  expect(notificationPhase()).toBe('exiting');
  advance(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

test('StrictMode replay leaves one expiry and one frame and cleans up all work on unmount', () => {
  const onDismiss = vi.fn();
  const addListener = vi.spyOn(document, 'addEventListener');
  const removeListener = vi.spyOn(document, 'removeEventListener');
  const addWindowListener = vi.spyOn(window, 'addEventListener');
  const removeWindowListener = vi.spyOn(window, 'removeEventListener');
  const { unmount } = render(
    <StrictMode>
      <Notification
        notification={{ id: 'strict-toast', type: 'info', title: 'Saved' }}
        onDismiss={onDismiss}
      />
    </StrictMode>,
  );
  expect(vi.getTimerCount()).toBe(2);
  advance(1000);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  const visibilityHandlers = addListener.mock.calls
    .filter(([event]) => event === 'visibilitychange')
    .map(([, listener]) => listener);
  expect(visibilityHandlers).toHaveLength(2);
  visibilityHandlers.forEach((listener) => {
    expect(removeListener).toHaveBeenCalledWith('visibilitychange', listener);
  });

  for (const event of ['focus', 'pageshow']) {
    const handlers = addWindowListener.mock.calls.filter(
      ([name]) => name === event,
    );
    expect(handlers).toHaveLength(2);
    handlers.forEach(([, listener]) => {
      expect(removeWindowListener).toHaveBeenCalledWith(event, listener);
    });
  }

  advance(10000);
  expect(onDismiss).not.toHaveBeenCalled();
});

test('host portals notifications to document.body in the top-right viewport', () => {
  const { container } = render(<Notifications />);
  add('Saved');
  expect(container).toBeEmptyDOMElement();
  const viewport = screen.getByRole('region', { name: 'Thông báo' });
  expect(document.body).toContainElement(viewport);
  expect(viewport).toHaveClass(
    'fixed',
    'top-4',
    'right-4',
    'w-[calc(100%-2rem)]',
  );
  expect(viewport).toContainElement(screen.getByText('Saved'));
});

test('queued time does not consume lifetime before FIFO promotion', () => {
  render(<Notifications />);
  ['First', 'Second', 'Third', 'Fourth'].forEach((title) => add(title));
  // Keep the visible notifications paused so the fourth waits longer than its lifetime.
  visibility(true);
  advance(10000);
  expect(screen.queryByText('Fourth')).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Đóng thông báo',
      description: 'First',
    }),
  );
  advance(EXIT_DURATION);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  visibility(false);
  advance(2999);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(1);
  advance(EXIT_DURATION);
  expect(screen.queryByText('Fourth')).not.toBeInTheDocument();
});

test('deduplicating a visible notification does not reset its expiry', () => {
  render(<Notifications />);
  add('Saved', 'save');
  const original = useNotifications.getState().notifications[0];
  advance(2000);
  add('Saved again', 'save');
  expect(useNotifications.getState().notifications[0]).toBe(original);
  expect(screen.queryByText('Saved again')).not.toBeInTheDocument();
  advance(999);
  expect(screen.getByText('Saved')).toBeInTheDocument();
  advance(1);
  advance(EXIT_DURATION);
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
});

test('deduplicating a queued notification preserves its full lifetime after promotion', () => {
  render(<Notifications />);
  ['First', 'Second', 'Third'].forEach((title) => add(title));
  add('Fourth', 'fourth');
  advance(2000);
  add('Fourth again', 'fourth');
  expect(useNotifications.getState().queue).toHaveLength(1);
  advance(1000);
  advance(EXIT_DURATION);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(2999);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(1);
  advance(EXIT_DURATION);
  expect(screen.queryByText('Fourth')).not.toBeInTheDocument();
});

test('an access-version update for the same actor does not reset expiry', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  render(<Notifications />);
  act(() =>
    useNotifications
      .getState()
      .addNotification({ type: 'info', title: 'Saved', actorId: 'actor-a' }),
  );
  advance(2000);
  act(() => useNotifications.getState().setSessionScope('actor-a', 'v2'));
  advance(999);
  expect(screen.getByText('Saved')).toBeInTheDocument();
  advance(1);
  advance(EXIT_DURATION);
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
});

test('dismissing a focused notification transfers focus to another visible close button', () => {
  render(<Notifications />);
  add('First');
  add('Second');
  const first = screen.getByRole('button', {
    name: 'Đóng thông báo',
    description: 'First',
  });
  const second = screen.getByRole('button', {
    name: 'Đóng thông báo',
    description: 'Second',
  });
  act(() => first.focus());
  fireEvent.click(first);
  advance(EXIT_DURATION);
  expect(screen.queryByText('First')).not.toBeInTheDocument();
  expect(second).toHaveFocus();
  advance(5000);
  expect(screen.getByText('Second')).toBeInTheDocument();
});

test('dismissing the final focused notification restores its connected focus origin', () => {
  render(
    <>
      <button type="button">Save property</button>
      <Notifications />
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Save property' });
  act(() => trigger.focus());
  add('Saved');
  const close = screen.getByRole('button', {
    name: 'Đóng thông báo',
    description: 'Saved',
  });
  act(() => close.focus());
  fireEvent.click(close);
  advance(EXIT_DURATION);
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  expect(vi.getTimerCount()).toBe(0);
});

test('progress and expiry do not call Web Animations even when it throws', () => {
  const animate = vi.fn(() => {
    throw new Error('Unsupported animation host');
  });
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: animate,
  });
  const { container, onDismiss } = renderNotification();
  advance(1000);
  expect(progressScale(container)).toBeCloseTo(2 / 3, 2);
  expect(animate).not.toHaveBeenCalled();
  advance(2000);
  advance(EXIT_DURATION);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
  expect(vi.getTimerCount()).toBe(0);
});

test('clearing the host removes visible and queued notifications and their timers', () => {
  render(<Notifications />);
  ['First', 'Second', 'Third', 'Fourth'].forEach((title) => add(title));
  advance(1000);
  act(() => useNotifications.getState().clearNotifications());
  expect(screen.queryAllByRole('status')).toHaveLength(0);
  expect(useNotifications.getState().queue).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
  advance(10000);
  expect(screen.queryAllByRole('status')).toHaveLength(0);
});
