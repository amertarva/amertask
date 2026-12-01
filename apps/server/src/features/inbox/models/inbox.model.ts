import { t, type Static } from "elysia";

export const InboxListQuery = t.Object({
  unread: t.Optional(t.String()),
});

export type InboxListQueryType = Static<typeof InboxListQuery>;

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body?: string;
  issueId?: string;
  teamId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface CreateNotificationPayload {
  userId: string;
  type: string;
  title: string;
  body?: string;
  issueId?: string;
  teamId?: string;
}
