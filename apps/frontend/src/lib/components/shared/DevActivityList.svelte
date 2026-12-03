<script lang="ts">
  import {
    Check,
    Clock,
    Copy,
    ExternalLink,
    GitBranch,
    GitCommitHorizontal,
    GitPullRequest,
    MessageSquare,
  } from "@lucide/svelte";
  import type { IssueDevelopmentPanelData } from "$lib/types";
  import { formatRelativeDate } from "$lib/utils/constants";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    data: IssueDevelopmentPanelData;
  }

  let { data }: Props = $props();

  let activeTab = $state<"commits" | "branches" | "prs">("commits");
  let copiedKey = $state<string | null>(null);

  const branchCmd = $derived(`git checkout -b feat/${data.taskCode.toLowerCase()}`);
  const commitExample = $derived(`${data.taskCode} deskripsi perubahan #in-review #time 1h`);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      copiedKey = key;
      setTimeout(() => {
        if (copiedKey === key) copiedKey = null;
      }, 1800);
    } catch {
      copiedKey = null;
    }
  }

  function prBadgeVariant(state: string): "default" | "secondary" | "outline" {
    if (state === "merged") return "default";
    if (state === "open") return "secondary";
    return "outline";
  }
</script>

<div class="space-y-4">
  <div class="rounded-lg border border-border bg-secondary/25 p-3.5 space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs font-semibold text-foreground">
        Kode Tugas Git: <span class="font-mono text-primary">{data.taskCode}</span>
        <span class="font-normal text-muted-foreground">({data.issueKey})</span>
      </p>
      <Button
        variant="outline"
        size="sm"
        class="h-8 text-xs"
        onclick={() => void copyText("code", data.taskCode)}
      >
        {#if copiedKey === "code"}
          <Check class="size-3.5 text-primary" strokeWidth={1.75} />
          Tersalin
        {:else}
          <Copy class="size-3.5" strokeWidth={1.75} />
          Salin Kode
        {/if}
      </Button>
    </div>

    <div class="grid gap-2 sm:grid-cols-2">
      <button
        type="button"
        onclick={() => void copyText("branch", branchCmd)}
        class="flex min-h-10 items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
      >
        <span class="truncate font-mono">{branchCmd}</span>
        {#if copiedKey === "branch"}
          <Check class="size-3.5 shrink-0 text-primary" strokeWidth={1.75} />
        {:else}
          <Copy class="size-3.5 shrink-0" strokeWidth={1.75} />
        {/if}
      </button>

      <button
        type="button"
        onclick={() => void copyText("commit", commitExample)}
        class="flex min-h-10 items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
      >
        <span class="truncate font-mono">{commitExample}</span>
        {#if copiedKey === "commit"}
          <Check class="size-3.5 shrink-0 text-primary" strokeWidth={1.75} />
        {:else}
          <Copy class="size-3.5 shrink-0" strokeWidth={1.75} />
        {/if}
      </button>
    </div>
  </div>

  <Tabs.Root bind:value={activeTab}>
    <Tabs.List class="grid w-full grid-cols-3">
      <Tabs.Trigger value="commits" class="min-h-10 gap-1.5 text-xs">
        <GitCommitHorizontal class="size-3.5" strokeWidth={1.75} />
        Commits ({data.commits.length})
      </Tabs.Trigger>
      <Tabs.Trigger value="branches" class="min-h-10 gap-1.5 text-xs">
        <GitBranch class="size-3.5" strokeWidth={1.75} />
        Branch ({data.branches.length})
      </Tabs.Trigger>
      <Tabs.Trigger value="prs" class="min-h-10 gap-1.5 text-xs">
        <GitPullRequest class="size-3.5" strokeWidth={1.75} />
        PR ({data.pullRequests.length})
      </Tabs.Trigger>
    </Tabs.List>

    <Tabs.Content value="commits" class="mt-3 space-y-2.5">
      {#if data.commits.length === 0}
        <div class="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Belum ada commit tertaut. Sertakan <span class="font-mono text-foreground">{data.taskCode}</span> di pesan commit Anda.
        </div>
      {:else}
        {#each data.commits as commit (commit.id)}
          <div class="rounded-lg border border-border bg-card p-3 space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <p class="min-w-0 text-xs font-semibold leading-snug text-foreground break-words">
                {commit.title}
              </p>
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

            {#if commit.metadata?.comment}
              <p class="flex items-start gap-1.5 rounded bg-secondary/40 px-2 py-1 text-[11px] text-foreground">
                <MessageSquare class="mt-0.5 size-3 shrink-0 text-primary" strokeWidth={1.75} />
                <span>{commit.metadata.comment}</span>
              </p>
            {/if}

            <div class="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span>{commit.author_github_login ?? "Developer"}</span>
              {#if commit.branch_name}
                <Badge variant="outline" class="h-5 font-mono text-[10px]">
                  {commit.branch_name}
                </Badge>
              {/if}
              {#if commit.logged_hours && commit.logged_hours > 0}
                <Badge variant="secondary" class="h-5 gap-1 text-[10px]">
                  <Clock class="size-2.5" strokeWidth={1.75} />
                  +{commit.logged_hours}j
                </Badge>
              {/if}
              <span class="ml-auto">{formatRelativeDate(commit.occurred_at)}</span>
            </div>
          </div>
        {/each}
      {/if}
    </Tabs.Content>

    <Tabs.Content value="branches" class="mt-3 space-y-2.5">
      {#if data.branches.length === 0}
        <div class="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Belum ada branch terkait. Gunakan nama seperti <span class="font-mono text-foreground">feat/{data.taskCode.toLowerCase()}</span>.
        </div>
      {:else}
        {#each data.branches as branch (branch.id)}
          <div class="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
            <div class="min-w-0">
              <p class="truncate font-mono text-xs font-medium text-foreground">{branch.title}</p>
              <p class="text-[11px] text-muted-foreground">
                {branch.author_github_login ?? "Developer"} · {formatRelativeDate(branch.occurred_at)}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <Badge variant={branch.state === "active" ? "secondary" : "outline"} class="text-[10px] capitalize">
                {branch.state === "active" ? "Aktif" : "Dihapus"}
              </Badge>
              {#if branch.url}
                <a href={branch.url} target="_blank" rel="noreferrer" aria-label={`Buka branch ${branch.title}`} class="text-muted-foreground hover:text-foreground">
                  <ExternalLink class="size-3.5" strokeWidth={1.75} />
                </a>
              {/if}
            </div>
          </div>
        {/each}
      {/if}
    </Tabs.Content>

    <Tabs.Content value="prs" class="mt-3 space-y-2.5">
      {#if data.pullRequests.length === 0}
        <div class="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Belum ada Pull Request terkait <span class="font-mono text-foreground">{data.taskCode}</span>.
        </div>
      {:else}
        {#each data.pullRequests as pr (pr.id)}
          <div class="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-3">
            <div class="min-w-0 space-y-1">
              <p class="text-xs font-semibold text-foreground break-words">{pr.title}</p>
              <p class="text-[11px] text-muted-foreground">
                {pr.author_github_login ?? "Developer"} · {formatRelativeDate(pr.occurred_at)}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <Badge variant={prBadgeVariant(pr.state)} class="text-[10px] uppercase">
                {pr.state}
              </Badge>
              {#if pr.url}
                <a href={pr.url} target="_blank" rel="noreferrer" aria-label={`Buka PR ${pr.title}`} class="text-muted-foreground hover:text-foreground">
                  <ExternalLink class="size-3.5" strokeWidth={1.75} />
                </a>
              {/if}
            </div>
          </div>
        {/each}
      {/if}
    </Tabs.Content>
  </Tabs.Root>
</div>
