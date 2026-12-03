<script lang="ts">
  import {
    Background,
    Controls,
    MiniMap,
    SvelteFlow,
    type Connection,
    type Edge,
    type Node,
  } from "@xyflow/svelte";
  import "@xyflow/svelte/dist/style.css";
  import { AlertCircle, Plus } from "@lucide/svelte";
  import { themeState } from "$lib/state/theme.svelte";
  import type { GraphEdge, GraphNode } from "$lib/types";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { buildFlowElements, type TaskNodeData } from "../utils/graph-layout";
  import TaskGraphNode from "./TaskGraphNode.svelte";
  import GraphModals from "./GraphModals.svelte";

  interface Props {
    teamSlug: string;
    graphNodes: GraphNode[];
    graphEdges: GraphEdge[];
    criticalIds: string[];
    onAddDependency: (payload: {
      dependsOnId: string;
      issueId: string;
      lagDays?: number;
    }) => Promise<void>;
    onRemoveDependency: (issueId: string, dependsOnId: string) => Promise<void>;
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
    onAddDependency,
    onRemoveDependency,
    onReschedule,
  }: Props = $props();

  const nodeTypes = { taskNode: TaskGraphNode };

  // Use $state.raw so SvelteFlow node/edge arrays avoid deep proxy overhead
  let nodes = $state.raw<Node<TaskNodeData>[]>([]);
  let edges = $state.raw<Edge[]>([]);

  let selectedTask = $state<GraphNode | null>(null);
  let detailOpen = $state(false);
  let addDepOpen = $state(false);
  let connectError = $state<string | null>(null);

  $effect(() => {
    const built = buildFlowElements(graphNodes, graphEdges, teamSlug, criticalIds);
    nodes = built.nodes;
    edges = built.edges;
  });

  function handleNodeClick(event: { node: Node }) {
    const data = event.node.data as TaskNodeData | undefined;
    if (data?.task) {
      selectedTask = data.task;
      detailOpen = true;
    }
  }

  async function handleConnect(connection: Connection) {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return;
    }
    connectError = null;
    try {
      await onAddDependency({
        dependsOnId: connection.source,
        issueId: connection.target,
      });
    } catch (err) {
      connectError =
        err instanceof Error ? err.message : "Gagal menambahkan dependensi.";
    }
  }
</script>

<div class="space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex items-center gap-3 text-xs text-muted-foreground">
      <span class="inline-flex items-center gap-1.5">
        <span class="size-2.5 rounded-full bg-accent"></span>
        Jalur Kritis
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="size-2.5 rounded-full bg-primary"></span>
        Normal
      </span>
    </div>

    <Button
      variant="outline"
      size="sm"
      class="min-h-11 sm:min-h-9"
      onclick={() => (addDepOpen = true)}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Dependensi
    </Button>
  </div>

  {#if connectError}
    <Alert.Root variant="destructive">
      <AlertCircle class="size-4" strokeWidth={1.75} />
      <Alert.Description>{connectError}</Alert.Description>
    </Alert.Root>
  {/if}

  <div
    class="h-[calc(100dvh-16rem)] min-h-[380px] w-full overflow-hidden rounded-xl border border-border bg-card md:h-[calc(100dvh-14rem)]"
  >
    <SvelteFlow
      bind:nodes
      bind:edges
      {nodeTypes}
      class={themeState.resolvedMode}
      fitView
      onconnect={handleConnect}
      onnodeclick={handleNodeClick}
    >
      <Background />
      <Controls />
      <MiniMap class="hidden md:block" />
    </SvelteFlow>
  </div>
</div>

<GraphModals
  {teamSlug}
  {graphNodes}
  {graphEdges}
  bind:addDepOpen
  bind:detailOpen
  {selectedTask}
  {onAddDependency}
  {onRemoveDependency}
  {onReschedule}
/>
