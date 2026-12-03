import { apiClient } from "./http";
import type {
  DevelopmentActivityItem,
  ExternalProvider,
  GitHubRepoSummary,
  IssueDevelopmentPanelData,
  SyncGitHubResponse,
  TeamIntegrationsOverview,
  UserAccountsStatus,
} from "$lib/types";

export const integrationsApi = {
  getAccounts: (): Promise<UserAccountsStatus> =>
    apiClient("/integrations/accounts"),

  getAuthorizeUrl: (
    provider: ExternalProvider,
    options?: { scope?: "user" | "team"; teamSlug?: string },
  ): Promise<{ url: string }> => {
    const params = new URLSearchParams();
    if (options?.scope) params.set("scope", options.scope);
    if (options?.teamSlug) params.set("teamSlug", options.teamSlug);
    const qs = params.toString();
    return apiClient(`/integrations/${provider}/authorize${qs ? `?${qs}` : ""}`);
  },

  disconnectAccount: (
    provider: ExternalProvider,
  ): Promise<{ success: boolean; provider: ExternalProvider }> =>
    apiClient(`/integrations/accounts/${provider}`, { method: "DELETE" }),

  getTeamOverview: (teamSlug: string): Promise<TeamIntegrationsOverview> =>
    apiClient(`/teams/${teamSlug}/integrations`),

  listGitHubRepos: (
    teamSlug: string,
  ): Promise<{ repos: GitHubRepoSummary[] }> =>
    apiClient(`/teams/${teamSlug}/integrations/github/repos`),

  connectTeamGitHub: (
    teamSlug: string,
    payload: { repoId: number; repoFullName: string },
  ): Promise<TeamIntegrationsOverview> =>
    apiClient(`/teams/${teamSlug}/integrations/github`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  updateTeamDiscord: (
    teamSlug: string,
    payload: { notifyOnPush?: boolean; notifyOnPr?: boolean },
  ): Promise<TeamIntegrationsOverview> =>
    apiClient(`/teams/${teamSlug}/integrations/discord`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  testTeamDiscord: (
    teamSlug: string,
  ): Promise<{ success: boolean; taggedMembersCount: number }> =>
    apiClient(`/teams/${teamSlug}/integrations/discord/test`, {
      method: "POST",
    }),

  disconnectTeamProvider: (
    teamSlug: string,
    provider: ExternalProvider,
  ): Promise<TeamIntegrationsOverview> =>
    apiClient(`/teams/${teamSlug}/integrations/${provider}`, {
      method: "DELETE",
    }),

  syncTeamGitHub: (
    teamSlug: string,
    payload?: { limit?: number; onlyMine?: boolean },
  ): Promise<SyncGitHubResponse> =>
    apiClient(`/teams/${teamSlug}/integrations/github/sync`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),

  listTeamCommits: (
    teamSlug: string,
    options?: { filter?: "all" | "unlinked"; limit?: number },
  ): Promise<{ commits: DevelopmentActivityItem[] }> => {
    const params = new URLSearchParams();
    if (options?.filter) params.set("filter", options.filter);
    if (options?.limit) params.set("limit", String(options.limit));
    const qs = params.toString();
    return apiClient(
      `/teams/${teamSlug}/integrations/github/commits${qs ? `?${qs}` : ""}`,
    );
  },

  linkOrCreateFromCommit: (
    teamSlug: string,
    activityId: string,
    payload: {
      mode: "link" | "create_issue";
      issueId?: string;
      issueTitle?: string;
      issueStatus?: string;
      notifyDiscord?: boolean;
    },
  ): Promise<{ activity: DevelopmentActivityItem }> =>
    apiClient(
      `/teams/${teamSlug}/integrations/github/commits/${activityId}/link`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    ),

  getIssueDevelopment: (issueId: string): Promise<IssueDevelopmentPanelData> =>
    apiClient(`/issues/${issueId}/development`),
};
