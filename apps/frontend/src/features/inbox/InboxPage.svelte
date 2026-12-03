<script lang="ts">
  import { Bell, CheckCheck, Circle } from "@lucide/svelte";
  import { router } from "$lib/router/router.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import type { InboxNotification } from "$lib/types";
  import { formatRelativeDate } from "$lib/utils/constants";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  let filter = $state<"all" | "unread">("all");
  let markingAll = $state(false);

  $effect(() => {
    void inboxState.fetch(filter === "unread");
  });

  const visibleItems = $derived(
    filter === "unread"
      ? inboxState.notifications.filter((n) => !n.isRead)
      : inboxState.notifications,
  );

  async function handleOpenNotification(item: InboxNotification) {
    if (!item.isRead) {
      await inboxState.markAsRead(item.id);
    }
    if (item.teamId) {
      const targetTeam = teamsState.teams.find((t) => t.id === item.teamId);
      if (targetTeam) {
        router.navigate(
          item.issueId
            ? `/projects/${targetTeam.slug}/issues`
            : `/projects/${targetTeam.slug}`,
        );
      }
    }
  }

  async function handleMarkAllRead() {
    markingAll = true;
    try {
      await inboxState.markAllAsRead();
    } finally {
      markingAll = false;
    }
  }
</script>

<PageHeader
  eyebrow="Notifikasi"
  title="Inbox"
  description="Pantau pembaruan isu, penugasan, dan aktivitas tim yang membutuhkan perhatian Anda."
>
  {#snippet actions()}
    <Button
      variant="outline"
      class="min-h-11 w-full sm:w-auto"
      disabled={inboxState.unreadCount === 0 || markingAll}
      onclick={handleMarkAllRead}
    >
      <CheckCheck class="size-4" strokeWidth={1.75} />
      Tandai Semua Dibaca
    </Button>
  {/snippet}
</PageHeader>

<div class="mb-5">
  <Tabs.Root bind:value={filter}>
    <Tabs.List>
      <Tabs.Trigger value="all" class="min-h-10">
        Semua
      </Tabs.Trigger>
      <Tabs.Trigger value="unread" class="min-h-10 gap-2">
        Belum Dibaca
        {#if inboxState.unreadCount > 0}
          <Badge variant="secondary" class="h-5 px-1.5 text-[11px]">
            {inboxState.unreadCount}
          </Badge>
        {/if}
      </Tabs.Trigger>
    </Tabs.List>
  </Tabs.Root>
</div>

<DataStateGuard
  loading={inboxState.isLoading && inboxState.notifications.length === 0}
  error={inboxState.error}
  empty={visibleItems.length === 0}
  onRetry={() => void inboxState.fetch(filter === "unread")}
  emptyIcon={Bell}
  emptyTitle={filter === "unread" ? "Semua notifikasi sudah dibaca" : "Inbox masih kosong"}
  emptyDescription={filter === "unread"
    ? "Tidak ada notifikasi yang belum dibaca saat ini."
    : "Pembaruan tugas, penugasan baru, dan aktivitas proyek akan muncul di sini."}
>
  <div class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
    {#each visibleItems as item (item.id)}
      <button
        type="button"
        onclick={() => void handleOpenNotification(item)}
        class={`flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-secondary/50 ${
          item.isRead ? "bg-card" : "bg-primary/5"
        }`}
      >
        <div class="mt-1 shrink-0">
          {#if !item.isRead}
            <Circle class="size-2.5 fill-primary text-primary" />
          {:else}
            <span class="block size-2.5"></span>
          {/if}
        </div>
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class={`text-sm ${item.isRead ? "font-medium text-foreground" : "font-semibold text-foreground"}`}>
              {item.title}
            </p>
            <span class="text-xs text-muted-foreground">
              {formatRelativeDate(item.createdAt)}
            </span>
          </div>
          {#if item.body}
            <p class="text-sm text-muted-foreground">{item.body}</p>
          {/if}
        </div>
      </button>
    {/each}
  </div>
</DataStateGuard>
