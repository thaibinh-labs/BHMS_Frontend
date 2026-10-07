import { act, renderHook } from '@testing-library/react';
import { CanceledError } from 'axios';

import { useNotifications } from '@/components/ui/notifications';

import { toApiError } from './api-error';
import { useOperationFeedback } from './operation-feedback';

const context = { actorId: 'actor-a', resource: 'property-a' };
const failure = toApiError(500, {
  title: 'RAW SERVER TITLE',
  detail: 'RAW SERVER DETAIL',
});
const notifications = () => useNotifications.getState().notifications;

beforeEach(() => {
  useNotifications.setState(useNotifications.getInitialState(), true);
});

afterEach(() => vi.restoreAllMocks());

test('starts without feedback and supports setting a local error without a toast', () => {
  const { result } = renderHook(() =>
    useOperationFeedback({ refresh: vi.fn().mockResolvedValue(undefined) }),
  );

  expect(result.current.error).toBeNull();
  expect(result.current.refreshFailed).toBe(false);
  expect(result.current.isRecovering).toBe(false);
  act(() => result.current.setError(failure));
  expect(result.current.error).toBe(failure);
  expect(notifications()).toEqual([]);
});

test('afterSave clears the local error and emits exactly one scoped success toast', async () => {
  const refresh = vi.fn().mockResolvedValue(undefined);
  const addNotification = vi.spyOn(
    useNotifications.getState(),
    'addNotification',
  );
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh }),
  );
  act(() => result.current.setError(failure));

  await act(async () => {
    await expect(result.current.afterSave()).resolves.toBeUndefined();
  });

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(result.current.error).toBeNull();
  expect(result.current.refreshFailed).toBe(false);
  expect(addNotification).toHaveBeenCalledTimes(1);
  expect(addNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'success',
      title: 'Đã lưu thay đổi.',
      ...context,
    }),
  );
  expect(notifications()).toHaveLength(1);
  expect(notifications()).toMatchObject([
    {
      id: expect.any(String),
      type: 'success',
      title: 'Đã lưu thay đổi.',
      ...context,
    },
  ]);
});

test('afterSave resolves a failed refresh with exactly one warning and no failure toast', async () => {
  const refresh = vi.fn().mockRejectedValue(failure);
  const addNotification = vi.spyOn(
    useNotifications.getState(),
    'addNotification',
  );
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh }),
  );
  act(() => result.current.setError(failure));

  await act(async () => {
    await expect(result.current.afterSave()).resolves.toBeUndefined();
  });

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(result.current.error).toBeNull();
  expect(result.current.refreshFailed).toBe(true);
  expect(addNotification).toHaveBeenCalledTimes(1);
  expect(addNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'warning',
      title: 'Đã lưu thay đổi.',
      message:
        'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
      ...context,
    }),
  );
  expect(notifications()).toHaveLength(1);
  expect(useNotifications.getState().queue).toEqual([]);
});

test('recover clears refreshFailed and the local error after refresh succeeds without another toast', async () => {
  const refresh = vi
    .fn()
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce(undefined);
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh }),
  );
  await act(async () => {
    await result.current.afterSave();
  });
  expect(result.current.refreshFailed).toBe(true);
  act(() => result.current.setError(failure));
  useNotifications.getState().clearNotifications();

  await act(async () => {
    await expect(result.current.recover()).resolves.toBeUndefined();
  });

  expect(refresh).toHaveBeenCalledTimes(2);
  expect(result.current.refreshFailed).toBe(false);
  expect(result.current.error).toBeNull();
  expect(notifications()).toEqual([]);
});

test('a later successful save clears refreshFailed left by a failed refresh', async () => {
  const refresh = vi
    .fn()
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce(undefined);
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh }),
  );
  await act(async () => {
    await result.current.afterSave();
  });
  expect(result.current.refreshFailed).toBe(true);
  useNotifications.getState().clearNotifications();

  await act(async () => {
    await result.current.afterSave();
  });

  expect(result.current.refreshFailed).toBe(false);
  expect(notifications()).toHaveLength(1);
  expect(notifications()).toMatchObject([
    {
      id: expect.any(String),
      type: 'success',
      title: 'Đã lưu thay đổi.',
      ...context,
    },
  ]);
});

test('failed recover resolves, preserves the current local error, and emits safe API feedback', async () => {
  const localError = toApiError(409, { code: 'concurrency_conflict' });
  const refresh = vi.fn().mockRejectedValue(failure);
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh }),
  );
  act(() => result.current.setError(localError));

  await act(async () => {
    await expect(result.current.recover()).resolves.toBeUndefined();
  });

  expect(result.current.error).toBe(localError);
  expect(result.current.refreshFailed).toBe(true);
  expect(notifications()).toHaveLength(1);
  expect(notifications()).toMatchObject([
    {
      id: expect.any(String),
      type: 'error',
      title: 'Không thể hoàn tất yêu cầu',
      message: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
      ...context,
    },
  ]);
});

