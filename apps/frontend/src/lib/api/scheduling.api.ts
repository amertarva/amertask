import { apiClient } from "./http";
import type { GraphEdge, GraphNode, ScheduleOutput } from "$lib/types";

export const schedulingApi = {
  getGraph: (
    teamSlug: string,
  ): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> =>
    apiClient(`/teams/${teamSlug}/graph`),

  reschedule: (
    teamSlug: string,
    payload: {
      taskId: string;
      startDate: string;
      dueDate: string;
    },
  ): Promise<ScheduleOutput> =>
    apiClient(`/teams/${teamSlug}/schedule`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  addDependency: (
    teamSlug: string,
    payload: {
      issueId: string;
      dependsOnId: string;
      lagDays?: number;
    },
  ): Promise<{ message: string }> =>
    apiClient(`/teams/${teamSlug}/dependencies`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  removeDependency: (
    teamSlug: string,
    payload: {
      issueId: string;
      dependsOnId: string;
    },
  ): Promise<{ message: string }> =>
    apiClient(`/teams/${teamSlug}/dependencies`, {
      method: "DELETE",
      body: JSON.stringify(payload),
    }),
};
