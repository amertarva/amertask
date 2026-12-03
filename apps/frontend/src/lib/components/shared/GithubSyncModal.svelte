<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    ExternalLink,
    GitCommitHorizontal,
    Link2,
    Loader2,
    Plus,
    RefreshCw,
  } from "@lucide/svelte";
  import { integrationsApi } from "$lib/api";
  import type { DevelopmentActivityItem, Issue } from "$lib/types";
  import { formatRelativeDate } from "$lib/utils/constants";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";

  interface Props {
    open?: boolean;
    teamSlug: string;
    issues: Issue[];
    onSynced?: () => void;
  }

  let { open = $bindable(false), teamSlug, issues, onSynced }: Props = $props();

  let filter = $state<"unlinked" | "all">("unlinked");
  let onlyMine = $state(false);
  let commits = $state<DevelopmentActivityItem[]>([]);
  let loading = $state(false);
  let syncing = $state(false);
  let busyCommitId = $state<string | null>(null);
  let selectedIssueByCommit = $state<Record<string, string>>({});
  let error = $state<string | null>(null);
  let notice = $state<string | null>(null);

  async function loadCommits() {
    loading = true;
    error = null;
    try {
      const res = await integrationsApi.listTeamCommits(teamSlug, {
        filter,
        limit: 40,
      });
      commits = res.commits;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal memuat riwayat commit.";
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (open) {
      const activeFilter = filter;
      void activeFilter;
      void loadCommits();
    }
  });

  async function handleSyncNow() {
    syncing = true;
    error = null;
    notice = null;
    try {
      const res = await integrationsApi.syncTeamGitHub(teamSlug, {
        limit: 30,
        onlyMine,
      });
      notice = `Sinkronisasi selesai: ${res.totalFetched} commit diambil (${res.linkedCount} tertaut otomatis, ${res.unlinkedCount} belum tertaut).`;
      await loadCommits();
      onSynced?.();
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : "Gagal menarik commit dari GitHub.";
    } finally {
      syncing = false;
    }
  }

  async function handleLinkCommit(commit: DevelopmentActivityItem) {
    const issueId = selectedIssueByCommit[commit.id];
    if (!issueId) return;

    busyCommitId = commit.id;
    error = null;
    notice = null;
    try {
      await integrationsApi.linkOrCreateFromCommit(teamSlug, commit.id, {
        mode: "link",
        issueId,
        notifyDiscord: true,
      });
      notice = `Commit ${commit.external_id.slice(0, 7)} berhasil ditautkan ke pekerjaan.`;
      await loadCommits();
      onSynced?.();
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menautkan commit.";
    } finally {
      busyCommitId = null;
    }
  }

  async function handleCreateIssue(commit: DevelopmentActivityItem) {
    busyCommitId = commit.id;
    error = null;
    notice = null;
    try {
      await integrationsApi.linkOrCreateFromCommit(teamSlug, commit.id, {
        mode: "create_issue",
        issueTitle: commit.title,
        issueStatus: "in_progress",
        notifyDiscord: true,
      });
      notice = `Pekerjaan baru dibuat dari commit ${commit.external_id.slice(0, 7)} dan notifikasi dikirim ke Discord.`;
      await loadCommits();
      onSynced?.();
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : "Gagal membuat pekerjaan dari commit.";
    } finally {
      busyCommitId = null;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title="Sinkronisasi Commit GitHub"
  description="Tarik riwayat commit dari repositori proyek, tautkan commit tanpa kode TASK-xx, atau jadikan pekerjaan baru."
  contentClass="sm:max-w-2xl"
>
  <div class="space-y-4">
    <div class="flex flex-col gap-3 rounded-lg border border-border bg-secondary/25 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <label class="flex cursor-pointer items-center gap-2 text-xs text-foreground">
        <input type="checkbox" class="size-4 accent-primary" bind:checked={onlyMine} />
        Hanya tarik commit milik akun GitHub saya
      </label>

      <Button
        class="min-h-11 shrink-0 sm:min-h-9"
        disabled={syncing}
        onclick={() => void handleSyncNow()}
      >
        {#if syncing}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyinkronkan...
        {:else}
          <RefreshCw class="size-4" strokeWidth={1.75} />
          Tarik Commit Terbaru
        {/if}
      </Button>
    </div>

    {#if notice}
      <Alert.Root>
        <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
        <Alert.Description>{notice}</Alert.Description>
      </Alert.Root>
    {/if}

    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <Tabs.Root bind:value={filter}>
      <Tabs.List class="grid w-full grid-cols-2">
        <Tabs.Trigger value="unlinked" class="min-h-10 text-xs">
          Belum Tertaut
        </Tabs.Trigger>
        <Tabs.Trigger value="all" class="min-h-10 text-xs">
          Semua Commit
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>

    {#if loading}
      <div class="space-y-2.5">
        <Skeleton class="h-20 w-full rounded-lg" />
        <Skeleton class="h-20 w-full rounded-lg" />
      </div>
    {:else if commits.length === 0}
      <div class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
        <GitCommitHorizontal class="size-6 text-muted-foreground" strokeWidth={1.75} />
        <p class="text-sm font-medium text-foreground">
          {filter === "unlinked"
            ? "Semua commit sudah tertaut ke pekerjaan"
            : "Belum ada riwayat commit tersimpan"}
        </p>
        <p class="text-xs text-muted-foreground">
          Klik "Tarik Commit Terbaru" untuk mengambil pembaruan dari repositori GitHub proyek.
        </p>
      </div>
    {:else}
      <div class="space-y-2.5">
        {#each commits as commit (commit.id)}
          <div class="rounded-lg border border-border bg-card p-3.5 space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 space-y-1">
                <p class="text-xs font-semibold text-foreground break-words">
                  {commit.title}
                </p>
                <div class="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{commit.author_github_login ?? "Developer"}</span>
                  <span>·</span>
                  <span>{formatRelativeDate(commit.occurred_at)}</span>
                  {#if commit.issue}
                    <Badge variant="secondary" class="h-5 font-mono text-[10px]">
                      TASK-{commit.issue.number}
                    </Badge>
                  {/if}
                </div>
              </div>
              {#if commit.url}
                <a
                  href={commit.url}
                  target="_blank"
                  rel="noreferrer"
                  class="inline-flex shrink-0 items-center gap-1 rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-foreground hover:underline"
                >
                  {commit.external_id.slice(0, 7)}
                  <ExternalLink class="size-3" strokeWidth={1.75} />
                </a>
              {/if}
            </div>

            {#if !commit.issue_id}
              <div class="flex flex-col gap-2 border-t border-border pt-2.5 sm:flex-row sm:items-center">
                <select
                  aria-label={`Pilih isu untuk commit ${commit.external_id.slice(0, 7)}`}
                  value={selectedIssueByCommit[commit.id] ?? ""}
                  onchange={(e) => {
                    selectedIssueByCommit = {
                      ...selectedIssueByCommit,
                      [commit.id]: e.currentTarget.value,
                    };
                  }}
                  class="flex h-10 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="">Pilih pekerjaan untuk ditautkan...</option>
                  {#each issues as issue (issue.id)}
                    <option value={issue.id}>
                      TASK-{issue.number}: {issue.title}
                    </option>
                  {/each}
                </select>
                <div class="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    class="min-h-10 flex-1 sm:flex-none"
                    disabled={!selectedIssueByCommit[commit.id] || busyCommitId !== null}
                    onclick={() => void handleLinkCommit(commit)}
                  >
                    {#if busyCommitId === commit.id}
                      <Loader2 class="size-3.5 animate-spin" strokeWidth={1.75} />
                    {:else}
                      <Link2 class="size-3.5" strokeWidth={1.75} />
                    {/if}
                    Tautkan
                  </Button>
                  <Button
                    size="sm"
                    class="min-h-10 flex-1 sm:flex-none"
                    disabled={busyCommitId !== null}
                    onclick={() => void handleCreateIssue(commit)}
                  >
                    <Plus class="size-3.5" strokeWidth={1.75} />
                    Jadikan Isu
                  </Button>
                </div>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</ResponsiveDialog>
