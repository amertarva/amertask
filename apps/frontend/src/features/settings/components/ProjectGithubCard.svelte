<script lang="ts">
  import {
    ExternalLink,
    GitBranch,
    Info,
    Link2,
    Loader2,
    RefreshCw,
    Unlink,
  } from "@lucide/svelte";
  import { router } from "$lib/router/router.svelte";
  import type { GitHubRepoSummary, TeamIntegrationsOverview } from "$lib/types";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    teamSlug: string;
    overview: TeamIntegrationsOverview;
    repos: GitHubRepoSummary[];
    loadingRepos: boolean;
    busy: boolean;
    disabled?: boolean;
    onLoadRepos: () => void;
    onConnectRepo: (repo: GitHubRepoSummary) => void;
    onDisconnect: () => void;
  }

  let {
    teamSlug,
    overview,
    repos,
    loadingRepos,
    busy,
    disabled = false,
    onLoadRepos,
    onConnectRepo,
    onDisconnect,
  }: Props = $props();

  let selectedRepoId = $state("");

  function handleSelectSubmit() {
    const repo = repos.find((item) => String(item.id) === selectedRepoId);
    if (repo) onConnectRepo(repo);
  }
</script>

<Card.Root>
  <Card.Header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <GitBranch class="size-4 text-primary" strokeWidth={1.75} />
        <Card.Title>Integrasi GitHub (Ala Jira)</Card.Title>
      </div>
      <Badge variant={overview.github.connected ? "default" : "outline"}>
        {overview.github.connected ? "Terhubung" : "Belum Terhubung"}
      </Badge>
    </div>
    <Card.Description>
      Hubungkan repositori untuk melacak commit, branch, Pull Request, dan Smart Commits otomatis dengan kode TASK-xx.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    {#if overview.github.connected && overview.github.repoFullName}
      <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <a
              href={`https://github.com/${overview.github.repoFullName}`}
              target="_blank"
              rel="noreferrer"
              class="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground hover:underline"
            >
              <span class="truncate">{overview.github.repoFullName}</span>
              <ExternalLink class="size-3.5 shrink-0" strokeWidth={1.75} />
            </a>
            <Badge variant={overview.github.webhookActive ? "secondary" : "outline"} class="text-[11px]">
              {overview.github.webhookActive ? "Webhook Aktif" : "Mode Sync Manual"}
            </Badge>
          </div>
          <p class="text-xs text-muted-foreground">
            {overview.github.lastSyncedAt
              ? `Sinkronisasi terakhir: ${new Date(overview.github.lastSyncedAt).toLocaleString("id-ID")}`
              : "Belum pernah sinkronisasi manual."}
          </p>
        </div>

        {#if !disabled}
          <Button
            variant="outline"
            class="min-h-11 shrink-0 sm:min-h-9"
            disabled={busy}
            onclick={onDisconnect}
          >
            <Unlink class="size-4" strokeWidth={1.75} />
            Putus Repo
          </Button>
        {/if}
      </div>
    {:else if !disabled}
      <div class="space-y-3 rounded-lg border border-border bg-secondary/20 p-4">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs text-muted-foreground">
            Pastikan akun GitHub Anda sudah terhubung di Pengaturan Akun sebelum memuat daftar repositori.
          </p>
          <div class="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              class="min-h-10 sm:min-h-9"
              onclick={() => router.navigate("/home/settings?tab=integrations")}
            >
              Pengaturan Akun
            </Button>
            <Button
              variant="secondary"
              size="sm"
              class="min-h-10 sm:min-h-9"
              disabled={loadingRepos || busy}
              onclick={onLoadRepos}
            >
              {#if loadingRepos}
                <Loader2 class="size-3.5 animate-spin" strokeWidth={1.75} />
                Memuat...
              {:else}
                <RefreshCw class="size-3.5" strokeWidth={1.75} />
                Muat Daftar Repo
              {/if}
            </Button>
          </div>
        </div>

        {#if repos.length > 0}
          <div class="space-y-2 pt-1">
            <Label for="github-repo-select">Pilih Repositori GitHub</Label>
            <div class="flex flex-col gap-2 sm:flex-row">
              <select
                id="github-repo-select"
                bind:value={selectedRepoId}
                class="flex h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="">-- Pilih repositori --</option>
                {#each repos as repo (repo.id)}
                  <option value={String(repo.id)}>
                    {repo.fullName} {repo.isPrivate ? "(Private)" : "(Public)"}
                  </option>
                {/each}
              </select>
              <Button
                class="min-h-11 shrink-0"
                disabled={!selectedRepoId || busy}
                onclick={handleSelectSubmit}
              >
                {#if busy}
                  <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
                {:else}
                  <Link2 class="size-4" strokeWidth={1.75} />
                {/if}
                Hubungkan
              </Button>
            </div>
          </div>
        {/if}
      </div>
    {/if}

    <Alert.Root>
      <Info class="size-4 text-primary" strokeWidth={1.75} />
      <Alert.Title>Panduan Kode Tugas & Smart Commits</Alert.Title>
      <Alert.Description class="space-y-1 text-xs">
        <p>
          Sertakan <code class="rounded bg-secondary px-1 py-0.5 font-mono">TASK-12</code> atau
          <code class="rounded bg-secondary px-1 py-0.5 font-mono">{teamSlug}-12</code> pada pesan commit, nama branch, atau judul Pull Request.
        </p>
        <p class="font-mono text-[11px] text-muted-foreground">
          Contoh: TASK-12 slicing navbar #in-review #time 1h 30m #comment Siap uji QA
        </p>
      </Alert.Description>
    </Alert.Root>
  </Card.Content>
</Card.Root>
