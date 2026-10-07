/* eslint-disable testing-library/no-manual-cleanup -- Unmount before restoring the mocked clock and visibility APIs. */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { StrictMode } from 'react';

import { Notification } from '../notification';
import { Notifications } from '../notifications';
import { useNotifications } from '../notifications-store';

const originalAnimate = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'animate',
);

const advance = (milliseconds: number) => {
  act(() => vi.advanceTimersByTime(milliseconds));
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
    toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'],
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
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
  advance(3000);
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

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
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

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
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('reduced motion keeps the full 3000 millisecond lifetime', () => {
  vi.mocked(window.matchMedia).mockReturnValue({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList);
  const { onDismiss } = renderNotification();
  advance(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('toast-a');
});

test('StrictMode effect replay leaves one timer and removes listeners and timers on unmount', () => {
  const onDismiss = vi.fn();
  const addListener = vi.spyOn(document, 'addEventListener');
  const removeListener = vi.spyOn(document, 'removeEventListener');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  vi.mocked(window.matchMedia).mockReturnValue(media);
  const { unmount } = render(
    <StrictMode>
      <Notification
        notification={{ id: 'strict-toast', type: 'info', title: 'Saved' }}
        onDismiss={onDismiss}
      />
    </StrictMode>,
  );
  expect(vi.getTimerCount()).toBe(1);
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
  expect(media.addEventListener).toHaveBeenCalledTimes(2);
  expect(media.removeEventListener).toHaveBeenCalledTimes(2);
  advance(10000);
  expect(onDismiss).not.toHaveBeenCalled();
});

test('StrictMode notifications still expire once at the full active lifetime', () => {
  const onDismiss = vi.fn();
  render(
    <StrictMode>
      <Notification
        notification={{ id: 'strict-toast', type: 'info', title: 'Saved' }}
        onDismiss={onDismiss}
      />
    </StrictMode>,
  );
  advance(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  advance(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledWith('strict-toast');
});

test('host portals notifications to document.body in the top-right viewport', () => {
  const { container } = render(<Notifications />);
  add('Saved');
  expect(container).toBeEmptyDOMElement();
  const viewport = screen.getByRole('region', { name: 'Thông báo' });
  expect(document.body).toContainElement(viewport);
  expect(viewport).toHaveClass('fixed', 'top-4', 'right-4');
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
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  visibility(false);
  advance(2999);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(1);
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
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(2999);
  expect(screen.getByText('Fourth')).toBeInTheDocument();
  advance(1);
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
  expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  expect(vi.getTimerCount()).toBe(0);
});

test('optional progress animations resume with remaining time and cancel on cleanup', () => {
  const initialCancel = vi.fn();
  const resumedCancel = vi.fn();
  const animate = vi
    .fn()
    .mockReturnValueOnce({ cancel: initialCancel })
    .mockReturnValueOnce({ cancel: resumedCancel });
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: animate,
  });
  const { close, onDismiss, unmount } = renderNotification();
  expect(animate).toHaveBeenNthCalledWith(
    1,
    [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
    expect.objectContaining({ duration: 3000 }),
  );
  advance(1000);
  fireEvent.mouseEnter(close);
  expect(initialCancel).toHaveBeenCalledTimes(1);
  advance(5000);
  fireEvent.mouseLeave(close);
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animate).toHaveBeenNthCalledWith(
    2,
    expect.any(Array),
    expect.objectContaining({ duration: 2000 }),
  );
  unmount();
  expect(resumedCancel).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
  advance(10000);
  expect(onDismiss).not.toHaveBeenCalled();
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
