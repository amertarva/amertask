import { inboxApi, tokenStorage } from "$lib/api";
import type { InboxNotification } from "$lib/types";

class InboxState {
  notifications = $state<InboxNotification[]>([]);
  unreadCount = $state(0);
  isLoading = $state(false);
  error = $state<string | null>(null);

  async fetch(unreadOnly = false): Promise<void> {
    if (!tokenStorage.hasToken()) {
      this.reset();
      return;
    }

    this.isLoading = true;
    this.error = null;
    try {
      const data = await inboxApi.list({ unread: unreadOnly });
      this.notifications = data.notifications;
      this.unreadCount = data.unreadCount;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat notifikasi.";
    } finally {
      this.isLoading = false;
    }
  }

  async markAsRead(id: string): Promise<void> {
    await inboxApi.markAsRead(id);
    this.notifications = this.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
    this.unreadCount = Math.max(
      0,
      this.notifications.filter((n) => !n.isRead).length,
    );
  }

  async markAllAsRead(): Promise<void> {
    await inboxApi.markAllAsRead();
    this.notifications = this.notifications.map((n) => ({
      ...n,
      isRead: true,
    }));
    this.unreadCount = 0;
  }

  reset(): void {
    this.notifications = [];
    this.unreadCount = 0;
    this.isLoading = false;
    this.error = null;
  }
}

export const inboxState = new InboxState();
