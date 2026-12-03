<script lang="ts">
  import { Handle, Position } from "@xyflow/svelte";
  import type { TaskNodeData } from "../utils/graph-layout";
  import { formatIssueNumber, STATUS_CONFIG } from "$lib/utils/constants";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface Props {
    data: TaskNodeData;
  }

  let { data }: Props = $props();

  const priorityBorder = $derived.by(() => {
    switch (data.task.priority) {
      case "urgent":
        return "border-l-priority-urgent";
      case "high":
        return "border-l-priority-high";
      case "medium":
        return "border-l-priority-medium";
      default:
        return "border-l-priority-low";
    }
  });

  const statusLabel = $derived(
    STATUS_CONFIG[data.task.status as keyof typeof STATUS_CONFIG]?.label ??
      data.task.status,
  );
</script>

<div
  class={`w-56 rounded-lg border border-border border-l-4 bg-card p-3 text-card-foreground shadow-xs ${priorityBorder} ${
    data.isCritical ? "ring-2 ring-accent" : ""
  }`}
>
  <Handle type="target" position={Position.Left} class="!size-2.5 !bg-primary" />

  <div class="flex items-center justify-between gap-1.5">
    <span class="font-mono text-[11px] font-semibold text-muted-foreground">
      {formatIssueNumber(data.teamSlug, data.task.number)}
    </span>
    {#if data.isCritical}
      <span
        class="rounded px-1.5 py-0.5 text-[10px] font-bold bg-accent text-accent-foreground"
      >
        Kritis
      </span>
    {:else}
      <Badge variant="secondary" class="h-4.5 px-1.5 text-[10px]">
        {statusLabel}
      </Badge>
    {/if}
  </div>

  <p class="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-foreground">
    {data.task.title}
  </p>

  <div class="mt-2 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
    <span>
      {data.task.start_date?.slice(5, 10) ?? "--"} s.d. {data.task.due_date?.slice(5, 10) ?? "--"}
    </span>
    {#if data.task.estimated_hours}
      <span>{data.task.estimated_hours}j</span>
    {/if}
  </div>

  <Handle type="source" position={Position.Right} class="!size-2.5 !bg-primary" />
</div>
