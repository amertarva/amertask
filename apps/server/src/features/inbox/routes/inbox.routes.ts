import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import * as InboxModel from "../models/inbox.model";
import {
  getUserNotifications,
  markAllAsRead,
  markAsRead,
} from "../services/inbox.service";

export const inboxRoutes = new Elysia({ prefix: "/inbox", tags: ["Inbox"] })
  .use(authPlugin)
  .get(
    "/",
    ({ currentUser, query }) =>
      getUserNotifications(currentUser.sub, {
        unread: query.unread === "true",
      }),
    {
      auth: true,
      query: InboxModel.InboxListQuery,
    },
  )
  .patch(
    "/read-all",
    ({ currentUser }) => {
      markAllAsRead(currentUser.sub);
      return { message: "Semua notifikasi ditandai sudah dibaca" };
    },
    { auth: true },
  )
  .patch(
    "/:id/read",
    ({ currentUser, params }) => {
      markAsRead(currentUser.sub, params.id);
      return { message: "Notifikasi ditandai sudah dibaca" };
    },
    { auth: true },
  );
