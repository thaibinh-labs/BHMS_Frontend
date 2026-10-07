import { act, renderHook } from '@testing-library/react';

import {
  type NotificationInput,
  useNotifications,
} from '../notifications-store';

const add = (title: string, scope: Partial<NotificationInput> = {}) =>
  useNotifications
    .getState()
    .addNotification({ type: 'info', title, ...scope });

const titles = () => ({
  visible: useNotifications.getState().notifications.map((item) => item.title),
  queued: useNotifications.getState().queue.map((item) => item.title),
});

test('adds a generated identity, returns void, and updates subscribers', () => {
  const { result } = renderHook(() => useNotifications());
  const input: NotificationInput = {
    type: 'info',
    title: 'Saved',
    message: 'Changes saved',
    actorId: 'actor-a',
    resource: 'property-a',
    dedupeKey: 'save',
  };

  expect(result.current.notifications).toEqual([]);
  expect(result.current.queue).toEqual([]);
  act(() => {
    expect(result.current.addNotification(input)).toBeUndefined();
  });

  const notification = result.current.notifications[0];
  expect(notification).toEqual({ ...input, id: expect.any(String) });
  expect(notification.id).not.toBe('');
  expect(input).not.toHaveProperty('id');

  act(() => result.current.dismissNotification(notification.id));
  expect(result.current.notifications).toEqual([]);
});

test('limits visible notifications to three and promotes the queue in FIFO order', () => {
  ['First', 'Second', 'Third', 'Fourth', 'Fifth'].forEach((title) =>
    add(title),
  );
  const state = useNotifications.getState();
  const fourth = state.queue[0];
  const fifth = state.queue[1];
  expect(
    new Set([...state.notifications, ...state.queue].map((item) => item.id))
      .size,
  ).toBe(5);
  expect(titles()).toEqual({
    visible: ['First', 'Second', 'Third'],
    queued: ['Fourth', 'Fifth'],
  });

  state.dismissNotification(state.notifications[1].id);
  expect(titles()).toEqual({
    visible: ['First', 'Third', 'Fourth'],
    queued: ['Fifth'],
  });
  expect(useNotifications.getState().notifications[2]).toBe(fourth);

  state.dismissNotification(state.notifications[0].id);
  expect(titles()).toEqual({
    visible: ['Third', 'Fourth', 'Fifth'],
    queued: [],
  });
  expect(useNotifications.getState().notifications[2]).toBe(fifth);
});

test('dismissing a queued notification keeps visible notifications and FIFO order', () => {
  ['First', 'Second', 'Third', 'Fourth', 'Fifth'].forEach((title) =>
    add(title),
  );
  const state = useNotifications.getState();
  state.dismissNotification(state.queue[0].id);
  state.dismissNotification('unknown-id');
  expect(titles()).toEqual({
    visible: ['First', 'Second', 'Third'],
    queued: ['Fifth'],
  });

  state.dismissNotification(state.notifications[0].id);
  expect(titles()).toEqual({
    visible: ['Second', 'Third', 'Fifth'],
    queued: [],
  });
});

test('clearNotifications empties both lists and allows previously deduplicated input', () => {
  ['First', 'Second', 'Third', 'Fourth'].forEach((title) => add(title));
  useNotifications.getState().clearNotifications();
  expect(titles()).toEqual({ visible: [], queued: [] });

  add('First');
  expect(titles()).toEqual({ visible: ['First'], queued: [] });
});

test('deduplicates matching visible and queued content without replacing identities', () => {
  add('First', { message: 'Details' });
  add('Second');
  add('Third');
  add('Fourth', { message: 'Queued details' });
  const state = useNotifications.getState();
  const visible = state.notifications[0];
  const queued = state.queue[0];

  add('First', { message: 'Details' });
  add('Fourth', { message: 'Queued details' });
  expect(titles()).toEqual({
    visible: ['First', 'Second', 'Third'],
    queued: ['Fourth'],
  });
  expect(useNotifications.getState().notifications[0]).toBe(visible);
  expect(useNotifications.getState().queue[0]).toBe(queued);
});

