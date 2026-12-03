<script lang="ts">
  import { GitBranch, MoreHorizontal, Pencil, Trash2 } from "@lucide/svelte";
  import type { Issue, IssueStatus } from "$lib/types";
  import {
    formatIssueNumber,
    getInitials,
    PRIORITY_CONFIG,
    STATUS_CONFIG,
  } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface Props {
    teamSlug: string;
    issue: Issue;
    onChangeStatus: (issue: Issue, status: IssueStatus) => void;
    onEdit: (issue: Issue) => void;
    onDelete: (issue: Issue) => void;
    onOpenDev?: (issue: Issue) => void;
  }

  let { teamSlug, issue, onChangeStatus, onEdit, onDelete, onOpenDev }: Props =
    $props();

  const statuses: IssueStatus[] = [
    "backlog",
    "todo",
    "in_progress",
    "in_review",
    "bug",
    "done",
  ];

  const prioMeta = $derived(PRIORITY_CONFIG[issue.priority]);
</script>

<article
  class="rounded-xl border border-border bg-card p-3.5 shadow-2xs transition-colors hover:border-primary/40 space-y-2.5"
>
  <div class="flex items-start justify-between gap-2">
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="font-mono text-xs text-muted-foreground">
        {formatIssueNumber(teamSlug, issue.number)}
      </span>
      <Badge variant="outline" class="h-5 px-1.5 text-[10px]">
        {prioMeta?.label ?? issue.priority}
      </Badge>
    </div>

    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            aria-label={`Aksi untuk ${issue.title}`}
            class="-mt-1.5 -mr-1.5 flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground md:size-8"
          >
            <MoreHorizontal class="size-4" strokeWidth={1.75} />
          </button>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" class="w-48">
        <DropdownMenu.Label>Pindah Status</DropdownMenu.Label>
        {#each statuses as st (st)}
          {#if st !== issue.status}
            <DropdownMenu.Item onclick={() => onChangeStatus(issue, st)}>
              {STATUS_CONFIG[st].label}
            </DropdownMenu.Item>
          {/if}
        {/each}
        <DropdownMenu.Separator />
        {#if onOpenDev}
          <DropdownMenu.Item onclick={() => onOpenDev(issue)}>
            <GitBranch class="mr-2 size-3.5" strokeWidth={1.75} />
            Panel Development Git
          </DropdownMenu.Item>
        {/if}
        <DropdownMenu.Item onclick={() => onEdit(issue)}>
          <Pencil class="mr-2 size-3.5" strokeWidth={1.75} />
          Edit Isu
        </DropdownMenu.Item>
        <DropdownMenu.Item class="text-destructive" onclick={() => onDelete(issue)}>
          <Trash2 class="mr-2 size-3.5" strokeWidth={1.75} />
          Hapus Isu
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  </div>

  <h3 class="text-sm font-semibold leading-snug text-foreground">
    {issue.title}
  </h3>

  {#if issue.labels && issue.labels.length > 0}
    <div class="flex flex-wrap gap-1">
      {#each issue.labels.slice(0, 3) as label (label)}
        <Badge variant="secondary" class="h-5 px-1.5 text-[10px]">
          {label}
        </Badge>
      {/each}
    </div>
  {/if}

  <div class="flex items-center justify-between pt-1">
    {#if issue.assignee}
      <div class="flex items-center gap-1.5 min-w-0">
        <Avatar.Root class="size-6">
          {#if issue.assignee.avatar}
            <Avatar.Image src={issue.assignee.avatar} alt={issue.assignee.name} />
          {/if}
          <Avatar.Fallback class="bg-primary/15 text-primary text-[10px] font-semibold">
            {issue.assignee.initials || getInitials(issue.assignee.name)}
          </Avatar.Fallback>
        </Avatar.Root>
        <span class="truncate text-xs text-muted-foreground">
          {issue.assignee.name}
        </span>
      </div>
    {:else}
      <span class="text-xs text-muted-foreground">Belum ditugaskan</span>
    {/if}
  </div>
</article>
