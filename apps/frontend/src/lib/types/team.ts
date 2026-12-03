export type TeamType = "konstruksi" | "it" | "tugas";
export type TeamRole = "owner" | "admin" | "member" | "pm";
export type TeamInviteRole = "admin" | "member" | "pm";

export interface Team {
  id: string;
  slug: string;
  name: string;
  avatar?: string;
}

export interface TeamWithRole extends Team {
  role: string;
  type?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
  role: TeamRole;
  joinedAt: string;
}

export interface TeamStats {
  totalIssues: number;
  openIssues: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface TeamDetail extends Team {
  type: string;
  startDate?: string;
  endDate?: string;
  r_docs?: string;
  srs_docs?: string;
  stats: TeamStats;
}

export interface ProjectIntegrations {
  githubRepo?: string;
  googleDocsUrl?: string;
  separateDocsEnabled?: boolean;
  backlogDocs?: string;
  planningDocs?: string;
  executionDocs?: string;
  rDocs?: string;
  srsDocs?: string;
}

export interface ProjectSettings {
  id: string;
  teamId: string;
  name: string;
  slug: string;
  type: TeamType;
  startDate?: string;
  endDate?: string;
  projectManagerId?: string;
  company?: string;
  workArea?: string;
  description?: string;
  integrations: ProjectIntegrations;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSettingsPayload {
  name?: string;
  slug?: string;
  type?: TeamType;
  startDate?: string;
  endDate?: string;
  projectManagerId?: string;
  company?: string;
  workArea?: string;
  description?: string;
  integrations?: ProjectIntegrations;
}

export interface CreateTeamPayload {
  slug: string;
  name: string;
  type?: TeamType;
}

export interface DeleteTeamResponse {
  success: boolean;
  message: string;
  project: {
    id: string;
    slug: string;
    name: string;
  };
}

export interface TeamInviteLinkResponse {
  inviteToken: string;
  inviteUrl: string;
  role: TeamInviteRole;
  expiresAt: string;
  team: {
    id: string;
    slug: string;
    name: string;
  };
}

export interface TeamInvitePreviewResponse {
  team: {
    id: string;
    slug: string;
    name: string;
  };
  role: TeamInviteRole;
  expiresAt: string | null;
  alreadyMember: boolean;
  existingRole: string | null;
}

export interface TeamInviteAcceptResponse {
  joined: boolean;
  alreadyMember: boolean;
  membershipRole: string;
  team: {
    id: string;
    slug: string;
    name: string;
  };
}

export interface TeamInviteRejectResponse {
  rejected: boolean;
  message: string;
  team: {
    slug: string;
    name: string;
  };
}

export interface TeamRemoveMemberResponse {
  success: boolean;
  message: string;
  removed: boolean;
  teamId: string;
  member: {
    id: string;
    role: string;
    name: string | null;
    email: string | null;
  };
}

export interface TeamLeaveResponse {
  success: boolean;
  message: string;
  left: boolean;
  teamId: string;
  userId: string;
  removedMemberships: number;
}

export interface NewProjectFormData {
  name: string;
  slug: string;
  type: TeamType;
  startDate: string;
  endDate: string;
  company: string;
  workArea: string;
  description: string;
  googleDocsUrl: string;
  githubUrl: string;
}