test('fail keeps the API error locally while the unexpected toast excludes raw title and detail', () => {
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh: vi.fn() }),
  );

  act(() => result.current.fail(failure));

  expect(failure.kind).toBe('unexpected');
  expect(result.current.error).toBe(failure);
  expect(result.current.error).toMatchObject({
    title: 'RAW SERVER TITLE',
    detail: 'RAW SERVER DETAIL',
  });
  expect(notifications()).toHaveLength(1);
  expect(notifications()).toMatchObject([
    {
      id: expect.any(String),
      type: 'error',
      title: 'Không thể hoàn tất yêu cầu',
      message: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
      ...context,
    },
  ]);
  expect(JSON.stringify(notifications())).not.toContain(failure.title);
  expect(JSON.stringify(notifications())).not.toContain(failure.detail);
});

test('fail normalizes an unknown exception without displaying its raw message', () => {
  const { result } = renderHook(() =>
    useOperationFeedback({ refresh: vi.fn() }),
  );

  act(() => result.current.fail(new Error('RAW EXCEPTION MESSAGE')));

  expect(result.current.error).toEqual(toApiError(null, null));
  expect(notifications()).toHaveLength(1);
  expect(notifications()[0]).toMatchObject({
    type: 'error',
    title: 'Không thể hoàn tất yêu cầu',
    message: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
  });
  expect(JSON.stringify(notifications())).not.toContain(
    'RAW EXCEPTION MESSAGE',
  );
});

test('fail does not notify for a canceled request', () => {
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh: vi.fn() }),
  );

  act(() => result.current.fail(new CanceledError('Canceled read')));

  expect(notifications()).toEqual([]);
});

test('an identical failure after dismissal creates a new toast through the direct fail callback', () => {
  const { result, rerender } = renderHook(() =>
    useOperationFeedback({ ...context, refresh: vi.fn() }),
  );
  act(() => result.current.fail(failure));
  const first = notifications()[0];
  useNotifications.getState().dismissNotification(first.id);
  rerender();
  expect(notifications()).toEqual([]);

  act(() => result.current.fail(failure));

  expect(result.current.error).toBe(failure);
  expect(notifications()).toHaveLength(1);
  expect(notifications()[0]).toMatchObject({
    type: 'error',
    title: first.title,
    message: first.message,
    ...context,
  });
  expect(notifications()[0].id).not.toBe(first.id);
});

test('feedback accepts the same actor after a revision update and filters a previous actor', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  const { result } = renderHook(() =>
    useOperationFeedback({ ...context, refresh: vi.fn() }),
  );
  useNotifications.getState().setSessionScope('actor-a', 'v2');

  act(() => result.current.fail(failure));
  expect(notifications()).toHaveLength(1);
  expect(notifications()[0].actorId).toBe('actor-a');

  useNotifications.getState().setSessionScope('actor-b', 'v1');
  expect(notifications()).toEqual([]);
  act(() => result.current.fail(failure));
  expect(result.current.error).toBe(failure);
  expect(notifications()).toEqual([]);
});

test.each(['success', 'failure'])(
  'concurrent recover calls share one refresh and clear the guard after %s',
  async (outcome) => {
    let resolveRefresh!: () => void;
    let rejectRefresh!: (error: unknown) => void;
    const pendingRefresh = new Promise<void>((resolve, reject) => {
      resolveRefresh = resolve;
      rejectRefresh = reject;
    });
    const refresh = vi
      .fn()
      .mockRejectedValueOnce(failure)
      .mockReturnValueOnce(pendingRefresh)
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(() =>
      useOperationFeedback({ ...context, refresh }),
    );
    await act(async () => {
      await result.current.afterSave();
    });
    expect(result.current.refreshFailed).toBe(true);
    act(() => result.current.setError(failure));
    useNotifications.getState().clearNotifications();
    const addNotification = vi.spyOn(
      useNotifications.getState(),
      'addNotification',
    );
    const recover = result.current.recover;
    let first!: Promise<void>;
    let second!: Promise<void>;
    let third!: Promise<void>;

    act(() => {
      // The second click happens before React can publish isRecovering.
      first = recover();
      second = recover();
    });
    expect(result.current.isRecovering).toBe(true);
    act(() => {
      third = result.current.recover();
    });
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(result.current.isRecovering).toBe(true);
    expect(addNotification).not.toHaveBeenCalled();

    await act(async () => {
      if (outcome === 'failure') rejectRefresh(failure);
      else resolveRefresh();
      await expect(Promise.all([first, second, third])).resolves.toEqual([
        undefined,
        undefined,
        undefined,
      ]);
    });

    expect(result.current.isRecovering).toBe(false);
    expect(result.current.refreshFailed).toBe(outcome === 'failure');
    expect(result.current.error).toBe(outcome === 'failure' ? failure : null);
    expect(addNotification).toHaveBeenCalledTimes(
      outcome === 'failure' ? 1 : 0,
    );
    expect(notifications()).toHaveLength(outcome === 'failure' ? 1 : 0);
    if (outcome === 'failure') {
      expect(notifications()[0]).toMatchObject({
        type: 'error',
        title: 'Không thể hoàn tất yêu cầu',
        ...context,
      });
    }

    useNotifications.getState().clearNotifications();
    await act(async () => {
      await expect(result.current.recover()).resolves.toBeUndefined();
    });
    expect(refresh).toHaveBeenCalledTimes(3);
    expect(result.current.isRecovering).toBe(false);
    expect(result.current.refreshFailed).toBe(false);
    expect(result.current.error).toBeNull();
    expect(notifications()).toEqual([]);
  },
);
