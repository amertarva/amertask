import type { Notification } from "../models/inbox.model";

// shortcut: in-memory Map resets on restart, move to DB/Redis when persistence is needed.
const notificationsStore = new Map<string, Notification[]>();

export function findNotificationsByUserId(userId: string): Notification[] {
  return notificationsStore.get(userId) ?? [];
}

export function saveNotificationsByUserId(
  userId: string,
  notifications: Notification[],
) {
  notificationsStore.set(userId, notifications);
}

export function deleteNotificationsByUserId(userId: string) {
  notificationsStore.delete(userId);
}
