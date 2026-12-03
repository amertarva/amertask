import type { Edge, Node } from "@xyflow/svelte";
import type { GraphEdge, GraphNode } from "$lib/types";

export interface TaskNodeData extends Record<string, unknown> {
  task: GraphNode;
  teamSlug: string;
  isCritical: boolean;
}

export function computeCriticalPathIds(
  nodes: GraphNode[],
  edges: GraphEdge[],
): Set<string> {
  if (nodes.length === 0) return new Set();
  const children = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const n of nodes) {
    children.set(n.id, []);
    inDegree.set(n.id, 0);
  }

  for (const e of edges) {
    if (!children.has(e.depends_on) || !inDegree.has(e.issue_id)) continue;
    children.get(e.depends_on)!.push(e.issue_id);
    inDegree.set(e.issue_id, (inDegree.get(e.issue_id) ?? 0) + 1);
  }

  const durationById = new Map<string, number>();
  for (const n of nodes) {
    let days = Math.max(1, Math.ceil((n.estimated_hours || 8) / 8));
    if (n.start_date && n.due_date) {
      const diff = Math.ceil(
        (new Date(n.due_date).getTime() - new Date(n.start_date).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      days = Math.max(1, diff);
    }
    durationById.set(n.id, days);
  }

  // Topological order (Kahn)
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topo: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    topo.push(id);
    for (const next of children.get(id) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  for (const id of topo) {
    dist.set(id, durationById.get(id) ?? 1);
    prev.set(id, null);
  }

  for (const id of topo) {
    const base = dist.get(id) ?? 1;
    for (const next of children.get(id) ?? []) {
      const cand = base + (durationById.get(next) ?? 1);
      if (cand > (dist.get(next) ?? 0)) {
        dist.set(next, cand);
        prev.set(next, id);
      }
    }
  }

  if (edges.length === 0) return new Set();

  let endId: string | null = null;
  let maxDist = -1;
  for (const [id, d] of dist.entries()) {
    if (d > maxDist) {
      maxDist = d;
      endId = id;
    }
  }

  const critical = new Set<string>();
  let cur = endId;
  while (cur) {
    critical.add(cur);
    cur = prev.get(cur) ?? null;
  }
  return critical;
}

export function buildFlowElements(
  graphNodes: GraphNode[],
  graphEdges: GraphEdge[],
  teamSlug: string,
  explicitCriticalIds?: string[],
): { nodes: Node<TaskNodeData>[]; edges: Edge[]; criticalSet: Set<string> } {
  const criticalSet =
    explicitCriticalIds && explicitCriticalIds.length > 0
      ? new Set(explicitCriticalIds)
      : computeCriticalPathIds(graphNodes, graphEdges);

  const layer = new Map<string, number>();
  for (const n of graphNodes) layer.set(n.id, 0);

  // Relax longest path depth up to N iterations
  for (let i = 0; i < graphNodes.length; i++) {
    let changed = false;
    for (const e of graphEdges) {
      const srcLayer = layer.get(e.depends_on);
      const dstLayer = layer.get(e.issue_id);
      if (srcLayer !== undefined && dstLayer !== undefined && dstLayer <= srcLayer) {
        layer.set(e.issue_id, srcLayer + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const rowsByLayer = new Map<number, GraphNode[]>();
  for (const n of graphNodes) {
    const col = layer.get(n.id) ?? 0;
    if (!rowsByLayer.has(col)) rowsByLayer.set(col, []);
    rowsByLayer.get(col)!.push(n);
  }

  const nodes: Node<TaskNodeData>[] = [];
  for (const [col, list] of rowsByLayer.entries()) {
    list.forEach((task, rowIdx) => {
      nodes.push({
        id: task.id,
        type: "taskNode",
        position: { x: col * 290, y: rowIdx * 135 },
        data: {
          task,
          teamSlug,
          isCritical: criticalSet.has(task.id),
        },
      });
    });
  }

  const edges: Edge[] = graphEdges.map((e) => {
    const isCriticalEdge =
      criticalSet.has(e.depends_on) && criticalSet.has(e.issue_id);
    return {
      id: `${e.depends_on}->${e.issue_id}`,
      source: e.depends_on,
      target: e.issue_id,
      animated: isCriticalEdge,
      style: isCriticalEdge
        ? "stroke: var(--accent); stroke-width: 2.5px;"
        : "stroke: var(--muted-foreground); stroke-width: 1.5px;",
    };
  });

  return { nodes, edges, criticalSet };
}
