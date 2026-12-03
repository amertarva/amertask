import {
  buildDiscordActivityPayload,
  sendDiscordWebhookMessage,
} from "../../../shared/integrations/discord";
import { applyIssueAutomation, findTeamIssuesByNumbers } from "../../issues";
import type { TeamIntegrationRow } from "../models/integrations.model";
import { extractIssueNumbers } from "../parsers/smart-commit.parser";
import { findUserByProviderAccount } from "../repositories/integrations.accounts.repository";
import {
  findUserIdByEmail,
  upsertDevelopmentActivity,
} from "../repositories/integrations.activities.repository";
import { resolveTeamDiscordMentionIds } from "./integrations.team.service";

export interface GitHubPushCommit {
  id: string;
  message: string;
  url: string;
  timestamp?: string;
  author?: { name?: string; email?: string; username?: string };
  added?: string[];
  modified?: string[];
  removed?: string[];
}

export interface GitHubWebhookPayload {
  ref?: string;
  ref_type?: string;
  deleted?: boolean;
  compare?: string;
  commits?: GitHubPushCommit[];
  action?: string;
  repository?: { id?: number; full_name?: string; html_url?: string };
  sender?: { id?: number; login?: string; avatar_url?: string };
  pusher?: { name?: string; email?: string };
  pull_request?: {
    number: number;
    title: string;
    body?: string | null;
    html_url: string;
    state: string;
    merged?: boolean;
    updated_at?: string;
    head?: { ref?: string };
    user?: { id?: number; login?: string; avatar_url?: string };
  };
}

export interface TeamMeta {
  id: string;
  slug: string;
  name: string;
}

export async function resolveWebhookAuthorUserId(params: {
  githubId?: number;
  githubLogin?: string | null;
  email?: string | null;
}): Promise<string | null> {
  const account = await findUserByProviderAccount(
    "github",
    params.githubId ? String(params.githubId) : null,
    params.githubLogin ?? null,
  );
  if (account) return account.user_id;
  return findUserIdByEmail(params.email);
}

export async function processBranchWebhookEvent(
  eventName: "create" | "delete",
  payload: GitHubWebhookPayload,
  teamMeta: TeamMeta,
) {
  if (payload.ref_type !== "branch" || !payload.ref) {
    return { ok: true, ignored: true };
  }

  const branchName = payload.ref;
  const issueNumbers = extractIssueNumbers(branchName, teamMeta.slug);
  const issues = await findTeamIssuesByNumbers(teamMeta.id, issueNumbers);
  const authorUserId = await resolveWebhookAuthorUserId({
    githubId: payload.sender?.id,
    githubLogin: payload.sender?.login,
  });

  await upsertDevelopmentActivity({
    team_id: teamMeta.id,
    issue_id: issues[0]?.id ?? null,
    author_user_id: authorUserId,
    activity_type: "branch",
    external_id: branchName,
    title: branchName,
    message: null,
    url: payload.repository?.html_url
      ? `${payload.repository.html_url}/tree/${encodeURIComponent(branchName)}`
      : null,
    branch_name: branchName,
    state: eventName === "create" ? "active" : "deleted",
    author_github_login: payload.sender?.login ?? null,
    author_avatar_url: payload.sender?.avatar_url ?? null,
    logged_hours: null,
    occurred_at: new Date().toISOString(),
  });

  if (eventName === "create") {
    for (const issue of issues) {
      await applyIssueAutomation({
        issueId: issue.id,
        teamId: teamMeta.id,
        currentStatus: issue.status,
        targetStatus: "in_progress",
        onlyIfStatusIn: ["backlog", "todo"],
      });
    }
  }

  return { ok: true, event: eventName, branch: branchName, linked: issues.length };
}

export async function processPullRequestWebhookEvent(
  payload: GitHubWebhookPayload,
  integration: TeamIntegrationRow,
  teamMeta: TeamMeta,
) {
  const pr = payload.pull_request;
  if (
    !pr ||
    !["opened", "reopened", "closed", "synchronize"].includes(
      payload.action ?? "",
    )
  ) {
    return { ok: true, ignored: true };
  }

  const combinedText = `${pr.title} ${pr.head?.ref ?? ""} ${pr.body ?? ""}`;
  const issues = await findTeamIssuesByNumbers(
    teamMeta.id,
    extractIssueNumbers(combinedText, teamMeta.slug),
  );
  const authorUserId = await resolveWebhookAuthorUserId({
    githubId: pr.user?.id ?? payload.sender?.id,
    githubLogin: pr.user?.login ?? payload.sender?.login,
  });

  const prState =
    payload.action === "closed"
      ? pr.merged
        ? "merged"
        : "closed"
      : "open";

  await upsertDevelopmentActivity({
    team_id: teamMeta.id,
    issue_id: issues[0]?.id ?? null,
    author_user_id: authorUserId,
    activity_type: "pull_request",
    external_id: String(pr.number),
    title: `#${pr.number} ${pr.title}`,
    message: pr.body ?? null,
    url: pr.html_url,
    branch_name: pr.head?.ref ?? null,
    state: prState,
    author_github_login: pr.user?.login ?? payload.sender?.login ?? null,
    author_avatar_url: pr.user?.avatar_url ?? payload.sender?.avatar_url ?? null,
    logged_hours: null,
    occurred_at: pr.updated_at || new Date().toISOString(),
  });

  const targetStatus =
    prState === "merged" ? "done" : prState === "open" ? "in_review" : null;
  const statusNotes: string[] = [];

  for (const issue of issues) {
    if (!targetStatus) continue;
    const transition = await applyIssueAutomation({
      issueId: issue.id,
      teamId: teamMeta.id,
      currentStatus: issue.status,
      targetStatus,
      markCompleted: prState === "merged",
    });
    if (transition.statusChanged) {
      statusNotes.push(
        `TASK-${issue.number}: ${transition.previousStatus} -> ${transition.nextStatus}`,
      );
    }
  }

  if (
    integration.discord_webhook_url &&
    integration.notify_on_pr &&
    payload.action !== "synchronize"
  ) {
    const mentionIds = await resolveTeamDiscordMentionIds(teamMeta.id);
    const eventLabel =
      prState === "merged"
        ? "menggabungkan (merge) Pull Request"
        : prState === "closed"
          ? "menutup Pull Request"
          : "membuka Pull Request";

    const discordPayload = buildDiscordActivityPayload({
      teamName: teamMeta.name,
      teamSlug: teamMeta.slug,
      actorName: pr.user?.login || payload.sender?.login || "Developer",
      eventLabel,
      title: `PR #${pr.number}: ${pr.title}`,
      url: pr.html_url,
      issueKeys: issues.map((i) => `TASK-${i.number}`),
      branchName: pr.head?.ref ?? null,
      statusTransition: statusNotes.join(" | ") || null,
      mentionDiscordIds: mentionIds,
      color: prState === "merged" ? 0x1f8b4c : 0xe0a82e,
    });
    await sendDiscordWebhookMessage(
      integration.discord_webhook_url,
      discordPayload,
    );
  }

  return { ok: true, pullRequest: pr.number, state: prState };
}
