<script lang="ts">
  import { GanttChart, GitBranch } from "@lucide/svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { GraphController } from "./logic/graph.svelte";
  import TaskDependencyGraph from "./components/TaskDependencyGraph.svelte";
  import GanttView from "./components/GanttView.svelte";

  interface Props {
    teamSlug: string;
    initialTab?: "graph" | "gantt";
  }

  let { teamSlug, initialTab = "graph" }: Props = $props();

  const controller = new GraphController();
  let activeTab = $state<"graph" | "gantt">("graph");

  $effect(() => {
    activeTab = initialTab;
  });

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
  });
</script>

<PageHeader
  eyebrow={`Penjadwalan ${teamSlug}`}
  title={activeTab === "gantt" ? "Gantt Chart" : "Dependency Graph"}
  description="Petakan ketergantungan antar tugas, pantau lintasan kritis (CPM), dan ekspor linimasa proyek."
>
  {#snippet actions()}
    <Tabs.Root bind:value={activeTab}>
      <Tabs.List>
        <Tabs.Trigger value="graph" class="min-h-10 gap-1.5">
          <GitBranch class="size-4" strokeWidth={1.75} />
          Graph
        </Tabs.Trigger>
        <Tabs.Trigger value="gantt" class="min-h-10 gap-1.5">
          <GanttChart class="size-4" strokeWidth={1.75} />
          Gantt
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
  {/snippet}
</PageHeader>

<DataStateGuard
  loading={controller.loading}
  error={controller.error}
  empty={controller.nodes.length === 0}
  onRetry={() => void controller.load(teamSlug)}
  emptyIcon={GitBranch}
  emptyTitle="Belum ada tugas terjadwal"
  emptyDescription="Tambahkan tugas di Planning atau Issues lengkap dengan tanggal agar tampil di Dependency Graph dan Gantt Chart."
>
  {#if activeTab === "graph"}
    <TaskDependencyGraph
      {teamSlug}
      graphNodes={controller.nodes}
      graphEdges={controller.edges}
      criticalIds={controller.criticalIds}
      onAddDependency={(p) => controller.addDependency(teamSlug, p)}
      onRemoveDependency={(issueId, dependsOnId) =>
        controller.removeDependency(teamSlug, { issueId, dependsOnId })}
      onReschedule={(p) => controller.reschedule(teamSlug, p)}
    />
  {:else}
    <GanttView
      {teamSlug}
      graphNodes={controller.nodes}
      graphEdges={controller.edges}
      criticalIds={controller.criticalIds}
      onReschedule={(p) => controller.reschedule(teamSlug, p)}
    />
  {/if}
</DataStateGuard>
