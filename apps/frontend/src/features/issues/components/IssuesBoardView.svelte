<script lang="ts">
  import { Plus } from "@lucide/svelte";
  import type { Issue, IssueStatus } from "$lib/types";
  import { STATUS_CONFIG } from "$lib/utils/constants";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import TaskCard from "./TaskCard.svelte";

  interface Props {
    teamSlug: string;
    columns: IssueStatus[];
    groupedByStatus: Record<IssueStatus, Issue[]>;
    mobileActiveStatus: IssueStatus;
    onSelectMobileStatus: (status: IssueStatus) => void;
    onCreateInStatus: (status: IssueStatus) => void;
    onChangeStatus: (issue: Issue, status: IssueStatus) => void;
    onEdit: (issue: Issue) => void;
    onDelete: (issue: Issue) => void;
    onOpenDev: (issue: Issue) => void;
  }

  let {
    teamSlug,
    columns,
    groupedByStatus,
    mobileActiveStatus,
    onSelectMobileStatus,
    onCreateInStatus,
    onChangeStatus,
    onEdit,
    onDelete,
    onOpenDev,
  }: Props = $props();
</script>

<div class="space-y-4 md:hidden">
  <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
    {#each columns as col (col)}
      <button
        type="button"
        onclick={() => onSelectMobileStatus(col)}
        class={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
          mobileActiveStatus === col
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-muted-foreground hover:bg-secondary"
        }`}
      >
        <span>{STATUS_CONFIG[col].label}</span>
        <span class="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px] tabular-nums">
          {groupedByStatus[col].length}
        </span>
      </button>
    {/each}
  </div>

  {#if groupedByStatus[mobileActiveStatus].length === 0}
    <div class="rounded-xl border border-dashed border-border p-8 text-center">
      <p class="text-sm text-muted-foreground">
        Tidak ada isu di status {STATUS_CONFIG[mobileActiveStatus].label}.
      </p>
      <Button
        variant="outline"
        class="mt-3 min-h-11"
        onclick={() => onCreateInStatus(mobileActiveStatus)}
      >
        <Plus class="size-4" strokeWidth={1.75} />
        Tambah di Status Ini
      </Button>
    </div>
  {:else}
    <div class="space-y-3">
      {#each groupedByStatus[mobileActiveStatus] as issue (issue.id)}
        <TaskCard
          {teamSlug}
          {issue}
          {onChangeStatus}
          {onEdit}
          {onDelete}
          {onOpenDev}
        />
      {/each}
    </div>
  {/if}
</div>

<div class="hidden gap-4 overflow-x-auto pb-4 md:flex">
  {#each columns as col (col)}
    {@const items = groupedByStatus[col]}
    <section class="flex w-72 shrink-0 flex-col rounded-xl border border-border bg-secondary/35 p-3">
      <header class="mb-3 flex items-center justify-between gap-2 px-1">
        <div class="flex items-center gap-2 min-w-0">
          <h2 class="truncate text-xs font-semibold uppercase tracking-wider text-foreground">
            {STATUS_CONFIG[col].label}
          </h2>
          <Badge variant="secondary" class="h-5 px-1.5 text-[11px] tabular-nums">
            {items.length}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          class="size-7 text-muted-foreground hover:text-foreground"
          aria-label={`Tambah isu ke ${STATUS_CONFIG[col].label}`}
          onclick={() => onCreateInStatus(col)}
        >
          <Plus class="size-4" strokeWidth={1.75} />
        </Button>
      </header>

      <div class="flex flex-1 flex-col gap-2.5">
        {#each items as issue (issue.id)}
          <TaskCard
            {teamSlug}
            {issue}
            {onChangeStatus}
            {onEdit}
            {onDelete}
            {onOpenDev}
          />
        {/each}
      </div>
    </section>
  {/each}
</div>
