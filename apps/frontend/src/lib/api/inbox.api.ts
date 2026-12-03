import { apiClient } from "./http";
import type { InboxResponse } from "$lib/types";

export const inboxApi = {
  list: (params: { unread?: boolean } = {}): Promise<InboxResponse> => {
    const qs = new URLSearchParams();
    if (params.unread) qs.set("unread", "true");
    const query = qs.toString() ? `?${qs}` : "";
    return apiClient(`/inbox${query}`);
  },

  markAsRead: (notificationId: string): Promise<{ message: string }> =>
    apiClient(`/inbox/${notificationId}/read`, { method: "PATCH" }),

  markAllAsRead: (): Promise<{ message: string }> =>
    apiClient("/inbox/read-all", { method: "PATCH" }),
};
