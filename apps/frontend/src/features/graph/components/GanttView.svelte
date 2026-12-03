<script lang="ts">
  import { toPng } from "html-to-image";
  import { CalendarClock, Loader2 } from "@lucide/svelte";
  import type { GraphEdge, GraphNode } from "$lib/types";
  import { formatIssueNumber } from "$lib/utils/constants";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { computeCriticalPathIds } from "../utils/graph-layout";
  import { buildGanttTimeline, type GanttScale } from "../utils/gantt-geometry";
  import GanttToolbar from "./GanttToolbar.svelte";
  import GanttTimelineGrid from "./GanttTimelineGrid.svelte";

  interface Props {
    teamSlug: string;
    graphNodes: GraphNode[];
    graphEdges: GraphEdge[];
    criticalIds: string[];
    onReschedule: (payload: {
      taskId: string;
      startDate: string;
      dueDate: string;
    }) => Promise<void>;
  }

  let {
    teamSlug,
    graphNodes,
    graphEdges,
    criticalIds,
    onReschedule,
  }: Props = $props();

  let scale = $state<GanttScale>("day");
  let criticalOnly = $state(false);
  let showConnectors = $state(true);
  let statusFilter = $state("all");
  let exportingPng = $state(false);
  let chartEl = $state<HTMLDivElement | null>(null);
  let scrollEl = $state<HTMLDivElement | null>(null);

  let selectedTask = $state<GraphNode | null>(null);
  let detailOpen = $state(false);
  let startDate = $state("");
  let dueDate = $state("");
  let rescheduling = $state(false);

  const criticalSet = $derived(
    criticalIds.length > 0
      ? new Set(criticalIds)
      : computeCriticalPathIds(graphNodes, graphEdges),
  );

  const filteredTasks = $derived.by(() =>
    graphNodes.filter((item) => {
      if (criticalOnly && !criticalSet.has(item.id)) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      return true;
    }),
  );

  const timeline = $derived(
    buildGanttTimeline(filteredTasks, graphEdges, criticalSet, scale),
  );

  const summary = $derived.by(() => {
    const total = timeline.bars.length;
    const critical = timeline.bars.filter((b) => b.isCritical).length;
    const done = timeline.bars.filter((b) => b.task.status === "done").length;
    const avgProgress =
      total > 0
        ? Math.round(timeline.bars.reduce((acc, b) => acc + b.progress, 0) / total)
        : 0;
    return { total, critical, done, avgProgress };
  });

  function scrollToToday() {
    if (!scrollEl || timeline.todayOffsetPx === null) return;
    const targetLeft = Math.max(0, timeline.todayOffsetPx - scrollEl.clientWidth / 3);
    scrollEl.scrollTo({ left: targetLeft, behavior: "smooth" });
  }

  function openTaskDrawer(task: GraphNode) {
    selectedTask = task;
    startDate = task.start_date ? task.start_date.slice(0, 10) : "";
    dueDate = task.due_date ? task.due_date.slice(0, 10) : "";
    detailOpen = true;
  }

  async function handleExportPng() {
    if (!chartEl) return;
    exportingPng = true;
    try {
      const dataUrl = await toPng(chartEl, { cacheBust: true, pixelRatio: 2 });
      const link = document.createElement("a");
      link.download = `gantt-${teamSlug.toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      exportingPng = false;
    }
  }

  async function handleRescheduleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!selectedTask || !startDate || !dueDate) return;
    rescheduling = true;
    try {
      await onReschedule({ taskId: selectedTask.id, startDate, dueDate });
      detailOpen = false;
    } finally {
      rescheduling = false;
    }
  }
</script>

<div class="space-y-4">
  <GanttToolbar
    {summary}
    {scale}
    bind:statusFilter
    bind:criticalOnly
    bind:showConnectors
    hasToday={timeline.todayOffsetPx !== null}
    {exportingPng}
    canExport={timeline.bars.length > 0}
    onScaleChange={(next) => (scale = next)}
    onScrollToday={scrollToToday}
    onExportPng={handleExportPng}
  />

  <div
    bind:this={chartEl}
    class="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
  >
    <GanttTimelineGrid
      {teamSlug}
      {timeline}
      {showConnectors}
      bind:scrollEl
      onSelectTask={openTaskDrawer}
    />
  </div>
</div>

<ResponsiveDialog
  bind:open={detailOpen}
  title={selectedTask
    ? `${formatIssueNumber(teamSlug, selectedTask.number)} ${selectedTask.title}`
    : "Detail Jadwal"}
  description="Sesuaikan tanggal mulai dan tenggat untuk memperbarui linimasa dan lintasan kritis proyek."
>
  {#if selectedTask}
    <form id="gantt-reschedule-form" class="space-y-4" onsubmit={handleRescheduleSubmit}>
      <div class="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" class="uppercase">{selectedTask.status}</Badge>
        {#if criticalSet.has(selectedTask.id)}
          <Badge class="bg-accent text-accent-foreground font-semibold">Jalur Kritis</Badge>
        {/if}
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label for="gantt-start">Tanggal Mulai</Label>
          <Input id="gantt-start" type="date" class="h-11" bind:value={startDate} required />
        </div>
        <div class="space-y-1.5">
          <Label for="gantt-due">Tanggal Tenggat</Label>
          <Input id="gantt-due" type="date" class="h-11" bind:value={dueDate} required />
        </div>
      </div>

      <Button type="submit" class="min-h-11 w-full" disabled={rescheduling}>
        {#if rescheduling}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan Jadwal...
        {:else}
          <CalendarClock class="size-4" strokeWidth={1.75} />
          Perbarui Jadwal (CPM)
        {/if}
      </Button>
    </form>
  {/if}
</ResponsiveDialog>
