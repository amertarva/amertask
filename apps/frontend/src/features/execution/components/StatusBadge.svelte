<script lang="ts">
  import type { IssueStatus } from "$lib/types";
  import { STATUS_CONFIG } from "$lib/utils/constants";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface Props {
    status: IssueStatus;
  }

  let { status }: Props = $props();

  const meta = $derived(STATUS_CONFIG[status]);
  const Icon = $derived(meta?.icon);

  const badgeTone = $derived.by(() => {
    switch (status) {
      case "done":
        return "border-status-done/35 bg-status-done/12 text-status-done";
      case "in_progress":
        return "border-status-in-progress/35 bg-status-in-progress/12 text-status-in-progress";
      case "in_review":
        return "border-status-in-review/35 bg-status-in-review/12 text-status-in-review";
      case "bug":
        return "border-status-bug/40 bg-status-bug/12 text-status-bug";
      case "cancelled":
        return "border-border bg-muted text-muted-foreground";
      default:
        return "border-border bg-secondary text-foreground";
    }
  });
</script>

<Badge variant="outline" class={`gap-1 font-medium ${badgeTone}`}>
  {#if Icon}
    <Icon class="size-3" strokeWidth={1.75} />
  {/if}
  <span>{meta?.label ?? status}</span>
</Badge>
