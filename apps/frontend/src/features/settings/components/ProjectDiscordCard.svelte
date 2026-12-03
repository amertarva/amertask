<script lang="ts">
  import {
    CheckCircle2,
    Link2,
    Loader2,
    MessageSquare,
    Send,
    Unlink,
  } from "@lucide/svelte";
  import type { TeamIntegrationsOverview } from "$lib/types";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    overview: TeamIntegrationsOverview;
    busy: boolean;
    disabled?: boolean;
    onConnectDiscord: () => void;
    onUpdateFlags: (payload: { notifyOnPush?: boolean; notifyOnPr?: boolean }) => void;
    onSendTest: () => void;
    onDisconnect: () => void;
  }

  let {
    overview,
    busy,
    disabled = false,
    onConnectDiscord,
    onUpdateFlags,
    onSendTest,
    onDisconnect,
  }: Props = $props();

  const connectedMembersCount = $derived(
    overview.memberDiscordStatus.filter((m) => m.discordConnected).length,
  );
</script>

<Card.Root>
  <Card.Header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <MessageSquare class="size-4 text-primary" strokeWidth={1.75} />
        <Card.Title>Notifikasi Server Discord Tim</Card.Title>
      </div>
      <Badge variant={overview.discord.connected ? "default" : "outline"}>
        {overview.discord.connected ? "Channel Aktif" : "Belum Terhubung"}
      </Badge>
    </div>
    <Card.Description>
      Setiap push commit, Pull Request, atau pembuatan pekerjaan baru dari GitHub akan mengirim notifikasi ke Discord dan men-tag seluruh anggota tim yang terhubung.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    {#if overview.discord.connected}
      <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0 space-y-0.5">
          <p class="truncate text-sm font-semibold text-foreground">
            {overview.discord.channelName || "Channel Discord Proyek"}
          </p>
          <p class="text-xs text-muted-foreground">
            {connectedMembersCount} dari {overview.memberDiscordStatus.length} anggota tim siap di-tag otomatis.
          </p>
        </div>

        {#if !disabled}
          <div class="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              class="min-h-11 sm:min-h-9"
              disabled={busy}
              onclick={onSendTest}
            >
              {#if busy}
                <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              {:else}
                <Send class="size-4" strokeWidth={1.75} />
              {/if}
              Kirim Tes
            </Button>
            <Button
              variant="outline"
              class="min-h-11 sm:min-h-9"
              disabled={busy}
              onclick={onDisconnect}
            >
              <Unlink class="size-4" strokeWidth={1.75} />
              Putus
            </Button>
          </div>
        {/if}
      </div>

      <div class="grid gap-2.5 sm:grid-cols-2">
        <label class="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5">
          <div>
            <p class="text-xs font-semibold text-foreground">Notifikasi Push Commit</p>
            <p class="text-[11px] text-muted-foreground">Tag tim setiap push baru</p>
          </div>
          <input
            type="checkbox"
            class="size-5 accent-primary"
            checked={overview.discord.notifyOnPush}
            disabled={disabled || busy}
            onchange={(e) =>
              onUpdateFlags({ notifyOnPush: e.currentTarget.checked })}
          />
        </label>

        <label class="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5">
          <div>
            <p class="text-xs font-semibold text-foreground">Notifikasi Pull Request</p>
            <p class="text-[11px] text-muted-foreground">Tag tim saat PR dibuka / merge</p>
          </div>
          <input
            type="checkbox"
            class="size-5 accent-primary"
            checked={overview.discord.notifyOnPr}
            disabled={disabled || busy}
            onchange={(e) =>
              onUpdateFlags({ notifyOnPr: e.currentTarget.checked })}
          />
        </label>
      </div>
    {:else if !disabled}
      <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/20 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-muted-foreground">
          {overview.configured.discord
            ? "Pilih server dan channel Discord tujuan melalui otorisasi 1-klik."
            : "Server belum mengatur DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET."}
        </p>
        <Button
          class="min-h-11 shrink-0 sm:min-h-9"
          disabled={busy || !overview.configured.discord}
          onclick={onConnectDiscord}
        >
          {#if busy}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          {:else}
            <Link2 class="size-4" strokeWidth={1.75} />
          {/if}
          Hubungkan Channel Discord
        </Button>
      </div>
    {/if}

    {#if overview.memberDiscordStatus.length > 0}
      <div class="space-y-2 pt-1">
        <p class="text-xs font-semibold text-foreground">
          Kesiapan Tag Anggota Tim ({connectedMembersCount}/{overview.memberDiscordStatus.length})
        </p>
        <div class="divide-y divide-border rounded-lg border border-border bg-card">
          {#each overview.memberDiscordStatus as member (member.userId)}
            <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <Avatar.Root class="size-7 shrink-0">
                  {#if member.avatar}
                    <Avatar.Image src={member.avatar} alt={member.name} />
                  {/if}
                  <Avatar.Fallback class="text-[10px]">
                    {member.initials}
                  </Avatar.Fallback>
                </Avatar.Root>
                <div class="min-w-0">
                  <p class="truncate text-xs font-medium text-foreground">{member.name}</p>
                  <p class="truncate text-[11px] text-muted-foreground">
                    {member.discordConnected
                      ? `@${member.discordUsername}`
                      : "Belum menghubungkan akun Discord"}
                  </p>
                </div>
              </div>
              {#if member.discordConnected}
                <Badge variant="secondary" class="shrink-0 gap-1 text-[10px]">
                  <CheckCircle2 class="size-3 text-primary" strokeWidth={1.75} />
                  Siap Di-tag
                </Badge>
              {:else}
                <Badge variant="outline" class="shrink-0 text-[10px] text-muted-foreground">
                  Belum Aktif
                </Badge>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </Card.Content>
</Card.Root>
