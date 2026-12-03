-- Migration: GitHub Jira-style integration & Discord team notifications
-- Tables: user_external_accounts, team_integrations, issue_development_activities, webhook_deliveries

CREATE TABLE IF NOT EXISTS public.user_external_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('github', 'discord')),
  provider_account_id TEXT NOT NULL,
  username TEXT NOT NULL,
  avatar_url TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_external_provider UNIQUE (user_id, provider),
  CONSTRAINT uq_provider_account UNIQUE (provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS public.team_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL UNIQUE REFERENCES public.teams(id) ON DELETE CASCADE,
  github_installation_id BIGINT,
  github_repo_id BIGINT,
  github_repo_full_name TEXT,
  github_webhook_id BIGINT,
  github_webhook_secret TEXT,
  discord_guild_id TEXT,
  discord_guild_name TEXT,
  discord_channel_id TEXT,
  discord_channel_name TEXT,
  discord_webhook_id TEXT,
  discord_webhook_url TEXT,
  notify_on_push BOOLEAN NOT NULL DEFAULT TRUE,
  notify_on_pr BOOLEAN NOT NULL DEFAULT TRUE,
  connected_by_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.issue_development_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES public.issues(id) ON DELETE SET NULL,
  author_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('commit', 'branch', 'pull_request')),
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  url TEXT,
  branch_name TEXT,
  state TEXT NOT NULL DEFAULT 'pushed',
  author_github_login TEXT,
  author_avatar_url TEXT,
  logged_hours NUMERIC(8, 2),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_team_dev_activity UNIQUE (team_id, activity_type, external_id)
);

CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  delivery_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'github',
  event_name TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_external_accounts_user
  ON public.user_external_accounts (user_id);

CREATE INDEX IF NOT EXISTS idx_team_integrations_github_repo_id
  ON public.team_integrations (github_repo_id)
  WHERE github_repo_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_team_integrations_github_repo_name
  ON public.team_integrations (LOWER(github_repo_full_name))
  WHERE github_repo_full_name IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dev_activities_issue
  ON public.issue_development_activities (issue_id, occurred_at DESC)
  WHERE issue_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dev_activities_team_unlinked
  ON public.issue_development_activities (team_id, occurred_at DESC)
  WHERE issue_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_dev_activities_author_date
  ON public.issue_development_activities (author_user_id, occurred_at DESC)
  WHERE author_user_id IS NOT NULL AND activity_type = 'commit';
