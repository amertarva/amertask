import { apiClient } from "./http";
import type {
  CreatePlanningPayload,
  IssuePlanning,
  IssuePlanningData,
  ListPlanningsParams,
  ListPlanningsResponse,
  PromotePlanningResponse,
  StandalonePlanning,
  UpdatePlanningPayload,
} from "$lib/types";

export const planningApi = {
  upsertPlanning: (data: IssuePlanningData): Promise<IssuePlanning> =>
    apiClient(`/issues/${data.issueId}/planning`, {
      method: "POST",
      body: JSON.stringify({
        start_date: data.startDate,
        due_date: data.dueDate,
        estimated_hours: data.estimatedHours,
        plan_info: data.planInfo,
        target_user: data.targetUser,
      }),
    }),

  getPlanning: (issueId: string): Promise<IssuePlanning | null> =>
    apiClient(`/issues/${issueId}/planning`),

  deletePlanning: (issueId: string): Promise<{ message: string }> =>
    apiClient(`/issues/${issueId}/planning`, {
      method: "DELETE",
    }),

  listPlannings: (
    teamSlug: string,
    params?: ListPlanningsParams,
  ): Promise<ListPlanningsResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append("status", params.status);
    if (params?.priority) queryParams.append("priority", params.priority);
    if (params?.assigneeId) queryParams.append("assigneeId", params.assigneeId);
    if (params?.search) queryParams.append("search", params.search);
    if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params?.sortDir) queryParams.append("sortDir", params.sortDir);
    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());

    const query = queryParams.toString();
    return apiClient(`/teams/${teamSlug}/plannings${query ? `?${query}` : ""}`);
  },

  createPlanning: (
    teamSlug: string,
    payload: CreatePlanningPayload,
  ): Promise<StandalonePlanning> =>
    apiClient(`/teams/${teamSlug}/plannings`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getPlanningByNumber: (
    teamSlug: string,
    number: number,
  ): Promise<StandalonePlanning> =>
    apiClient(`/teams/${teamSlug}/plannings/${number}`),

  updatePlanning: (
    teamSlug: string,
    planningId: string,
    payload: UpdatePlanningPayload,
  ): Promise<StandalonePlanning> =>
    apiClient(`/teams/${teamSlug}/plannings/${planningId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteStandalonePlanning: (
    teamSlug: string,
    planningId: string,
  ): Promise<void> =>
    apiClient(`/teams/${teamSlug}/plannings/${planningId}`, {
      method: "DELETE",
    }),

  promotePlanningToExecution: (
    teamSlug: string,
    planningId: string,
  ): Promise<PromotePlanningResponse> =>
    apiClient(`/teams/${teamSlug}/plannings/${planningId}/promote`, {
      method: "POST",
    }),
};
