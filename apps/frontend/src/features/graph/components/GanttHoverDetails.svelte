<script lang="ts">
  import { Calendar, Clock, GitBranch } from "@lucide/svelte";
  import type { GanttBarItem } from "../utils/gantt-geometry";
  import {
    formatIssueNumber,
    getInitials,
    PRIORITY_CONFIG,
    STATUS_CONFIG,
  } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Progress } from "$lib/components/ui/progress/index.js";

  interface Props {
    teamSlug: string;
    bar: GanttBarItem;
  }

  let { teamSlug, bar }: Props = $props();

  const statusMeta = $derived(
    STATUS_CONFIG[bar.task.status as keyof typeof STATUS_CONFIG],
  );
  const priorityMeta = $derived(
    PRIORITY_CONFIG[bar.task.priority as keyof typeof PRIORITY_CONFIG],
  );

  function formatShortDate(ms: number): string {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
</script>

<div class="space-y-3 text-left">
  <div class="space-y-1">
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="font-mono text-[11px] font-semibold text-muted-foreground">
        {formatIssueNumber(teamSlug, bar.task.number)}
      </span>
      <Badge variant="secondary" class="h-5 px-1.5 text-[10px]">
        {statusMeta?.label ?? bar.task.status}
      </Badge>
      {#if bar.isCritical}
        <Badge class="h-5 px-1.5 text-[10px] bg-accent text-accent-foreground font-semibold">
          Jalur Kritis
        </Badge>
      {/if}
    </div>
    <p class="text-sm font-semibold leading-snug text-foreground">
      {bar.task.title}
    </p>
  </div>

  <div class="space-y-1.5">
    <div class="flex items-center justify-between text-xs">
      <span class="text-muted-foreground">Progres Status</span>
      <span class="font-mono font-semibold tabular-nums text-foreground">
        {bar.progress}%
      </span>
    </div>
    <Progress value={bar.progress} class="h-1.5" />
  </div>

  <div class="grid grid-cols-2 gap-2 rounded-lg border border-border bg-secondary/40 p-2.5 text-xs">
    <div class="space-y-0.5">
      <p class="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Calendar class="size-3" strokeWidth={1.75} />
        Jadwal
      </p>
      <p class="font-medium tabular-nums text-foreground">
        {formatShortDate(bar.startMs)}
      </p>
      <p class="text-[11px] tabular-nums text-muted-foreground">
        s.d. {formatShortDate(bar.endMs - 86_400_000)}
      </p>
    </div>

    <div class="space-y-0.5">
      <p class="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Clock class="size-3" strokeWidth={1.75} />
        Durasi & Beban
      </p>
      <p class="font-medium tabular-nums text-foreground">
        {bar.durationDays} hari
      </p>
      <p class="text-[11px] tabular-nums text-muted-foreground">
        {bar.task.estimated_hours ? `${bar.task.estimated_hours} jam` : priorityMeta?.label ?? bar.task.priority}
      </p>
    </div>
  </div>

  <div class="flex items-center justify-between border-t border-border pt-2.5">
    {#if bar.task.assignee}
      <div class="flex items-center gap-2 min-w-0">
        <Avatar.Root class="size-6">
          {#if bar.task.assignee.avatar}
            <Avatar.Image src={bar.task.assignee.avatar} alt={bar.task.assignee.name} />
          {/if}
          <Avatar.Fallback class="bg-primary/15 text-primary text-[10px] font-semibold">
            {bar.task.assignee.initials || getInitials(bar.task.assignee.name)}
          </Avatar.Fallback>
        </Avatar.Root>
        <span class="truncate text-xs font-medium text-foreground">
          {bar.task.assignee.name}
        </span>
      </div>
    {:else}
      <span class="text-xs text-muted-foreground">Belum ditugaskan</span>
    {/if}

    <span class="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
      <GitBranch class="size-3" strokeWidth={1.75} />
      Klik ubah jadwal
    </span>
  </div>
</div>
