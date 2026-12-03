import { schedulingApi } from "$lib/api";
import type { GraphEdge, GraphNode } from "$lib/types";

export class GraphController {
  nodes = $state<GraphNode[]>([]);
  edges = $state<GraphEdge[]>([]);
  criticalIds = $state<string[]>([]);
  loading = $state(true);
  error = $state<string | null>(null);

  async load(teamSlug: string, nextCriticalIds?: string[]): Promise<void> {
    this.loading = this.nodes.length === 0;
    this.error = null;
    try {
      const data = await schedulingApi.getGraph(teamSlug);
      this.nodes = data.nodes;
      this.edges = data.edges;
      if (nextCriticalIds) {
        this.criticalIds = nextCriticalIds;
      }
    } catch (err) {
      this.error =
        err instanceof Error
          ? err.message
          : "Gagal memuat data grafik ketergantungan.";
    } finally {
      this.loading = false;
    }
  }

  async addDependency(
    teamSlug: string,
    payload: { issueId: string; dependsOnId: string; lagDays?: number },
  ): Promise<void> {
    await schedulingApi.addDependency(teamSlug, payload);
    await this.load(teamSlug);
  }

  async removeDependency(
    teamSlug: string,
    payload: { issueId: string; dependsOnId: string },
  ): Promise<void> {
    await schedulingApi.removeDependency(teamSlug, payload);
    await this.load(teamSlug);
  }

  async reschedule(
    teamSlug: string,
    payload: { taskId: string; startDate: string; dueDate: string },
  ): Promise<void> {
    const output = await schedulingApi.reschedule(teamSlug, payload);
    await this.load(teamSlug, output.criticalPath);
  }
}
