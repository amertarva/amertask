import { apiClient } from "./http";
import type {
  CreateTeamPayload,
  DeleteTeamResponse,
  ProjectSettings,
  Team,
  TeamDetail,
  TeamInviteAcceptResponse,
  TeamInviteLinkResponse,
  TeamInvitePreviewResponse,
  TeamInviteRejectResponse,
  TeamInviteRole,
  TeamLeaveResponse,
  TeamMember,
  TeamRemoveMemberResponse,
  TeamWithRole,
  UpdateSettingsPayload,
} from "$lib/types";

export const teamsApi = {
  list: (): Promise<TeamWithRole[]> => apiClient("/teams"),

  create: (payload: CreateTeamPayload): Promise<Team> =>
    apiClient("/teams", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getBySlug: (teamSlug: string): Promise<TeamDetail> =>
    apiClient(`/teams/${teamSlug}`),

  getMembers: (teamSlug: string): Promise<{ members: TeamMember[] }> =>
    apiClient(`/teams/${teamSlug}/members`),

  getMemberDetail: (
    teamSlug: string,
    memberId: string,
  ): Promise<{ member: TeamMember }> =>
    apiClient(`/teams/${teamSlug}/members/${memberId}`),

  removeMember: (
    teamSlug: string,
    memberId: string,
  ): Promise<TeamRemoveMemberResponse> =>
    apiClient(`/teams/${teamSlug}/members/${memberId}`, {
      method: "DELETE",
    }),

  leaveTeam: (teamSlug: string): Promise<TeamLeaveResponse> =>
    apiClient(`/teams/${teamSlug}/leave`, {
      method: "POST",
    }),

  getSettings: (teamSlug: string): Promise<ProjectSettings> =>
    apiClient(`/teams/${teamSlug}/settings`),

  updateSettings: (
    teamSlug: string,
    payload: UpdateSettingsPayload,
  ): Promise<ProjectSettings> =>
    apiClient(`/teams/${teamSlug}/settings`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (teamSlug: string): Promise<DeleteTeamResponse> =>
    apiClient(`/teams/${teamSlug}`, {
      method: "DELETE",
    }),

  createInvite: (
    teamSlug: string,
    payload?: {
      role?: TeamInviteRole;
      expiresInHours?: number;
    },
  ): Promise<TeamInviteLinkResponse> =>
    apiClient(`/teams/${teamSlug}/invite`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),

  previewInvite: (token: string): Promise<TeamInvitePreviewResponse> =>
    apiClient("/teams/invitations/preview", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),

  acceptInvite: (token: string): Promise<TeamInviteAcceptResponse> =>
    apiClient("/teams/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),

  rejectInvite: (token: string): Promise<TeamInviteRejectResponse> =>
    apiClient("/teams/invitations/reject", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),
};