test('dedupeKey suppresses changed copy in both lists within the same scope', () => {
  add('First', { dedupeKey: 'save', resource: 'property-a' });
  add('Second');
  add('Third');
  add('Queued', { dedupeKey: 'reload', resource: 'property-a' });
  add('Updated title', {
    dedupeKey: 'save',
    resource: 'property-a',
    message: 'New details',
  });
  add('Updated queued title', { dedupeKey: 'reload', resource: 'property-a' });

  expect(titles()).toEqual({
    visible: ['First', 'Second', 'Third'],
    queued: ['Queued'],
  });
});

test.each([
  ['resource', { resource: 'property-b' }],
  ['type', { type: 'error' as const }],
  ['actor', { actorId: 'actor-b' }],
])(
  'keeps the same dedupe key independent for a different %s',
  (_scope, difference) => {
    const input = {
      actorId: 'actor-a',
      resource: 'property-a',
      dedupeKey: 'save',
    };
    add('Saved', input);
    add('Saved', { ...input, ...difference });
    expect(useNotifications.getState().notifications).toHaveLength(2);
  },
);

test('different messages or explicit dedupe keys remain independent', () => {
  add('Saved', { message: 'First' });
  add('Saved', { message: 'Second' });
  add('Saved', { dedupeKey: 'first' });
  add('Saved', { dedupeKey: 'second' });
  expect(useNotifications.getState().notifications).toHaveLength(3);
  expect(useNotifications.getState().queue).toHaveLength(1);
});

test('same actor access-version updates preserve visible and queued notifications', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  add('Scoped', { actorId: 'actor-a' });
  add('Unscoped');
  add('Third', { actorId: 'actor-a' });
  add('Queued', { actorId: 'actor-a' });
  const state = useNotifications.getState();

  state.setSessionScope('actor-a', 'v2');
  expect(useNotifications.getState()).toMatchObject({
    actorId: 'actor-a',
    accessVersion: 'v2',
  });
  expect(useNotifications.getState().notifications).toEqual(
    state.notifications,
  );
  expect(useNotifications.getState().queue).toEqual(state.queue);
  expect(useNotifications.getState().notifications[0]).toBe(
    state.notifications[0],
  );
  expect(useNotifications.getState().queue[0]).toBe(state.queue[0]);
});

test('an actor switch removes old scoped notifications from both lists and promotes unscoped FIFO', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  add('Old visible', { actorId: 'actor-a' });
  add('Unscoped visible');
  add('Other old visible', { actorId: 'actor-a' });
  add('Old queued', { actorId: 'actor-a' });
  add('Unscoped queued first');
  add('Unscoped queued second');
  add('Unscoped queued third');

  useNotifications.getState().setSessionScope('actor-b', 'v2');
  expect(titles()).toEqual({
    visible: [
      'Unscoped visible',
      'Unscoped queued first',
      'Unscoped queued second',
    ],
    queued: ['Unscoped queued third'],
  });
  expect(useNotifications.getState()).toMatchObject({
    actorId: 'actor-b',
    accessVersion: 'v2',
  });
});

test('initial session scoping retains matching actor and unscoped notifications', () => {
  add('Old actor', { actorId: 'actor-a' });
  add('Current actor', { actorId: 'actor-b' });
  add('Unscoped');
  add('Current actor queued', { actorId: 'actor-b' });

  useNotifications.getState().setSessionScope('actor-b');
  expect(titles()).toEqual({
    visible: ['Current actor', 'Unscoped', 'Current actor queued'],
    queued: [],
  });
});

test('signing out removes scoped notifications and keeps unscoped notifications', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  add('Scoped', { actorId: 'actor-a' });
  add('Unscoped');
  add('Other scoped', { actorId: 'actor-a' });
  add('Scoped queued', { actorId: 'actor-a' });
  add('Unscoped queued');

  useNotifications.getState().setSessionScope(null);
  expect(titles()).toEqual({
    visible: ['Unscoped', 'Unscoped queued'],
    queued: [],
  });
});
