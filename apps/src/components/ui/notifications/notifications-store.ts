import { nanoid } from 'nanoid';
import { create } from 'zustand';

export const NOTIFICATION_DURATION = 3_000;
export const MAX_VISIBLE_NOTIFICATIONS = 3;

export type Notification = {
  id: string;
  type: 'info' | 'warning' | 'success' | 'error';
  title: string;
  message?: string;
  actorId?: string;
  resource?: string;
  dedupeKey?: string;
};
export type NotificationInput = Omit<Notification, 'id'>;

const identity = (item: NotificationInput) =>
  JSON.stringify([
    item.actorId,
    item.resource,
    item.type,
    item.dedupeKey ?? [item.title, item.message],
  ]);

type NotificationsStore = {
  notifications: Notification[];
  queue: Notification[];
  actorId: string | null | undefined;
  accessVersion: string | undefined;
  addNotification: (notification: NotificationInput) => void;
  addErrorNotification: (notification: Omit<NotificationInput, 'type'>) => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
  setSessionScope: (actorId: string | null, accessVersion?: string) => void;
};

export const useNotifications = create<NotificationsStore>((set, get) => ({
  notifications: [],
  queue: [],
  actorId: undefined,
  accessVersion: undefined,
  addNotification: (input) =>
    set((state) => {
      if (
        input.actorId &&
        state.actorId !== undefined &&
        input.actorId !== state.actorId
      )
        return state;
      if (
        [...state.notifications, ...state.queue].some(
          (item) => identity(item) === identity(input),
        )
      )
        return state;
      const notification = { ...input, id: nanoid() };

      return state.notifications.length < MAX_VISIBLE_NOTIFICATIONS
        ? { notifications: [...state.notifications, notification] }
        : { queue: [...state.queue, notification] };
    }),
  addErrorNotification: (input) =>
    get().addNotification({ ...input, type: 'error' }),
  dismissNotification: (id) =>
    set((state) => {
      const visible = state.notifications.filter((item) => item.id !== id);
      const pending = state.queue.filter((item) => item.id !== id);
      const free = MAX_VISIBLE_NOTIFICATIONS - visible.length;

      return {
        notifications: [...visible, ...pending.slice(0, free)],
        queue: pending.slice(free),
      };
    }),
  clearNotifications: () => set({ notifications: [], queue: [] }),
  setSessionScope: (actorId, accessVersion) =>
    set((state) => {
      const keep = (item: Notification) =>
        !item.actorId || item.actorId === actorId;

      const all =
        state.actorId === actorId
          ? [...state.notifications, ...state.queue]
          : [...state.notifications, ...state.queue].filter(keep);

      return {
        actorId,
        accessVersion,
        notifications: all.slice(0, MAX_VISIBLE_NOTIFICATIONS),
        queue: all.slice(MAX_VISIBLE_NOTIFICATIONS),
      };
    }),
}));
