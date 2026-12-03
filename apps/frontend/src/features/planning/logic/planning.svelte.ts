import { planningApi, teamsApi } from "$lib/api";
import type {
  CreatePlanningPayload,
  StandalonePlanning,
  TeamMember,
} from "$lib/types";
import { calculateProgress, type ProgressResult } from "$lib/utils/progress";

export function getPlanningStatusLabel(
  status: StandalonePlanning["status"],
): string {
  const map: Record<StandalonePlanning["status"], string> = {
    planned: "Direncanakan",
    in_execution: "Berjalan",
    completed: "Selesai",
    cancelled: "Dibatalkan",
  };
  return map[status] ?? status;
}

export class PlanningController {
  plannings = $state<StandalonePlanning[]>([]);
  members = $state<TeamMember[]>([]);
  loading = $state(true);
  error = $state<string | null>(null);

  get progress(): ProgressResult {
    return calculateProgress(
      this.plannings.map((item) => ({
        id: item.id,
        status:
          item.status === "in_execution"
            ? "in_execution"
            : item.status === "completed"
              ? "done"
              : item.status === "cancelled"
                ? "cancelled"
                : "todo",
        startDate: item.start_date ?? null,
        dueDate: item.due_date ?? null,
        estimatedHours: item.estimated_hours,
      })),
    );
  }

  async load(teamSlug: string): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [planRes, membersRes] = await Promise.all([
        planningApi.listPlannings(teamSlug, { limit: 100 }),
        teamsApi.getMembers(teamSlug).catch(() => ({ members: [] })),
      ]);
      this.plannings = planRes.plannings;
      this.members = membersRes.members;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat daftar planning.";
    } finally {
      this.loading = false;
    }
  }

  async save(
    teamSlug: string,
    payload: CreatePlanningPayload,
    editingId?: string,
  ): Promise<void> {
    if (editingId) {
      const updated = await planningApi.updatePlanning(teamSlug, editingId, payload);
      this.plannings = this.plannings.map((item) =>
        item.id === editingId ? updated : item,
      );
    } else {
      const created = await planningApi.createPlanning(teamSlug, payload);
      this.plannings = [created, ...this.plannings];
    }
  }

  async promote(teamSlug: string, planningId: string): Promise<{ title: string; number: number }> {
    const res = await planningApi.promotePlanningToExecution(teamSlug, planningId);
    this.plannings = this.plannings.map((item) =>
      item.id === planningId
        ? { ...item, ...res.issue.planning, status: "in_execution" }
        : item,
    );
    return { title: res.issue.title, number: res.issue.number };
  }

  async remove(teamSlug: string, planningId: string): Promise<void> {
    await planningApi.deleteStandalonePlanning(teamSlug, planningId);
    this.plannings = this.plannings.filter((item) => item.id !== planningId);
  }
}
