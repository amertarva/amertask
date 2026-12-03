<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    GitBranch,
    Link2,
    Loader2,
    MessageSquare,
    Unlink,
  } from "@lucide/svelte";
  import { integrationsApi } from "$lib/api";
  import type { ExternalProvider, UserAccountsStatus } from "$lib/types";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";

  interface Props {
    connectedBanner?: string | null;
    oauthErrorBanner?: string | null;
  }

  let { connectedBanner = null, oauthErrorBanner = null }: Props = $props();

  let status = $state<UserAccountsStatus | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let busyProvider = $state<ExternalProvider | null>(null);

  async function loadAccounts() {
    loading = true;
    error = null;
    try {
      status = await integrationsApi.getAccounts();
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal memuat status integrasi akun.";
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void loadAccounts();
  });

  async function handleConnect(provider: ExternalProvider) {
    busyProvider = provider;
    error = null;
    try {
      const { url } = await integrationsApi.getAuthorizeUrl(provider, {
        scope: "user",
      });
      window.location.href = url;
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : `Gagal memulai koneksi ${provider}.`;
      busyProvider = null;
    }
  }

  async function handleDisconnect(provider: ExternalProvider) {
    busyProvider = provider;
    error = null;
    try {
      await integrationsApi.disconnectAccount(provider);
      await loadAccounts();
    } catch (err) {
      error =
        err instanceof Error ? err.message : `Gagal memutus akun ${provider}.`;
    } finally {
      busyProvider = null;
    }
  }
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Akun Terhubung (GitHub & Discord)</Card.Title>
    <Card.Description>
      Hubungkan akun GitHub untuk menyinkronkan commit ke pekerjaan Anda, dan akun Discord agar otomatis di-tag saat ada pembaruan tim.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    {#if connectedBanner}
      <Alert.Root>
        <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
        <Alert.Description>
          Akun <strong class="capitalize">{connectedBanner}</strong> berhasil dihubungkan ke profil Amertask Anda.
        </Alert.Description>
      </Alert.Root>
    {/if}

    {#if oauthErrorBanner || error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{oauthErrorBanner || error}</Alert.Description>
      </Alert.Root>
    {/if}

    {#if loading}
      <div class="space-y-3">
        <Skeleton class="h-20 w-full rounded-lg" />
        <Skeleton class="h-20 w-full rounded-lg" />
      </div>
    {:else if status}
      <div class="space-y-3">
        <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-start gap-3 min-w-0">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
              <GitBranch class="size-5" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-semibold text-foreground">GitHub</p>
                <Badge variant={status.github.connected ? "default" : "outline"} class="text-[11px]">
                  {status.github.connected ? "Terhubung" : "Belum terhubung"}
                </Badge>
              </div>
              <p class="mt-0.5 truncate text-xs text-muted-foreground">
                {#if status.github.connected}
                  Masuk sebagai <span class="font-mono text-foreground">@{status.github.username}</span>
                {:else if !status.configured.github}
                  Server belum mengatur GITHUB_CLIENT_ID dan GITHUB_CLIENT_SECRET.
                {:else}
                  Cocokkan commit Anda secara otomatis dengan kode TASK-xx dan tarik riwayat commit.
                {/if}
              </p>
            </div>
          </div>

          {#if status.github.connected}
            <Button
              variant="outline"
              class="min-h-11 shrink-0 sm:min-h-9"
              disabled={busyProvider !== null}
              onclick={() => void handleDisconnect("github")}
            >
              {#if busyProvider === "github"}
                <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              {:else}
                <Unlink class="size-4" strokeWidth={1.75} />
              {/if}
              Putuskan
            </Button>
          {:else}
            <Button
              class="min-h-11 shrink-0 sm:min-h-9"
              disabled={busyProvider !== null || !status.configured.github}
              onclick={() => void handleConnect("github")}
            >
              {#if busyProvider === "github"}
                <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              {:else}
                <Link2 class="size-4" strokeWidth={1.75} />
              {/if}
              Hubungkan GitHub
            </Button>
          {/if}
        </div>

        <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-start gap-3 min-w-0">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
              <MessageSquare class="size-5" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-semibold text-foreground">Discord</p>
                <Badge variant={status.discord.connected ? "default" : "outline"} class="text-[11px]">
                  {status.discord.connected ? "Terhubung" : "Belum terhubung"}
                </Badge>
              </div>
              <p class="mt-0.5 truncate text-xs text-muted-foreground">
                {#if status.discord.connected}
                  Siap menerima tag notifikasi tim sebagai <span class="font-mono text-foreground">@{status.discord.username}</span>
                {:else if !status.configured.discord}
                  Server belum mengatur DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET.
                {:else}
                  Hubungkan akun agar Anda ikut di-tag pada channel Discord proyek saat ada pembaruan GitHub.
                {/if}
              </p>
            </div>
          </div>

          {#if status.discord.connected}
            <Button
              variant="outline"
              class="min-h-11 shrink-0 sm:min-h-9"
              disabled={busyProvider !== null}
              onclick={() => void handleDisconnect("discord")}
            >
              {#if busyProvider === "discord"}
                <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              {:else}
                <Unlink class="size-4" strokeWidth={1.75} />
              {/if}
              Putuskan
            </Button>
          {:else}
            <Button
              class="min-h-11 shrink-0 sm:min-h-9"
              disabled={busyProvider !== null || !status.configured.discord}
              onclick={() => void handleConnect("discord")}
            >
              {#if busyProvider === "discord"}
                <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              {:else}
                <Link2 class="size-4" strokeWidth={1.75} />
              {/if}
              Hubungkan Discord
            </Button>
          {/if}
        </div>
      </div>
    {:else}
      <Button variant="outline" class="min-h-11" onclick={() => void loadAccounts()}>
        Muat Ulang Status
      </Button>
    {/if}
  </Card.Content>
</Card.Root>
