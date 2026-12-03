import { apiClient } from "./http";
import type {
  Issue,
  TriageAcceptPayload,
  TriageDeclinePayload,
  TriageListResponse,
} from "$lib/types";

export const triageApi = {
  list: (teamSlug: string): Promise<TriageListResponse> =>
    apiClient(`/teams/${teamSlug}/triage`),

  accept: (issueId: string, payload?: TriageAcceptPayload): Promise<Issue> =>
    apiClient(`/triage/${issueId}/accept`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),

  decline: (
    issueId: string,
    payload?: TriageDeclinePayload,
  ): Promise<{ message: string; issueId: string }> =>
    apiClient(`/triage/${issueId}/decline`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),

  remove: (issueId: string): Promise<{ message: string }> =>
    apiClient(`/issues/${issueId}`, {
      method: "DELETE",
    }),
};
