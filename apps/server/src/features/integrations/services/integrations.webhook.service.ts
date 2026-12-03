import { errors } from "../../../shared/errors/app-error";
import {
  buildDiscordActivityPayload,
  sendDiscordWebhookMessage,
} from "../../../shared/integrations/discord";
import { verifyGitHubWebhookSignature } from "../../../shared/integrations/github";
import { createNotification } from "../../inbox";
import { applyIssueAutomation, findTeamIssuesByNumbers } from "../../issues";
import { getTeamMembers } from "../../teams";
import type { TeamIntegrationRow } from "../models/integrations.model";
import {
  extractIssueNumbers,
  parseSmartCommit,
} from "../parsers/smart-commit.parser";
import {
  findTeamIntegrationByRepo,
  findTeamMetadataById,
} from "../repositories/integrations.accounts.repository";
import {
  recordWebhookDelivery,
  upsertDevelopmentActivity,
} from "../repositories/integrations.activities.repository";
import { resolveTeamDiscordMentionIds } from "./integrations.team.service";
import {
  processBranchWebhookEvent,
  processPullRequestWebhookEvent,
  resolveWebhookAuthorUserId,
  type GitHubWebhookPayload,
  type TeamMeta,
} from "./integrations.webhook.handlers";

function stripHeadsPrefix(ref?: string): string | null {
  return ref ? ref.replace(/^refs\/heads\//, "") : null;
}

async function notifyTeamInbox(params: {
  teamId: string;
  excludeUserId: string | null;
  title: string;
  body: string;
  issueId?: string;
}) {
  const members = await getTeamMembers(params.teamId);
  for (const member of members) {
    if (params.excludeUserId && member.id === params.excludeUserId) continue;
    createNotification({
      userId: member.id,
      type: "github_activity",
      title: params.title,
      body: params.body,
      issueId: params.issueId,
      teamId: params.teamId,
    });
  }
}

export async function handleGitHubWebhook(params: {
  rawBody: string;
  eventName: string;
  deliveryId: string;
  signature: string | null;
}) {
  if (!params.deliveryId || !params.eventName) {
    throw errors.badRequest(
      "Header x-github-delivery dan x-github-event wajib diisi.",
    );
  }

  let payload: GitHubWebhookPayload;
  try {
    payload = JSON.parse(params.rawBody) as GitHubWebhookPayload;
  } catch {
    throw errors.badRequest("Payload webhook bukan JSON valid.");
  }

  if (params.eventName === "ping") {
    return { ok: true, event: "ping" };
  }

  const integration = await findTeamIntegrationByRepo(
    payload.repository?.id ?? null,
    payload.repository?.full_name ?? null,
  );
  if (!integration) {
    return { ok: true, ignored: true, reason: "repository_not_connected" };
  }

  const secret =
    integration.github_webhook_secret ||
    process.env.GITHUB_WEBHOOK_SECRET?.trim() ||
    "";
  if (!verifyGitHubWebhookSignature(params.rawBody, params.signature, secret)) {
    throw errors.unauthorized("Tanda tangan X-Hub-Signature-256 tidak valid.");
  }

  const isFresh = await recordWebhookDelivery(
    params.deliveryId,
    params.eventName,
  );
  if (!isFresh) {
    return { ok: true, duplicate: true };
  }

  const teamMeta = await findTeamMetadataById(integration.team_id);
  if (!teamMeta) {
    return { ok: true, ignored: true, reason: "team_not_found" };
  }

  if (params.eventName === "push") {
    return processPushEvent(payload, integration, teamMeta);
  }
  if (params.eventName === "create" || params.eventName === "delete") {
    return processBranchWebhookEvent(params.eventName, payload, teamMeta);
  }
  if (params.eventName === "pull_request") {
    return processPullRequestWebhookEvent(payload, integration, teamMeta);
  }

  return { ok: true, ignored: true, event: params.eventName };
}

async function processPushEvent(
  payload: GitHubWebhookPayload,
  integration: TeamIntegrationRow,
  teamMeta: TeamMeta,
) {
  const commits = payload.commits ?? [];
  if (payload.deleted || commits.length === 0) {
    return { ok: true, processedCommits: 0 };
  }

  const branchName = stripHeadsPrefix(payload.ref);
  const branchIssueNums = branchName
    ? extractIssueNumbers(branchName, teamMeta.slug)
    : [];
  const actorName = payload.pusher?.name || payload.sender?.login || "Developer";

  const issueKeys = new Set<string>();
  const statusNotes: string[] = [];
  let totalHours = 0;
  let lastAuthorId: string | null = null;
  let firstIssueId: string | undefined;

  for (const commit of commits) {
    const parsed = parseSmartCommit(commit.message, teamMeta.slug);
    const numbers = Array.from(
      new Set([...parsed.issueNumbers, ...branchIssueNums]),
    );
    const issues = await findTeamIssuesByNumbers(teamMeta.id, numbers);
    const authorUserId = await resolveWebhookAuthorUserId({
      githubId: payload.sender?.id,
      githubLogin: commit.author?.username || payload.sender?.login,
      email: commit.author?.email || payload.pusher?.email,
    });
    lastAuthorId = authorUserId;

    const primaryIssue = issues[0] ?? null;
    if (primaryIssue && !firstIssueId) firstIssueId = primaryIssue.id;

    await upsertDevelopmentActivity({
      team_id: teamMeta.id,
      issue_id: primaryIssue?.id ?? null,
      author_user_id: authorUserId,
      activity_type: "commit",
      external_id: commit.id,
      title: parsed.summary || commit.id.slice(0, 7),
      message: commit.message,
      url: commit.url,
      branch_name: branchName,
      state: "pushed",
      author_github_login:
        commit.author?.username || payload.sender?.login || null,
      author_avatar_url: payload.sender?.avatar_url ?? null,
      logged_hours: parsed.loggedHours,
      metadata: {
        comment: parsed.comment,
        targetStatus: parsed.targetStatus,
        filesAdded: commit.added?.length ?? 0,
        filesModified: commit.modified?.length ?? 0,
        filesRemoved: commit.removed?.length ?? 0,
      },
      occurred_at: commit.timestamp || new Date().toISOString(),
    });

    for (const issue of issues) {
      issueKeys.add(`TASK-${issue.number}`);
      const transition = await applyIssueAutomation({
        issueId: issue.id,
        teamId: teamMeta.id,
        currentStatus: issue.status,
        targetStatus: parsed.targetStatus,
        addLoggedHours: parsed.loggedHours,
        markCompleted: parsed.targetStatus === "done",
      });
      if (transition.statusChanged) {
        statusNotes.push(
          `TASK-${issue.number}: ${transition.previousStatus} -> ${transition.nextStatus}`,
        );
      }
    }

    if (parsed.loggedHours) totalHours += parsed.loggedHours;
  }

  const commitLines = commits
    .slice(0, 5)
    .map(
      (c) =>
        `• [\`${c.id.slice(0, 7)}\`](${c.url}) ${c.message.split(/\r?\n/, 1)[0]}`,
    )
    .join("\n");

  await notifyTeamInbox({
    teamId: teamMeta.id,
    excludeUserId: lastAuthorId,
    title: `${actorName} mendorong ${commits.length} commit baru`,
    body: commits[0]?.message.split(/\r?\n/, 1)[0] ?? "",
    issueId: firstIssueId,
  });

  if (integration.discord_webhook_url && integration.notify_on_push) {
    const mentionIds = await resolveTeamDiscordMentionIds(teamMeta.id);
    const discordPayload = buildDiscordActivityPayload({
      teamName: teamMeta.name,
      teamSlug: teamMeta.slug,
      actorName,
      eventLabel: `mendorong ${commits.length} commit ke GitHub`,
      title:
        commits.length === 1
          ? commits[0].message.split(/\r?\n/, 1)[0]
          : `${commits.length} commit baru di ${branchName ?? "repo"}`,
      description: commitLines,
      url: payload.compare || commits[0]?.url,
      issueKeys: Array.from(issueKeys),
      branchName,
      statusTransition: statusNotes.join(" | ") || null,
      loggedHours: totalHours > 0 ? Math.round(totalHours * 100) / 100 : null,
      mentionDiscordIds: mentionIds,
      color: 0x2b5c49,
    });
    await sendDiscordWebhookMessage(
      integration.discord_webhook_url,
      discordPayload,
    );
  }

  return { ok: true, processedCommits: commits.length };
}
