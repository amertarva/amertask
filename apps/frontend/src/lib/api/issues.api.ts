import { apiClient } from "./http";
import type {
  CreateIssuePayload,
  Issue,
  IssueListParams,
  IssueListResponse,
  UpdateIssuePayload,
} from "$lib/types";

function buildQueryString(params: IssueListParams): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const issuesApi = {
  list: (
    teamSlug: string,
    params: IssueListParams = {},
  ): Promise<IssueListResponse> =>
    apiClient(`/teams/${teamSlug}/issues${buildQueryString(params)}`),

  getById: (id: string): Promise<Issue> => apiClient(`/issues/${id}`),

  create: (teamSlug: string, payload: CreateIssuePayload): Promise<Issue> =>
    apiClient(`/teams/${teamSlug}/issues`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateIssuePayload): Promise<Issue> =>
    apiClient(`/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (id: string): Promise<{ message: string }> =>
    apiClient(`/issues/${id}`, { method: "DELETE" }),
};
