export type ExternalProvider = "github" | "discord";
export type DevActivityType = "commit" | "branch" | "pull_request";

export interface ConnectedAccountInfo {
  connected: boolean;
  username: string | null;
  avatarUrl: string | null;
  connectedAt: string | null;
}

export interface UserAccountsStatus {
  configured: {
    github: boolean;
    discord: boolean;
  };
  github: ConnectedAccountInfo;
  discord: ConnectedAccountInfo;
}

export interface GitHubRepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  isPrivate: boolean;
  defaultBranch: string;
  htmlUrl: string;
  canAdmin: boolean;
}

export interface MemberDiscordStatus {
  userId: string;
  name: string;
  initials: string;
  avatar: string | null;
  role: string;
  discordConnected: boolean;
  discordUsername: string | null;
}

export interface TeamIntegrationsOverview {
  configured: {
    github: boolean;
    discord: boolean;
    webhookPublicUrl: boolean;
  };
  github: {
    connected: boolean;
    repoId: number | null;
    repoFullName: string | null;
    webhookActive: boolean;
    lastSyncedAt: string | null;
  };
  discord: {
    connected: boolean;
    guildId: string | null;
    channelId: string | null;
    channelName: string | null;
    notifyOnPush: boolean;
    notifyOnPr: boolean;
  };
  memberDiscordStatus: MemberDiscordStatus[];
  webhookWarning?: string | null;
}

export interface DevelopmentActivityItem {
  id: string;
  team_id: string;
  issue_id: string | null;
  author_user_id: string | null;
  activity_type: DevActivityType;
  external_id: string;
  title: string;
  message: string | null;
  url: string | null;
  branch_name: string | null;
  state: string;
  author_github_login: string | null;
  author_avatar_url: string | null;
  logged_hours: number | null;
  metadata: {
    comment?: string | null;
    targetStatus?: string | null;
    filesAdded?: number;
    filesModified?: number;
    filesRemoved?: number;
  } | null;
  occurred_at: string;
  issue?: {
    id: string;
    number: number;
    title: string;
    status: string;
  } | null;
}

export interface IssueDevelopmentPanelData {
  issueId: string;
  issueNumber: number;
  taskCode: string;
  issueKey: string;
  commits: DevelopmentActivityItem[];
  branches: DevelopmentActivityItem[];
  pullRequests: DevelopmentActivityItem[];
}

export interface SyncGitHubResponse {
  totalFetched: number;
  linkedCount: number;
  unlinkedCount: number;
  lastSyncedAt: string;
}
