import { t, type Static } from "elysia";

export type ExternalProvider = "github" | "discord";
export type DevActivityType = "commit" | "branch" | "pull_request";

export const ProviderParam = t.Object({
  provider: t.Union([t.Literal("github"), t.Literal("discord")]),
});

export const AuthorizeQuery = t.Object({
  scope: t.Optional(t.Union([t.Literal("user"), t.Literal("team")])),
  teamSlug: t.Optional(t.String()),
});

export const OAuthCallbackQuery = t.Object({
  code: t.Optional(t.String()),
  state: t.Optional(t.String()),
  error: t.Optional(t.String()),
  error_description: t.Optional(t.String()),
});

export const ConnectGitHubRepoBody = t.Object({
  repoId: t.Number(),
  repoFullName: t.String({ minLength: 3 }),
  installationId: t.Optional(t.Number()),
});

export const UpdateDiscordSettingsBody = t.Object({
  notifyOnPush: t.Optional(t.Boolean()),
  notifyOnPr: t.Optional(t.Boolean()),
});

export const SyncGitHubBody = t.Object({
  limit: t.Optional(t.Number({ minimum: 1, maximum: 100 })),
  onlyMine: t.Optional(t.Boolean()),
});

export const ListCommitsQuery = t.Object({
  filter: t.Optional(t.Union([t.Literal("all"), t.Literal("unlinked")])),
  limit: t.Optional(t.Numeric({ default: 30, maximum: 100 })),
});

export const LinkCommitBody = t.Object({
  mode: t.Union([t.Literal("link"), t.Literal("create_issue")]),
  issueId: t.Optional(t.String()),
  issueTitle: t.Optional(t.String({ minLength: 1 })),
  issueStatus: t.Optional(t.String()),
  notifyDiscord: t.Optional(t.Boolean()),
});

export type ConnectGitHubRepoPayload = Static<typeof ConnectGitHubRepoBody>;
export type UpdateDiscordSettingsPayload = Static<
  typeof UpdateDiscordSettingsBody
>;
export type SyncGitHubPayload = Static<typeof SyncGitHubBody>;
export type LinkCommitPayload = Static<typeof LinkCommitBody>;

export interface UserExternalAccountRow {
  id: string;
  user_id: string;
  provider: ExternalProvider;
  provider_account_id: string;
  username: string;
  avatar_url: string | null;
  access_token: string | null;
  refresh_token: string | null;
  token_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamIntegrationRow {
  id: string;
  team_id: string;
  github_installation_id: number | null;
  github_repo_id: number | null;
  github_repo_full_name: string | null;
  github_webhook_id: number | null;
  github_webhook_secret: string | null;
  discord_guild_id: string | null;
  discord_guild_name: string | null;
  discord_channel_id: string | null;
  discord_channel_name: string | null;
  discord_webhook_id: string | null;
  discord_webhook_url: string | null;
  notify_on_push: boolean;
  notify_on_pr: boolean;
  connected_by_id: string | null;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DevelopmentActivityRow {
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
  metadata: Record<string, unknown> | null;
  occurred_at: string;
  created_at: string;
}
