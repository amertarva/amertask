import type {
  CreateNotificationPayload,
  Notification,
} from "../models/inbox.model";
import {
  deleteNotificationsByUserId,
  findNotificationsByUserId,
  saveNotificationsByUserId,
} from "../repositories/inbox.repository";

const MAX_NOTIFICATIONS_PER_USER = 100;

export function createNotification(
  payload: CreateNotificationPayload,
): Notification {
  const notification: Notification = {
    id: crypto.randomUUID(),
    userId: payload.userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    issueId: payload.issueId,
    teamId: payload.teamId,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  const userNotifications = [...findNotificationsByUserId(payload.userId)];
  userNotifications.unshift(notification);

  if (userNotifications.length > MAX_NOTIFICATIONS_PER_USER) {
    userNotifications.pop();
  }

  saveNotificationsByUserId(payload.userId, userNotifications);
  return notification;
}

export function getUserNotifications(
  userId: string,
  filters: { unread?: boolean } = {},
) {
  let notifications = findNotificationsByUserId(userId);

  if (filters.unread) {
    notifications = notifications.filter((n) => !n.isRead);
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return { notifications, unreadCount };
}

export function markAsRead(userId: string, notificationId: string) {
  const notifications = findNotificationsByUserId(userId);
  const notification = notifications.find((n) => n.id === notificationId);

  if (notification) {
    notification.isRead = true;
    saveNotificationsByUserId(userId, notifications);
  }
}

export function markAllAsRead(userId: string) {
  const notifications = findNotificationsByUserId(userId);
  notifications.forEach((n) => {
    n.isRead = true;
  });
  saveNotificationsByUserId(userId, notifications);
}

export function clearAll(userId: string) {
  deleteNotificationsByUserId(userId);
}
